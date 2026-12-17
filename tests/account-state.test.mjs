import test from 'node:test'
import assert from 'node:assert/strict'
import { accountStateFromCloud } from '../lib/account-state.mjs'

test('an account with no online data starts empty and does not inherit the demo tasks', () => {
  const empty = { tasks: [], chats: {}, name: 'Student', subjects: [], year: 'Grade 11' }
  const result = accountStateFromCloud({ empty, cloud: null, profile: null, metadata: { full_name: 'Ana' } })
  assert.deepEqual(result.tasks, [])
  assert.equal(result.name, 'Ana')
})

test('an existing account loads its cloud data and preferences', () => {
  const empty = { tasks: [], chats: {}, subjects: [], year: 'Grade 11' }
  const result = accountStateFromCloud({ empty, cloud: { tasks: [{ id: 'online' }], cvProfile: { name: 'Ana' }, subjects: ['Biology'] }, profile: { full_name: 'Ana', school_year: '12.º ano', subjects: ['Mathematics (A)'] }, metadata: {} })
  assert.deepEqual(result.tasks, [{ id: 'online' }])
  assert.deepEqual(result.subjects, ['Mathematics (A)'])
  assert.deepEqual(result.cvProfile, { name: 'Ana' })
  // The old "12.º ano" format is mapped to the new one.
  assert.equal(result.year, 'Grade 12')
})
