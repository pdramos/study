import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_SUBJECTS, cleanSubjectName, normalizeSchoolYear, subjectSuggestions, toggleSubject } from '../lib/subject-catalog.mjs'

test('suggestions follow the school year', () => {
  assert.ok(subjectSuggestions('Grade 8').includes('Natural Sciences'))
  assert.ok(subjectSuggestions('Grade 11').includes('Physics & Chemistry (A)'))
  assert.ok(subjectSuggestions('Grade 12').includes('Psychology (B)'))
  assert.deepEqual(subjectSuggestions('University'), [])
  // Old saved values keep working.
  assert.ok(subjectSuggestions('11.º ano').includes('Physics & Chemistry (A)'))
  assert.equal(normalizeSchoolYear('12.º ano'), 'Grade 12')
  assert.equal(normalizeSchoolYear('Ensino superior'), 'University')
  assert.equal(normalizeSchoolYear('Something else'), 'Something else')
})

test('toggling keeps the order of choice', () => {
  let list = toggleSubject([], 'Portuguese')
  list = toggleSubject(list, 'Mathematics (A)')
  list = toggleSubject(list, 'Biology & Geology')
  assert.deepEqual(list, ['Portuguese', 'Mathematics (A)', 'Biology & Geology'])
  assert.deepEqual(toggleSubject(list, 'mathematics (a)'), ['Portuguese', 'Biology & Geology'])
})

test('hand-typed names are cleaned and have no commas', () => {
  assert.equal(cleanSubjectName('  Drama, club   workshop '), 'Drama club workshop')
  assert.deepEqual(toggleSubject([], '   '), [])
})

test('never goes over the maximum number of subjects', () => {
  const full = Array.from({ length: MAX_SUBJECTS }, (_, i) => `D${i}`)
  assert.equal(toggleSubject(full, 'Another').length, MAX_SUBJECTS)
  assert.equal(toggleSubject(full, 'D0').length, MAX_SUBJECTS - 1)
})
