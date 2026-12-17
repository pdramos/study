import test from 'node:test'
import assert from 'node:assert/strict'
import { SUBJECT_TONES, subjectTone } from '../lib/subjects.mjs'

const subjects = ['Mathematics (A)', 'Portuguese', 'Biology & Geology', 'Physics & Chemistry']

test('the colour follows the subject position in the Profile', () => {
  assert.equal(subjectTone('Mathematics (A)', subjects), 0)
  assert.equal(subjectTone('Portuguese', subjects), 1)
  assert.equal(subjectTone('Physics & Chemistry', subjects), 3)
})

test('case and spaces do not change the colour', () => {
  assert.equal(subjectTone('  portuguese ', subjects), 1)
})

test('no subject or "General" means no colour', () => {
  assert.equal(subjectTone('', subjects), null)
  assert.equal(subjectTone(undefined, subjects), null)
  assert.equal(subjectTone('General', subjects), null)
  assert.equal(subjectTone('Geral', subjects), null)
})

test('the list wraps around after the last tone', () => {
  const many = Array.from({ length: SUBJECT_TONES + 2 }, (_, i) => `D${i}`)
  assert.equal(subjectTone(`D${SUBJECT_TONES}`, many), 0)
  assert.equal(subjectTone(`D${SUBJECT_TONES + 1}`, many), 1)
})

test('uma disciplina fora da lista tem sempre a mesma cor', () => {
  const first = subjectTone('Filosofia', subjects)
  assert.equal(typeof first, 'number')
  assert.ok(first >= 0 && first < SUBJECT_TONES)
  assert.equal(subjectTone('Filosofia', []), first)
  assert.equal(subjectTone('Filosofia', ['Outra']), first)
})
