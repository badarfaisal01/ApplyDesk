async function readResume(bytes) {
  // Only load the local PDF engine when the user asks to read a file.
  const pdfjs = await import('./vendor/pdfjs/pdf.min.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('vendor/pdfjs/pdf.worker.min.mjs')
  const task = pdfjs.getDocument({data: bytes, useWasm:false, disableFontFace:true,
    isEvalSupported:false, useWorkerFetch:false, stopAtErrors:false})
  const lines = [], links = []
  try {
    const document = await task.promise
    for(let n=1; n<=Math.min(6,document.numPages); n++){
      const page = await document.getPage(n)
      let line='', previous
      for(const item of (await page.getTextContent()).items){
        if(typeof item.str !== 'string') continue
        const x=item.transform[4], y=item.transform[5]
        if(previous && Math.abs(previous.y-y)>Math.max(3,item.height*0.55)){
          if(line.trim()) lines.push(line.trim())
          line=''
        }
        if(line && previous && x-previous.end>1) line+=' '
        line+=item.str
        previous={end:x+item.width,y}
        if(item.hasEOL || line.length>1500){
          if(line.trim()) lines.push(line.trim())
          line=''
        }
      }
      if(line.trim()) lines.push(line.trim())
      for(const a of await page.getAnnotations()){
        if(a.subtype==='Link' && a.url) links.push(a.url)
      }
      if(lines.length>1200) break
    }
    return {lines,links}
  } finally { await task.destroy() }
}
