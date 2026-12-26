function norm(value) {
  return (value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
}

function suggest(items,p) {
  let role=0, previousGroup=-1, seen=new Set()
  const hasPrefix=p.national && items.some(f=>/phone code|country calling|dial code|phone prefix|country code/.test(norm(f.label)))
  for (const f of items) {
    let label=norm(f.label), meta=norm(f.meta), section=norm(f.heading)
    let t=label+' '+meta, k=''
    const isFile=f.type==='file'
    if (f.locked || /\b(salary|pay|compensation|ctc|desired|preferred location|expected|notice|availability|authorization|authorised|eligible|visa|sponsor|age|dob|birth|gender|marital|pronouns|religion|disability|disabilities|ethnic|race|nationality|citizen|veteran|manager email|manager phone|supervisor|spouse|parent|reference|references|referee|referral|referred|emergency|consent|agree|captcha|password|otp|cover letter|hear about|ssn|passport|cnic|relocation|pronoun|why|how many|willing|years of|total experience|salary expectation)\b/.test(t+' '+section) ||
        /^(do |have you|are you|can you|will you|how |your reason|what |when |where )/.test(label) ||
        /reference|emergency contact|recommendation/.test(section)) {
      f.locked=true
      continue
    }
    const education=/educat|school|college|university|gradua|academic|degree|qualification/.test(t+' '+section)
    if (isFile) {
      if (/\b(cv|resume|curriculum vitae|resum)\b/.test(t) && !/photo|transcript|portfolio/.test(t)) k='pdf'
      else f.locked=true
    } else if (/linkedin|linked in/.test(t)) k='linkedin'
    else if (/github|git hub/.test(t)) k='github'
    else if (/portfolio|personal (site|website)|^website\b/.test(t)) k='website'
    else if (/\b(first name|firstname|given name|fname|forename)\b/.test(t)) k='first'
    else if (/\b(last name|lastname|family name|lname|surname)\b/.test(t)) k='last'
    else if (/\b(full name|fullname|applicant name|candidate name|your name|legal name)\b/.test(t) ||
           (label==='name' && !education && !/employer|company|experience/.test(section))) k='full'
    else if (f.type==='email' || /\b(e mail|email)\b/.test(t)) k='email'
    else if (/phone code|country calling|dial code|phone prefix|country code/.test(t)) k='dial'
    else if (f.type==='tel' || /\b(phone|mobile|telephone|contact number|tel|cell number)\b/.test(t)) k=hasPrefix?'national':'phone'
    else if (/job location|company location|place of work|employer address|school location|working location/.test(t)) continue
    else if (/^(current )?city (and )?country$/.test(label)) k='location'
    else if (/\b(city|town|address level2)\b/.test(t) && !education && !/company|employment|experience/.test(section)) k='city'
    else if (/\bcountry\b/.test(t) && !education && !/work|employment|experience/.test(section)) k='country'
    else if (/^(current |your |home )?location$|city and country/.test(label)) k='location'
    else if (/\b(major|field of study|discipline|specialization|subject of study|course of study|study field)\b/.test(t)) k='major'
    else if (/\b(school|college|university|institution|institute)\b/.test(t) && !/date|start|end|year|degree/.test(t)) k='school'
    else if (/degree|qualification|education level|level of education|highest education/.test(t) && !/year|gradua|date|start|end/.test(t)) k=f.type==='select-one'?'degree':'qualification'
    else if (education && /start|from|enrol|admission/.test(t)) k='eduStart'
    else if (education && /graduat|completion|passing|end|\bto\b/.test(t)) k='eduEnd'
    else if (/professional summary|^summary\b|about (me|you|yourself)|short bio|^bio\b|profile summary|career summary|tell us about yourself/.test(t)) k='summary'
    else if (/\b(technical skills|technologies|tech stack|skill set|skills)\b/.test(t)) k='skills'
    else if (/certifications|certificates/.test(t)) k='certificates'
    else if (/open source/.test(t)) k='opensource'
    else if (/^(key |personal |your |relevant )?projects$/.test(label)) k='projects'
    else if (/^(work history|work experience|employment history|professional experience|experience summary)$/.test(label) && f.type==='textarea') k='history'
    else if (!education) {
      const work=/work history|experience|employ|job|company|position|professional/.test(section+' '+t)
      let base=''
      if (/responsibilit|job description|role description|duties/.test(t)) base='duties'
      else if (work && /start date|start month|start year|\bfrom\b|date started/.test(t)) base='start'
      else if (work && /end date|end month|end year|\bto\b|date ended/.test(t)) base='end'
      else if (!/applying|applied|vacancy|position sought/.test(t) && (/job title|current (role|position|designation|title)|designation|position title/.test(t) || (work && /^(role|title|position)$/.test(label)))) base='title'
      else if (/\b(employer|organization|company)\b/.test(t) && !/url|address|number|website|size|industry|reason/.test(t)) base='company'
      if (base) {
        const direct=(label+' '+section).match(/(?:experience|employer|role|employment|job|company)\s*(\d+)\b/)
        if (direct) role=Number(direct[1])
        else if (/previous|prior|former/.test(label+' '+section)) role=Math.max(2,role)
        else if (/current|present/.test(label+' '+section)) role=1
        else if (!role) role=1
        else if (seen.has(base) && (previousGroup!==f.group || base==='company' || base==='title')) {
          role++
          seen.clear()
        }
        if (previousGroup!==f.group) seen.clear()
        previousGroup=f.group
        seen.add(base)
        k=base+role
      }
    }
    if (k && isMonth(k)) {
      f.unit=f.type==='month'?'month-date':/\byear\b/.test(label)?'year':/\bmonth\b/.test(label)?'month':'month-date'
      if (f.type==='date') f.locked=true // CV dates only have month precision
    }
    if (k==='pdf'||p[k]) f.key=k
  }
}
function answer(f,k,p) {
  let value=p[k]||'', aliases=[]
  if (isMonth(k) && value) {
    const [year,mm]=value.split('-')
    if (f.unit==='year') value=year
    else if (f.unit==='month') {
      const month=new Date(+year,+mm-1,1).toLocaleString('en',{month:'long'})
      value=mm
      aliases=[String(+mm),month,month.slice(0,3)]
    } else if (f.type!=='month') value=mm+'/'+year
  }
  if (k==='degree' && /^(bs|bsc|bachelor of science)$/i.test(value)) aliases=['BS','BSc','Bachelor of Science','Bachelor','Bachelor’s degree',"Bachelor's","Bachelors Degree","Bachelor’s degree (BS)","Undergraduate"]
  if (k==='country' && value==='Pakistan') aliases=['PK','PAK']
  if (k==='dial' && value==='+92') aliases=['Pakistan (+92)','+92 Pakistan','Pakistan 92','92']
  return {id:f.id,signature:f.signature,value,aliases}
}
