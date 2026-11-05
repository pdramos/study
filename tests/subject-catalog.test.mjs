import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_SUBJECTS, cleanSubjectName, subjectSuggestions, toggleSubject } from '../lib/subject-catalog.mjs'

test('as sugestões seguem o ano escolar', () => {
  assert.ok(subjectSuggestions('8.º ano').includes('Ciências Naturais'))
  assert.ok(subjectSuggestions('11.º ano').includes('Física e Química A'))
  assert.ok(subjectSuggestions('12.º ano').includes('Psicologia B'))
  assert.deepEqual(subjectSuggestions('Ensino superior'), [])
})

test('ligar e desligar mantém a ordem de escolha', () => {
  let list = toggleSubject([], 'Português')
  list = toggleSubject(list, 'Matemática A')
  list = toggleSubject(list, 'Biologia e Geologia')
  assert.deepEqual(list, ['Português', 'Matemática A', 'Biologia e Geologia'])
  assert.deepEqual(toggleSubject(list, 'matemática a'), ['Português', 'Biologia e Geologia'])
})

test('nomes escritos à mão ficam limpos e sem vírgulas', () => {
  assert.equal(cleanSubjectName('  Oficina, de   Teatro '), 'Oficina de Teatro')
  assert.deepEqual(toggleSubject([], '   '), [])
})

test('não passa do máximo de disciplinas', () => {
  const full = Array.from({ length: MAX_SUBJECTS }, (_, i) => `D${i}`)
  assert.equal(toggleSubject(full, 'Outra').length, MAX_SUBJECTS)
  assert.equal(toggleSubject(full, 'D0').length, MAX_SUBJECTS - 1)
})
