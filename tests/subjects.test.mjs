import test from 'node:test'
import assert from 'node:assert/strict'
import { SUBJECT_TONES, subjectTone } from '../lib/subjects.mjs'

const subjects = ['Matemática A', 'Português', 'Biologia e Geologia', 'Físico-Química']

test('a cor segue a posição da disciplina no Perfil', () => {
  assert.equal(subjectTone('Matemática A', subjects), 0)
  assert.equal(subjectTone('Português', subjects), 1)
  assert.equal(subjectTone('Físico-Química', subjects), 3)
})

test('maiúsculas e espaços não mudam a cor', () => {
  assert.equal(subjectTone('  português ', subjects), 1)
})

test('sem disciplina ou "Geral" não há cor', () => {
  assert.equal(subjectTone('', subjects), null)
  assert.equal(subjectTone(undefined, subjects), null)
  assert.equal(subjectTone('Geral', subjects), null)
})

test('a lista dá a volta depois do último tom', () => {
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
