// Suggestions are editable and do not become saved answers until explicitly accepted.
function parseResume({lines,links=[]}) {
  const clean=lines.map(s=>s.normalize('NFKC').replace(/\s+/g,' ').trim()).filter(Boolean)
  const header=[]
  for(const line of clean.slice(0,6)){
    if(/^(references|experience|work experience|education|employment|professional summary|summary|projects|skills):?$/i.test(line)) break
    header.push(line)
  }
  const details=header.join('\n')
  const out={}
  const name=header[0]?.replace(/^(?:full )?name:\s*/i,'')
  if(name && /^[\p{L}\p{M}.'’-]+(?: [\p{L}\p{M}.'’-]+){1,4}$/u.test(name) &&
    !/\b(curriculum|vitae|resume|résumé|engineer|developer|designer|profile|summary|contact)\b/i.test(name)){
    const parts=name.split(' ')
    out.last=parts.pop()
    out.first=parts.join(' ')
  }
  out.email=details.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0]
  out.phone=details.match(/(?:\+|\b|\()\d(?:[ ()-]*\d){9,14}\b/)?.[0]
  for(const line of header.slice(0,4)){
    const m=line.split(/[·|•]/)[0].trim().match(/^(?:location:\s*)?([\p{L} .'-]{2,40}),\s*([\p{L} .'-]{2,44})$/iu)
    if(m){out.city=m[1];out.country=m[2];break}
  }
  const urls=[details,...links].join('\n')
  for(const [key,pattern] of [
    ['github',/(?:^|[\s|·(])(?:https?:\/\/)?(?:www\.)?github\.com\/([\w-]+)\/?(?=$|[\s|·)])/i],
    ['linkedin',/(?:^|[\s|·(])(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([\w%-]+)\/?(?=$|[\s|·)])/i]
  ]){
    const handle=urls.match(pattern)?.[1]
    if(handle) out[key]=(key==='github'?'https://github.com/':'https://www.linkedin.com/in/')+handle
  }

  const headings={
    summary:/^(?:(?:professional|career|personal) )?(?:summary|profile)$|^about me$/,
    skills:/^(technical |core |professional )?skills$/,
    education:/^education(?:al background)?$/,
    jobs:/^(work |professional |employment |relevant )?(experience|history)$/,
    projects:/^(selected |personal |key )?projects$/,
    opensource:/^open.source( contributions)?$/,
    certificates:/^certifi(cates|cations)$/,
    skip:/^(references|languages|interests|honors|awards|volunteering|publications|hobbies|activities|achievements|additional information)$/
  }
  const sections={}
  let section
  for(const line of clean){
    const title=line.replace(/[:\s]+$/,'').toLowerCase()
    const key=Object.keys(headings).find(k=>headings[k].test(title))
    if(key){section=key;sections[key]??=[]}
    else if(section) sections[section].push(line)
  }
  const join=arr=>arr.join('\n').replace(/(\p{L})-\n(?=\p{Ll})/gu,'$1')
    .replace(/\n(?![•▪-] )/g,' ').replace(/^[•▪-] /gm,'').trim()
  for(const k of ['summary','skills','certificates','projects','opensource']){
    if(sections[k]?.length) out[k]=k==='skills'?sections[k].join('\n'):join(sections[k])
  }
  const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
  function month(s){
    const m=s.toLowerCase().match(/^([a-z]{3})[a-z.]*\s+(\d{4})$/)
    if(!m || !months.includes(m[1])) return ''
    return m[2]+'-'+String(months.indexOf(m[1])+1).padStart(2,'0')
  }
  function dated(s){
    const m=s.match(/^(.*?)\s+([A-Za-z.]+\s+\d{4})\s*(?:[-–—]|to)\s*([A-Za-z.]+\s+\d{4}|present|current|now)$/i)
    if(!m || !month(m[2]) || (!month(m[3]) && /\d/.test(m[3]))) return
    return {label:m[1].replace(/\s*[|·,–-]$/,'').trim(),start:month(m[2]),end:month(m[3])}
  }
  for(const line of sections.education||[]){
    const record=dated(line)
    const label=record?.label||line
    if(!out.school && /\b(university|college|institute|school|polytechnic)\b/i.test(label)){
      out.school=label
      if(record){out.eduStart=record.start;out.eduEnd=record.end}
    }
    const degree=label.match(/^(BS|BSc|B\.Sc\.?|BA|MS|MSc|MBA|PhD|Bachelor(?: of (?:Science|Arts|Engineering))?|Master(?: of (?:Science|Arts|Engineering))?)\s+(?:in\s+)?(.+)$/i)
    if(degree && !out.degree){
      out.degree=degree[1]
      out.major=degree[2]
    }
  }
  let n=0, duties=[]
  function flush(){
    if(n && duties.length) out['duties'+n]=join(duties)
    duties=[]
  }
  for(const line of sections.jobs||[]){
    const record=dated(line)
    if(!record){if(n) duties.push(line);continue}
    flush()
    if(n===3) break
    const names=record.label.split(/\s+(?:[-–—|·]|at)\s+/i)
    if(names.length!==2 || !names.every(Boolean)) break
    n++
    const companyFirst=/\b(inc|ltd|llc|corp|limited)\b/i.test(names[0])
    out['company'+n]=names[companyFirst?0:1]
    out['title'+n]=names[companyFirst?1:0]
    out['start'+n]=record.start
    out['end'+n]=record.end
  }
  flush()
  return Object.fromEntries(Object.entries(out).filter(([,value])=>value))
}
