import test from 'node:test'
import assert from 'node:assert/strict'
import { effectiveKind, isAssessment, kindLabel, normalizeTask, normalizeTasks } from '../lib/tasks.mjs'
import { mergeStates } from '../lib/state-sync.mjs'

test('"General" and "Event" (and the old Portuguese values) stop being subjects, sem mexer no resto', () => {
  assert.equal(normalizeTask({ id: 'a', title: 'Read', subject: 'General' }).subject, '')
  assert.equal(normalizeTask({ id: 'a2', title: 'Read', subject: 'Geral' }).subject, '')
  assert.equal(normalizeTask({ id: 'b', title: 'Read', subject: 'Event' }).subject, '')
  const kept = { id: 'c', title: 'Chemistry test', subject: 'Mathematics (A)' }
  assert.equal(normalizeTask(kept), kept)
  assert.equal('kind' in normalizeTask({ id: 'd', title: 'Chemistry test', subject: 'General' }), false)
})

test('the inferred kind is display-only and respects whole words', () => {
  assert.equal(effectiveKind({ title: 'Chemistry test' }), 'teste')
  assert.equal(effectiveKind({ title: 'National Portuguese exam' }), 'exame')
  assert.equal(effectiveKind({ title: 'English mini-test' }), 'teste')
  assert.equal(effectiveKind({ title: 'History quiz' }), 'teste')
  assert.equal(effectiveKind({ title: 'Group assignment' }), 'trabalho')
  for (const title of [
    'Study for the chemistry test',
    'Sign the maths test',
    'Correct the test',
    'Go to the library, probably',
    'Read the testimony',
    'Do worksheet 3',
  ]) {
    assert.equal(effectiveKind({ title }), 'tarefa', title)
  }
})

test('the kind chosen by the student always wins', () => {
  assert.equal(effectiveKind({ title: 'Chemistry test', kind: 'tarefa' }), 'tarefa')
  assert.equal(effectiveKind({ title: 'Read', kind: 'exame' }), 'exame')
})

test('old tasks with a subject (from the Calendar) count as a test', () => {
  assert.equal(isAssessment({ title: 'Mathematics', subject: 'Mathematics (A)' }), true)
  assert.equal(isAssessment({ title: 'Do worksheet 3', subject: '' }), false)
  assert.equal(kindLabel(undefined), 'Task')
})

test('normalizeTasks does not create a new state when there is nothing to change', () => {
  const state = { tasks: [{ id: 'a', title: 'Read', subject: 'Portuguese' }] }
  assert.equal(normalizeTasks(state), state)
})

test('merging across devices keeps the kind and the empty subject', () => {
  const empty = { tasks: [], conversations: [], summaries: [], studyLog: {}, pomodoroSessions: 0 }
  const server = { ...empty, tasks: [normalizeTask({ id: 'a', title: 'Chemistry test', subject: 'Evento' })] }
  const local = { ...empty, tasks: [{ id: 'b', title: 'Read', subject: '', kind: 'tarefa' }] }
  const merged = mergeStates(server, local, empty)
  const a = merged.tasks.find((task) => task.id === 'a')
  assert.equal(a.subject, '')
  assert.equal(effectiveKind(a), 'teste')
  assert.equal(merged.tasks.find((task) => task.id === 'b').kind, 'tarefa')
})
