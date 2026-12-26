const $=s=>document.getElementById(s)
const el=(tag,text='',style='')=>{
  const n=document.createElement(tag)
  n.textContent=text
  n.className=style
  return n
}
let tab, values, pdf, rows=[], busy=false
const names={full:'Full name',location:'City and country',qualification:'Degree and field',history:'Full work history',dial:'Calling code',national:'National phone number'}
for(const [k,name] of Object.entries(fields)) names[k]=name
$('edit').onclick=()=>chrome.runtime.openOptionsPage()
$('refresh').onclick=()=>scan()
const selected=()=>rows.filter(r=>r.box.checked && r.pick.value)
function update(){
  const chosen=selected()
  $('count').textContent=chosen.length+' of '+rows.length+' selected'
  $('fill').disabled=!chosen.length || busy
  $('fill').textContent='Fill '+chosen.length+' field'+(chosen.length===1?'':'s')
  $('foot').textContent=chosen.some(r=>r.pick.value==='pdf')?'Your PDF may upload immediately.':'You review and submit on the portal.'
}
function addRow(f,doc){
  const item=el('div','','card')
  const box=el('input')
  box.type='checkbox'
  box.setAttribute('aria-label','Fill '+f.label)
  const content=el('div','','detail')
  const label=el('strong',f.label+(f.required?' *':''))
  content.append(label)
  const pick=el('select')
  const preview=el('div','','preview')
  pick.setAttribute('aria-label','Answer for '+f.label)
  const isFile=f.type==='file'
  pick.add(new Option('Choose a profile field…',''))
  if(isFile) pick.add(new Option('Attach résumé','pdf'))
  else for(const [k,title] of Object.entries(names)) if(values[k] && (f.type!=='month'||isMonth(k))) pick.add(new Option(title,k))
  pick.value=f.key||''
  function render(){
    const k=pick.value
    box.disabled=!k
    box.checked=!!k && !isFile
    preview.textContent=isFile?pdf.name+' · Opt in to attach':k?answer(f,k,values).value:'Complete manually or select a match.'
    update()
  }
  pick.onchange=render
  box.onchange=update
  content.append(pick,preview)
  item.append(box,content)
  rows.push({f,doc,box,pick,item,preview})
  $('rows').append(item)
  render()
}
async function scan(){
  busy=true
  $('refresh').disabled=true
  rows=[]
  $('rows').replaceChildren()
  $('note').textContent=''
  $('fill').disabled=true
  try{
    ;({values,pdf}=await getProfile())
    if(/^\+92\d{10}$/.test(values.phone)){
      values.dial='+92'
      values.national=values.phone.slice(3)
    }
    if(!pdf && !Object.values(values).some(Boolean)){
      $('host').textContent='GET STARTED'
      $('headline').textContent='Set up your profile'
      $('note').textContent='Click Edit profile above to save your details and optional PDF. Then reopen ApplyDesk on a job application.'
      return
    }
    ;[tab]=await chrome.tabs.query({active:true,currentWindow:true})
    const url=new URL(tab.url)
    if(!['http:','https:'].includes(url.protocol)) throw Error()
    $('host').textContent=url.hostname
    const views=await chrome.scripting.executeScript({target:{tabId:tab.id,allFrames:true},func:applicationPage})
    const manual=[]
    const frames=views.filter(frame=>frame.result?.origin===url.origin)
    if(!frames.length) throw Error()
    for(const frame of frames){
      const items=frame.result.result
      suggest(items,values)
      for(const f of items){
        if(f.locked || (f.type==='file' && !pdf)){manual.push(f.label);continue}
        addRow(f,frame.documentId)
      }
    }
    if(manual.length){
      const details=el('details','','manual')
      details.append(el('summary','Complete on the portal ('+manual.length+')'))
      for(const name of new Set(manual)) details.append(el('div',name))
      $('rows').append(details)
    }
    $('headline').textContent=rows.length?'Review your answers':'No fillable fields found'
    const warnings=[]
    if(manual.length) warnings.push('Review the skipped questions below.')
    if(frames.some(x=>x.result.frames)) warnings.push('If fields are missing, open the embedded application in its own tab.')
    $('note').textContent=warnings.join(' ')||'Existing answers stay untouched. Check each match below.'
  }catch{
    $('headline').textContent='Open a job application'
    $('note').textContent='Use this extension on an ordinary job site. If Chrome blocks access, open the application in a new tab and try again.'
  }finally{
    busy=false
    $('refresh').disabled=false
    update()
  }
}
$('fill').onclick=async()=>{
  const chosen=selected()
  if(busy||!chosen.length) return
  busy=true
  $('refresh').disabled=true
  $('fill').disabled=true
  let done=0
  try{
    const [live]=await chrome.tabs.query({active:true,currentWindow:true})
    if(live.id!==tab.id||live.url!==tab.url) throw Error()
    for(const doc of new Set(chosen.map(r=>r.doc))){
      const batch=chosen.filter(r=>r.doc===doc)
      const actions=[]
      for(const r of batch){
        const a=answer(r.f,r.pick.value,values)
        if(r.pick.value==='pdf') a.file=pdf
        actions.push(a)
      }
      const [view]=await chrome.scripting.executeScript({
        target:{tabId:tab.id,documentIds:[doc]},func:applicationPage,args:[actions]
      })
      for(const r of batch){
        const ok=view.result.result.includes(r.f.id)
        if(ok) done++
        r.preview.textContent=ok?'Filled ✓':'Skipped · check this field manually'
        r.item.classList.add(ok?'success':'skip')
      }
    }
    $('headline').textContent=done+' of '+chosen.length+' filled'
    $('note').textContent='Review the portal before submitting. Rescan for new fields or the next step.'
  }catch{
    $('headline').textContent='Check the page'
    $('note').textContent='The form or tab may have changed. Check existing answers and rescan.'
  }finally{
    rows.forEach(r=>{r.pick.disabled=true;r.box.disabled=true})
    $('count').textContent='Review on the portal'
    $('foot').textContent='No submit button was clicked.'
    $('fill').textContent='Rescan to fill again'
    $('refresh').disabled=false
    busy=false
    window.scrollTo(0,0)
  }
}
scan()
