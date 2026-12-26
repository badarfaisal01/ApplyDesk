const {test} = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const context=vm.createContext({})
for(const file of ['parse.js','data.js','match.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','extension',file),'utf8'),context)
}

test('extracts contact details, section text, education and roles in order',()=>{
  const cv=context.parseResume({lines:[
    'Sam Taylor','Lahore, Pakistan · +1 202-555-0146','sam@example.com',
    'Summary','Software developer working on','web projects.',
    'Education','Example University Aug 2021 – May 2025','BS Computer Science',
    'Work Experience','Developer at Example Studio June 2025 - Present','• Maintain a web app.',
    'Intern | Demo Labs Apr 2024 – May 2024','• Wrote tests.',
    'Skills','React, SQL','References','Private contact'
  ],links:['https://github.com/example','https://linkedin.com/in/sample/']})
  assert.equal(cv.first,'Sam')
  assert.equal(cv.last,'Taylor')
  assert.equal(cv.city,'Lahore')
  assert.equal(cv.country,'Pakistan')
  assert.equal(cv.phone,'+1 202-555-0146')
  assert.equal(cv.email,'sam@example.com')
  assert.equal(cv.github,'https://github.com/example')
  assert.equal(cv.linkedin,'https://www.linkedin.com/in/sample')
  assert.equal(cv.eduStart,'2021-08')
  assert.equal(cv.eduEnd,'2025-05')
  assert.equal(cv.major,'Computer Science')
  assert.equal(cv.company1,'Example Studio')
  assert.equal(cv.start1,'2025-06')
  assert.equal(cv.end1,undefined)
  assert.equal(cv.company2,'Demo Labs')
  assert.equal(cv.duties2,'Wrote tests.')
  assert.equal(cv.summary,'Software developer working on web projects.')
  assert.equal(cv.skills,'React, SQL')
})

test('ignores empty pages, generic links and project URLs',()=>{
  assert.equal(Object.keys(context.parseResume({lines:[]})).length,0)
  const cv=context.parseResume({lines:['Curriculum Vitae'],links:[
    'https://github.com','https://linkedin.com','https://github.com/example/project','https://other.example/github.com/example'
  ]})
  assert.equal(cv.github,undefined)
  assert.equal(cv.linkedin,undefined)
  assert.equal(cv.first,undefined)
})

test('keeps company questions and reference details out of applicant answers',()=>{
  const items=['Current title','Job title applied for','Manager email','City / Country','Résumé'].map(
    label=>({label,meta:'',heading:'',type:label==='Résumé'?'file':'text'}))
  context.suggest(items,{title1:'Developer',email:'sam@example.com',city:'London',location:'London, UK'})
  assert.deepEqual(items.map(r=>r.key),['title1',undefined,undefined,'location','pdf'])
})

test('does not drop the country prefix without a matching national number',()=>{
  const items=['Country code','Phone number'].map(label=>({label,meta:'',heading:'',type:'tel'}))
  context.suggest(items,{phone:'+12025550146'})
  assert.equal(items[1].key,'phone')
})

test('does not use a reference as the candidate contact',()=>{
  const cv=context.parseResume({lines:['Sam Taylor','References','Manager','manager@example.org']})
  assert.equal(cv.email,undefined)
})
