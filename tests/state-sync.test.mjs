import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeStates, studyStreak, trimState, withDeleted } from '../lib/state-sync.mjs'

const empty = { tasks: [], conversations: [], summaries: [], studyLog: {}, pomodoroSessions: 0, name: 'Student', cv: '' }

test('a task created on another device is not lost when saving an old state', () => {
  const server = { ...empty, tasks: [{ id: 'a', title: 'From the phone' }] }
  const local = { ...empty, tasks: [{ id: 'b', title: 'From the laptop' }] }
  const merged = mergeStates(server, local, empty)
  assert.deepEqual(merged.tasks.map((t) => t.id).sort(), ['a', 'b'])
})

test('a deleted task does not reappear through the merge', () => {
  const server = { ...empty, tasks: [{ id: 'a', title: 'x' }] }
  const local = { ...empty, tasks: [], deletedIds: withDeleted(empty, 'a') }
  assert.equal(mergeStates(server, local, empty).tasks.length, 0)
})

test('the most recent conversation wins when both versions changed', () => {
  const server = { ...empty, conversations: [{ id: 'c', updatedAt: '2026-10-29T10:00:00Z', messages: [1, 2, 3] }] }
  const local = { ...empty, conversations: [{ id: 'c', updatedAt: '2026-10-29T09:00:00Z', messages: [1] }] }
  assert.equal(mergeStates(server, local, empty).conversations[0].messages.length, 3)
})

test('default local fields do not erase server data', () => {
  const server = { ...empty, cv: 'CV completo' }
  const local = { ...empty }
  assert.equal(mergeStates(server, local, empty).cv, 'CV completo')
})

test('the study log keeps the highest value of each day', () => {
  const merged = mergeStates(
    { ...empty, studyLog: { '2026-10-28': 50 }, pomodoroSessions: 4 },
    { ...empty, studyLog: { '2026-10-28': 25, '2026-10-29': 25 }, pomodoroSessions: 3 },
    empty,
  )
  assert.deepEqual(merged.studyLog, { '2026-10-28': 50, '2026-10-29': 25 })
  assert.equal(merged.pomodoroSessions, 4)
})

test('trimState removes the oldest conversations until it fits the limit', () => {
  const big = 'x'.repeat(1000)
  const conversations = Array.from({ length: 10 }, (_, i) => ({
    id: String(i),
    updatedAt: `2026-10-${String(10 + i).padStart(2, '0')}`,
    messages: [{ content: big }],
  }))
  const { state, removed } = trimState({ conversations }, 5000)
  assert.ok(removed > 0)
  assert.ok(JSON.stringify(state).length <= 5000)
  assert.equal(state.conversations[0].id, '9')
})

test('the streak counts consecutive days and crosses the clock change', () => {
  const log = { '2026-10-24': 25, '2026-10-25': 25, '2026-10-26': 25 }
  assert.equal(studyStreak(log, '2026-10-26'), 3)
  assert.equal(studyStreak(log, '2026-10-27'), 3)
  assert.equal(studyStreak(log, '2026-10-28'), 0)
})

test('the most recent change to a task wins across devices', () => {
  const server = { ...empty, tasks: [{ id: 'y', title: 'Y', done: true, updatedAt: '2026-11-04T10:00:00Z' }] }
  const local = { ...empty, tasks: [{ id: 'y', title: 'Y', done: false, updatedAt: '2026-11-04T09:00:00Z' }] }
  assert.equal(mergeStates(server, local, empty).tasks[0].done, true)
  const localNewer = { ...empty, tasks: [{ id: 'y', title: 'Y2', done: false, updatedAt: '2026-11-04T11:00:00Z' }] }
  assert.equal(mergeStates(server, localNewer, empty).tasks[0].title, 'Y2')
})

test('without a change date, the local version is kept (old tasks)', () => {
  const server = { ...empty, tasks: [{ id: 'z', title: 'servidor' }] }
  const local = { ...empty, tasks: [{ id: 'z', title: 'local' }] }
  assert.equal(mergeStates(server, local, empty).tasks[0].title, 'local')
})
