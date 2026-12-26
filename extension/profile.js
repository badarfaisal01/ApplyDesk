const $=s=>document.getElementById(s)
async function setup(){
  const {values,pdf}=await getProfile()
  $('file').textContent=pdf?.name||'No PDF selected'
  for(const [title,entries] of Object.entries(resume)){
    const section=document.createElement('section')
    const h=document.createElement('h2')
    h.textContent=title
    section.append(h)
    for(const [k,name] of Object.entries(entries)){
      const label=document.createElement('label')
      label.textContent=name
      const input=document.createElement(/^(summary|skills|projects|duties\d|certificates|opensource)$/.test(k)?'textarea':'input')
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
  $('remove').hidden=!pdf
  $('remove').onclick=async()=>{
    await chrome.storage.local.remove('pdf')
    $('upload').value=''
    $('file').textContent='No PDF selected'
    $('remove').hidden=true
    $('saved').textContent='PDF removed from this browser.'
  }
  $('profile').oninput=()=>{$('saved').textContent='Unsaved changes'}
  $('profile').onsubmit=async e=>{
    e.preventDefault()
    try{
      const state={profile:Object.fromEntries(Object.keys(fields).map(k=>[k,$(k).value.trim()]))}
      const file=$('upload').files[0]
      if(file){
        if(file.size>5000000||!file.name.toLowerCase().endsWith('.pdf')||await file.slice(0,5).text()!=='%PDF-') throw Error('Choose a valid PDF under 5 MB.')
        state.pdf={name:file.name,data:await asURL(file)}
      }
      await chrome.storage.local.set(state)
      if(file){$('remove').hidden=false;$('file').textContent=file.name;$('upload').value=''}
      $('saved').textContent='Saved ✓  Reopen ApplyDesk to use these details.'
    }catch(error){$('saved').textContent=error.message}
  }
}
setup()
