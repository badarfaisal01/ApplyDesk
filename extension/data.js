// Only field labels belong here. User answers live in chrome.storage.local.
const resume = {
  "Contact": {
    "first": "First name",
    "last": "Last name",
    "email": "Email",
    "phone": "Phone",
    "city": "City",
    "country": "Country",
    "github": "GitHub",
    "linkedin": "LinkedIn",
    "website": "Portfolio website"
  },
  "Professional profile": {
    "summary": "Summary",
    "skills": "Technical skills",
    "projects": "Projects",
    "opensource": "Open source contributions",
    "certificates": "Certifications"
  },
  "Education": {
    "school": "University",
    "degree": "Degree",
    "major": "Field of study",
    "eduStart": "Education start",
    "eduEnd": "Graduation"
  },
  "Current role": {
    "company1": "Current employer",
    "title1": "Current title",
    "start1": "Role 1 start",
    "end1": "Role 1 end",
    "duties1": "Role 1 responsibilities"
  },
  "Previous role": {
    "company2": "Previous employer",
    "title2": "Previous title",
    "start2": "Role 2 start",
    "end2": "Role 2 end",
    "duties2": "Role 2 responsibilities"
  },
  "Internship": {
    "company3": "Third employer",
    "title3": "Third title",
    "start3": "Role 3 start",
    "end3": "Role 3 end",
    "duties3": "Role 3 responsibilities"
  }
}
const fields = Object.assign({}, ...Object.values(resume))
const isMonth = key => /^(edu(Start|End)|(start|end)\d)$/.test(key)
async function getProfile() {
  const {profile = {}, pdf} = await chrome.storage.local.get(['profile','pdf'])
  const values = Object.fromEntries(Object.keys(fields).map(k => [k,profile[k] ?? '']))
  const p = values
  p.full = [p.first,p.last].filter(Boolean).join(' ')
  p.location = [p.city,p.country].filter(Boolean).join(', ')
  p.qualification = [p.degree,p.major].filter(Boolean).join(' in ')
  p.history = [1,2,3].filter(n=>p['company'+n]).map(n =>
    [[p['title'+n],p['company'+n]].filter(Boolean).join(' at '), [p['start'+n],p['end'+n] || (n===1?'Present':'')].filter(Boolean).join(' – '),p['duties'+n]].filter(Boolean).join('\n')
  ).join('\n\n')
  return {values,pdf}
}
function asURL(file) {
  return new Promise((resolve,reject)=>{
    const r = new FileReader()
    r.onload=()=>resolve(r.result)
    r.onerror=()=>reject(r.error)
    r.readAsDataURL(file)
  })
}
