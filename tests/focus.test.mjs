import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeFocusSessions, newFocusSession, studyMinutesByDay } from '../lib/focus.mjs'
import { mergeStates } from '../lib/state-sync.mjs'

const empty = { tasks: [], conversations: [], summaries: [], studyLog: {}, pomodoroSessions: 0 }

test('two devices studying on the same day add up their minutes', () => {
  const day = '2026-11-04'
  const phone = newFocusSession({ minutes: 25, day, endedAt: '2026-11-04T14:00:00Z' })
  const laptop = newFocusSession({ minutes: 45, day, endedAt: '2026-11-04T15:00:00Z' })
  const server = { ...empty, studyLog: { [day]: 10 }, focusSessions: [laptop] }
  const local = { ...empty, studyLog: { [day]: 10 }, focusSessions: [phone] }
  const merged = mergeStates(server, local, empty)
  assert.equal(merged.focusSessions.length, 2)
  assert.equal(studyMinutesByDay(merged)[day], 10 + 25 + 45)
})

test('the same session coming from both sides counts once', () => {
  const session = newFocusSession({ minutes: 25, day: '2026-11-04', endedAt: '2026-11-04T14:00:00Z' })
  assert.equal(mergeFocusSessions([session], [session]).length, 1)
})

test('the old per-day log still counts', () => {
  assert.deepEqual(studyMinutesByDay({ studyLog: { '2026-11-01': 50 } }), { '2026-11-01': 50 })
})

test('the session stays on the day it ended', () => {
  const session = newFocusSession({ minutes: 25, day: '2026-11-04', endedAt: '2026-11-04T23:55:00Z' })
  assert.equal(studyMinutesByDay({ focusSessions: [session] })['2026-11-04'], 25)
})
