const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

function load(profile = {}) {
  const context = vm.createContext({
    chrome: { storage: { local: { get: async () => ({profile}) } } }
  })
  for (const file of ['data.js', 'match.js']) {
    const source = fs.readFileSync(path.join(__dirname, '..', 'extension', file), 'utf8')
    vm.runInContext(source, context, {filename:file})
  }
  return context
}

test('a new install has no answers or attachment', async () => {
  const {values, pdf} = await load().getProfile()
  assert.ok(Object.values(values).every(value => value === ''))
  assert.equal(pdf, undefined)
})

test('matches common fields and leaves sensitive questions for review', async () => {
  const app = load({first:'Example', last:'Applicant', email:'test@example.org', country:'Pakistan'})
  const {values} = await app.getProfile()
  const items = ['Full name', 'Email address', 'Reference email', 'Current salary', 'Country', 'LinkedIn']
    .map(label => ({label, type:'text', meta:'', heading:''}))
  app.suggest(items, values)
  assert.equal(values.full, 'Example Applicant')
  assert.deepEqual(items.map(f=>f.key), ['full','email',undefined,undefined,'country',undefined])
  assert.ok(items[2].locked && items[3].locked)
})

test('keeps separate employment records and avoids inventing a graduation day', async () => {
  const app = load({company1:'Example One',company2:'Example Two',eduEnd:'2026-05'})
  const {values} = await app.getProfile()
  const items = [1,2].map(group => ({
    group, label:'Company name', heading:'Work experience '+group, type:'text', meta:''
  }))
  items.push({label:'Graduation date', type:'date', meta:'',heading:'Education'})
  app.suggest(items, values)
  assert.deepEqual(items.slice(0,2).map(f=>values[f.key]), ['Example One','Example Two'])
  assert.equal(items[2].locked,true)
})
