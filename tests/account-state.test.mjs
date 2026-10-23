import test from 'node:test'
import assert from 'node:assert/strict'
import { accountStateFromCloud } from '../lib/account-state.mjs'

test('uma conta sem dados online começa vazia e não herda as tarefas da demonstração', () => {
  const empty = { tasks: [], chats: {}, name: 'Estudante', subjects: [], year: '11.º ano' }
  const result = accountStateFromCloud({ empty, cloud: null, profile: null, metadata: { full_name: 'Ana' } })
  assert.deepEqual(result.tasks, [])
  assert.equal(result.name, 'Ana')
})

test('uma conta existente carrega dados e preferências da cloud', () => {
  const empty = { tasks: [], chats: {}, subjects: [], year: '11.º ano' }
  const result = accountStateFromCloud({ empty, cloud: { tasks: [{ id: 'online' }], cvProfile: { name: 'Ana' }, subjects: ['Biologia'] }, profile: { full_name: 'Ana', school_year: '12.º ano', subjects: ['Matemática A'] }, metadata: {} })
  assert.deepEqual(result.tasks, [{ id: 'online' }])
  assert.deepEqual(result.subjects, ['Matemática A'])
  assert.deepEqual(result.cvProfile, { name: 'Ana' })
  assert.equal(result.year, '12.º ano')
})
