const $=s=>document.getElementById(s)
const node=(tag,text='')=>{
  const n=document.createElement(tag)
  n.textContent=text
  return n
}
async function validate(file){
  if(file.size>5000000||!file.name.toLowerCase().endsWith('.pdf')||await file.slice(0,5).text()!=='%PDF-'){
    throw Error('Choose a valid PDF up to 5 MB.')
  }
}

function review(suggestions){
  const choices=[]
  $('changes').replaceChildren()
  function count(){
    const n=choices.filter(c=>c.box.checked).length
    $('apply').textContent='Use '+n+' selected'
    $('apply').disabled=!n
  }
  for(const [key,label] of Object.entries(fields)){
    const value=suggestions[key]
    const target=$(key)
    if(!value || target.value.trim()===value) continue
    const row=node('label')
    const box=node('input')
    box.type='checkbox'
    box.checked=!target.value.trim()
    box.onchange=count
    const body=node('div')
    body.append(node('strong',label),node('p',value))
    if(!box.checked) body.append(node('small','Replace current answer'))
    row.append(box,body)
    $('changes').append(row)
    choices.push({target,box,value})
  }
  if(!choices.length){
    $('importNote').textContent='No new details found. You can type your answers below. Scanned images need manual entry.'
    return
  }
  count()
  $('cancel').onclick=()=>$('review').close()
  $('apply').onclick=()=>{
    for(const c of choices) if(c.box.checked) c.target.value=c.value
    $('review').close()
    $('saved').textContent='Review your imported details, then save.'
    $('importNote').textContent='Check names, dates and job titles below. Save profile to keep your changes.'
    $('editor').scrollIntoView()
  }
  $('review').showModal()
  $('changes').scrollTop=0
}

async function setup(){
  let {values,pdf}=await getProfile()
  for(const [title,entries] of Object.entries(resume)){
    const section=node('section')
    section.id='section-'+Object.keys(entries)[0]
    const link=node('a',title)
    link.href='#'+section.id
    $('sections').append(link)
    section.append(node('h2',title))
    for(const [k,name] of Object.entries(entries)){
      const label=node('label',name)
      const input=node(/^(summary|skills|projects|duties\d|certificates|opensource)$/.test(k)?'textarea':'input')
      if(input.tagName==='INPUT') input.type=isMonth(k)?'month':k==='email'?'email':/github|linkedin|website/.test(k)?'url':'text'
      else label.className='wide'
      input.id=k
      input.value=values[k]
      input.placeholder='Optional · leave blank to skip'
      label.append(input)
      section.append(label)
    }
    $('editor').append(section)
  }
  function refresh(){
    const selected=$('upload').files[0]
    $('file').textContent=selected?'Selected · '+selected.name:pdf?'Saved · '+pdf.name:'Optional'
    $('remove').hidden=!pdf
    $('read').disabled=!selected&&!pdf
  }
  function processing(on){
    for(const id of ['read','save','upload','remove']) $(id).disabled=on
    if(!on) refresh()
  }
  refresh()
  $('upload').onchange=()=>{
    $('importNote').textContent='Import to preview details, or save the PDF as an attachment only.'
    refresh()
  }
  $('read').onclick=async()=>{
    processing(true)
    $('importNote').textContent='Reading PDF on this device…'
    try{
      const file=$('upload').files[0]
      if(file) await validate(file)
      const bytes=file?await file.arrayBuffer():Uint8Array.from(atob(pdf.data.split(',')[1]),c=>c.charCodeAt(0))
      const data=await readResume(bytes)
      $('importNote').textContent='Import complete. Only the answers you select will be copied.'
      review(parseResume(data))
    }catch(error){
      $('importNote').textContent=error.name==='PasswordException'?'This PDF is password protected. Choose an unlocked copy.':'Could not read this PDF. Try a text-based PDF up to 5 MB or enter answers manually.'
    }finally{processing(false)}
  }
  $('remove').onclick=async()=>{
    await chrome.storage.local.remove('pdf')
    pdf=null
    refresh()
    $('saved').textContent='PDF removed from this browser.'
  }
  $('profile').oninput=e=>{
    if(!e.target.closest('dialog')) $('saved').textContent='Unsaved changes'
  }
  $('profile').onsubmit=async e=>{
    e.preventDefault()
    if($('review').open || $('save').disabled) return
    processing(true)
    try{
      const state={profile:Object.fromEntries(Object.keys(fields).map(k=>[k,$(k).value.trim()]))}
      const file=$('upload').files[0]
      if(file){
        await validate(file)
        state.pdf={name:file.name,data:await asURL(file)}
      }
      await chrome.storage.local.set(state)
      if(file){pdf=state.pdf;$('upload').value=''}
      $('saved').textContent='Saved ✓  Reopen ApplyDesk to use these details.'
    }catch(error){$('saved').textContent=error.message}
    finally{processing(false)}
  }
}
setup()
