// This function runs only in the isolated world of the tab the user opened.
function applicationPage(actions = null) {
  const clean = s => (s || '').replace(/\s+/g,' ').trim().slice(0,150)
  const nodes = []
  function collect(root) {
    for (const el of root.querySelectorAll('*')) {
      if (el.shadowRoot) collect(el.shadowRoot)
      if (el.matches('input,textarea,select,[contenteditable="true"][role=textbox]')) nodes.push(el)
    }
  }
  collect(document)
  const result = []
  const scopeIds = new Map()
  const hidden = el => el.closest('[hidden],[inert],[aria-hidden=true]') ||
    !el.checkVisibility({visibilityProperty:true,opacityProperty:true}) || !el.getClientRects().length
  for (const [id,el] of nodes.entries()) {
    const type = el.type || 'rich'
    if (/^(hidden|password|submit|reset|search|button|image|color|range)$/.test(type) ||
        el.matches(':disabled,[aria-disabled=true]') || el.readOnly ||
        el.closest('[role=search],nav') || /password|one-time-code|cc-/.test(el.autocomplete || '')) continue
    if (hidden(el) && !(type==='file' && [...(el.labels||[])].some(l=>!hidden(l)))) continue
    if (type==='file' ? el.files.length : type==='checkbox'||type==='radio' ? el.checked :
        type==='rich' ? clean(el.textContent) : el.value.trim() &&
        !(el.tagName==='SELECT' && /^(select\b|choose\b|please select|--)/i.test(el.selectedOptions[0]?.text.trim()))) continue
    const root = el.getRootNode()
    const group = el.closest('fieldset,[role=group],[data-automation-id^=workExperience-],[data-automation-id^=education-],section') || el.form || root
    if (!scopeIds.has(group)) scopeIds.set(group,scopeIds.size)
    const heading = group===root ? '' : clean(group.querySelector(':scope > legend,:scope > h2,:scope > h3,:scope > h4')?.textContent)
    const meta = clean([el.name,el.id,el.getAttribute('data-automation-id'),el.autocomplete].filter(Boolean).join(' '))
    const readLabel = l => {
      const copy=l.cloneNode(true)
      copy.querySelectorAll('select,textarea,button,svg,script').forEach(n=>n.remove())
      return clean(copy.textContent)
    }
    const ariaIds = (el.getAttribute('aria-labelledby')||'').split(/\s+/).map(k=>root.getElementById(k)).filter(Boolean)
    const wrapper=el.closest('.form-group,.field,[data-field],[data-automation-id^=formField]')
    const fallback = [wrapper?.querySelector('label,legend'),el.previousElementSibling]
      .find(n=>n?.matches('label,legend') && !n.control && !n.htmlFor && !n.querySelector('input,textarea,select'))
    const label = clean([...el.labels||[]].map(readLabel).join(' ')) ||
      clean(ariaIds.map(readLabel).join(' ')) || clean(el.getAttribute('aria-label')) ||
      (fallback && readLabel(fallback)) || clean(el.placeholder) || clean(el.name || el.id) || type
    const signature=JSON.stringify([label,meta,type,heading,el.required,el.accept])
    if (!actions) {
      result.push({id,signature,label,meta,heading,group:scopeIds.get(group),type,
        required:el.required||el.getAttribute('aria-required')==='true',
        locked: /^(checkbox|radio|rich|select-multiple|time|week|datetime-local)$/.test(type) ||
          (el.getAttribute('role')==='combobox' && el.tagName!=='SELECT') ||
          (type==='file' && el.accept && !/pdf|\*\/\*/i.test(el.accept))})
      if (result.length>=200) break
      continue
    }
    const a=actions.find(x=>x.id===id && x.signature===signature)
    if (!a || !el.isConnected) continue
    try {
      if (type==='file') {
        if (!a.file || el.files.length) continue
        const bytes=Uint8Array.from(atob(a.file.data.split(',')[1]), c=>c.charCodeAt(0))
        const dt = new DataTransfer()
        dt.items.add(new File([bytes],a.file.name,{type:'application/pdf'}))
        el.files=dt.files
      } else {
        let value=a.value
        if (!value) continue
        if (el.tagName==='SELECT') {
          const norm = s=>s.toLowerCase().trim().replace(/[^a-z0-9+]/g,'')
          const choices=[...el.options].filter(o=>!o.disabled && !o.closest('optgroup[disabled]') && !o.hidden)
          const vals=[value,...a.aliases].map(norm).filter(Boolean)
          const option = choices.find(o=>vals.includes(norm(o.text))) || choices.find(o=>vals.includes(norm(o.value)))
          if (!option) continue
          value=option.value
        } else {
          if (el.maxLength>=0 && value.length>el.maxLength) continue
          const probe=el.cloneNode()
          probe.value=value
          if (!probe.value || !probe.validity.valid) continue
        }
        const proto=el.tagName==='SELECT'?HTMLSelectElement:el.tagName==='TEXTAREA'?HTMLTextAreaElement:HTMLInputElement
        Object.getOwnPropertyDescriptor(proto.prototype,'value').set.call(el,value)
      }
      for (const event of ['input','change']) el.dispatchEvent(new Event(event,{bubbles:true,composed:true}))
      if (el.isConnected && (type==='file'?el.files.length:el.value)) result.push(id)
    } catch { /* A custom control may reject programmatic changes. Leave it for review. */ }
  }
  return {result,frames:document.querySelectorAll('iframe').length,origin:location.origin}
}
