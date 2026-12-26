const $=s=>document.getElementById(s)
const el=(tag,text='',style='')=>{
  const n=document.createElement(tag)
  n.textContent=text
  n.className=style
  return n
}
let tab, values, pdf, rows=[], busy=false
let undoBatch='', undoDocs=[]
function rememberUndo(doc,batch){
  if(!batch || batch<undoBatch) return
  if(batch!==undoBatch) undoDocs=[]
  undoBatch=batch
  if(!undoDocs.includes(doc)) undoDocs.push(doc)
  $('undo').hidden=false
}
$('undo').onclick=async()=>{
  if(busy || !undoBatch) return
  busy=true
  $('undo').disabled=true
  $('refresh').disabled=true
  let restored=0
  for(const doc of undoDocs){
    try{
      const [view]=await chrome.scripting.executeScript({
        target:{tabId:tab.id,documentIds:[doc]},func:applicationPage,args:['undo',undoBatch]
      })
      restored+=view.result.restored
    }catch{ /* A removed frame no longer has fields to restore. */ }
  }
  $('undo').disabled=false
  await scan()
  $('note').textContent='Restored '+restored+' fields. Later edits and attachments stay in place.'
  window.scrollTo(0,0)
}
function filter(){
  const query=$('search').value.trim().toLowerCase()
  for(const row of rows){
    const text=[row.f.label,row.edit.hidden?row.preview.textContent:row.edit.value,row.pick.selectedOptions[0]?.text].join(' ')
    row.item.hidden=!text.toLowerCase().includes(query)
  }
  $('empty').hidden=!query || rows.some(r=>!r.item.hidden)
}
$('search').oninput=()=>{filter();update()}
$('clear').onclick=()=>{
  for (const row of rows) if(!row.item.hidden) row.box.checked=false
  update()
}
$('suggested').onclick=()=>{
  for (const row of rows) if(!row.item.hidden) row.box.checked=!!row.pick.value && row.f.type!=='file'
  update()
}
const names={full:'Full name',location:'City and country',qualification:'Degree and field',history:'Full work history',dial:'Calling code',national:'National phone number'}
for(const [k,name] of Object.entries(fields)) names[k]=name
$('edit').onclick=()=>chrome.runtime.openOptionsPage()
$('refresh').onclick=()=>scan()
const selected=()=>rows.filter(r=>!r.item.hidden && r.box.checked && r.pick.value && (!r.edit || r.edit.hidden || r.edit.value.trim()))
function update(){
  if(busy) return
  const chosen=selected()
  $('count').textContent=chosen.length+' of '+rows.filter(r=>!r.item.hidden).length+' selected'
  $('fill').disabled=!chosen.length || busy
  $('fill').textContent='Fill '+chosen.length+' field'+(chosen.length===1?'':'s')
  $('foot').textContent=chosen.some(r=>r.pick.value==='pdf')?'Your PDF may upload immediately.':$('search').value?'Only visible matches will be filled.':'You submit on the portal.'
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
  const canEdit=['text','textarea','url','tel','email'].includes(f.type)
  const customize=el('button','Edit','customize')
  customize.setAttribute('aria-label','Edit for this application ? '+f.label)
  const edit=el('textarea')
  edit.setAttribute('aria-label','One-time answer for '+f.label)
  edit.placeholder='Just for this application'
  edit.hidden=true
  edit.oninput=update
  customize.onclick=()=>{
    edit.hidden=!edit.hidden
    preview.hidden=!edit.hidden
    customize.textContent=edit.hidden?'Edit':'Reset'
    if(!edit.hidden){
      edit.value=preview.textContent
      edit.focus()
      edit.select()
    }
    update()
  }
  pick.add(new Option('Choose a profile field…',''))
  if(isFile) pick.add(new Option('Attach résumé','pdf'))
  else for(const [k,title] of Object.entries(names)) if(values[k] && (f.type!=='month'||isMonth(k))) pick.add(new Option(title,k))
  pick.value=f.key||''
  function render(){
    const k=pick.value
    edit.hidden=true
    preview.hidden=false
    customize.hidden=!canEdit||!k
    customize.textContent='Edit'
    box.disabled=!k
    box.checked=!!k && !isFile
    preview.textContent=isFile?pdf.name+' · Opt in to attach':k?answer(f,k,values).value:'Complete manually or select a match.'
    update()
  }
  pick.onchange=render
  box.onchange=update
  if(canEdit) content.prepend(customize)
  content.append(pick,preview)
  if(canEdit) content.append(edit)
  item.append(box,content)
  rows.push({f,doc,box,pick,item,preview,edit,customize})
  $('rows').append(item)
  render()
}
async function scan(){
  busy=true
  $('refresh').disabled=true
  rows=[]
  undoBatch=''
  undoDocs=[]
  $('undo').hidden=true
  $('tools').hidden=true
  $('search').value=''
  $('empty').hidden=true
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
      rememberUndo(frame.documentId,frame.result.undo)
      const items=frame.result.result
      suggest(items,values)
      for(const f of items){
        if(f.locked || (f.type==='file' && !pdf)){manual.push(f.label);continue}
        addRow(f,frame.documentId)
      }
    }
    $('tools').hidden=!rows.length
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
  const batchId=String(Date.now())
  $('tools').hidden=true
  $('search').value=''
  for(const r of rows){
    r.box.disabled=true
    r.pick.disabled=true
    r.customize.hidden=true
    r.edit.disabled=true
    r.item.hidden=!chosen.includes(r)
  }
  let done=0
  try{
    const [live]=await chrome.tabs.query({active:true,currentWindow:true})
    if(live.id!==tab.id||live.url!==tab.url) throw Error()
    for(const doc of new Set(chosen.map(r=>r.doc))){
      const batch=chosen.filter(r=>r.doc===doc)
      const actions=[]
      for(const r of batch){
        const a=answer(r.f,r.pick.value,values)
        if(!r.edit.hidden) { a.value=r.edit.value.trim(); a.aliases=[] }
        if(r.pick.value==='pdf') a.file=pdf
        actions.push(a)
      }
      const [view]=await chrome.scripting.executeScript({
        target:{tabId:tab.id,documentIds:[doc]},func:applicationPage,args:[actions,batchId]
      })
      rememberUndo(doc,view.result.undo)
      for(const r of batch){
        const ok=view.result.result.includes(r.f.id)
        if(ok) done++
        r.preview.hidden=false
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
    $('count').textContent='Review on the portal'
    $('foot').textContent='Check the portal.'
    $('fill').textContent='Done'
    $('refresh').disabled=false
    busy=false
    window.scrollTo(0,0)
  }
}
scan()
