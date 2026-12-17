import test from 'node:test'
import assert from 'node:assert/strict'
import { formatCvText, cvHasContent } from '../lib/cv.mjs'

test('exports only what the student wrote and skips empty sections', () => {
  const text = formatCvText({
    name: '  Ana Martins  ', email: 'ana@example.com', phone: '', location: 'Porto',
    objective: ' Summer internship ', education: 'Grade 11, Sciences',
    experience: '', projects: 'Science club\nVolunteering',
    skills: 'Excel, communication', languages: '', link: '',
  })
  assert.match(text, /^Ana Martins\nPorto · ana@example\.com/m)
  assert.match(text, /PROFILE\nSummer internship/)
  assert.match(text, /PROJECTS & ACTIVITIES\n• Science club\n• Volunteering/)
  assert.doesNotMatch(text, /EXPERIENCE|LANGUAGES|Fill in|Add/)
})

test('does not present an empty CV as complete', () => {
  const empty = { name: 'Ana', email: '', objective: '', education: '', experience: '', projects: '', skills: '', languages: '' }
  assert.equal(cvHasContent(empty), false)
  assert.equal(cvHasContent({ ...empty, objective: 'Looking for an internship' }), false)
  assert.equal(cvHasContent({ ...empty, education: 'Grade 11' }), true)
  assert.doesNotMatch(formatCvText(empty), /EDUCATION|EXPERIENCE|SKILLS/)
})
