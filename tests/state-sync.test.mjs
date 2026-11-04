import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeStates, studyStreak, trimState, withDeleted } from '../lib/state-sync.mjs'

const empty = { tasks: [], conversations: [], summaries: [], studyLog: {}, pomodoroSessions: 0, name: 'Estudante', cv: '' }

test('uma tarefa criada noutro dispositivo não se perde ao guardar um estado antigo', () => {
  const server = { ...empty, tasks: [{ id: 'a', title: 'Do telemóvel' }] }
  const local = { ...empty, tasks: [{ id: 'b', title: 'Do portátil' }] }
  const merged = mergeStates(server, local, empty)
  assert.deepEqual(merged.tasks.map((t) => t.id).sort(), ['a', 'b'])
})

test('uma tarefa eliminada não reaparece pela fusão', () => {
  const server = { ...empty, tasks: [{ id: 'a', title: 'x' }] }
  const local = { ...empty, tasks: [], deletedIds: withDeleted(empty, 'a') }
  assert.equal(mergeStates(server, local, empty).tasks.length, 0)
})

test('a conversa mais recente ganha quando as duas versões mudaram', () => {
  const server = { ...empty, conversations: [{ id: 'c', updatedAt: '2026-10-29T10:00:00Z', messages: [1, 2, 3] }] }
  const local = { ...empty, conversations: [{ id: 'c', updatedAt: '2026-10-29T09:00:00Z', messages: [1] }] }
  assert.equal(mergeStates(server, local, empty).conversations[0].messages.length, 3)
})

test('campos locais por defeito não apagam dados do servidor', () => {
  const server = { ...empty, cv: 'CV completo' }
  const local = { ...empty }
  assert.equal(mergeStates(server, local, empty).cv, 'CV completo')
})

test('o registo de estudo fica com o maior valor de cada dia', () => {
  const merged = mergeStates(
    { ...empty, studyLog: { '2026-10-28': 50 }, pomodoroSessions: 4 },
    { ...empty, studyLog: { '2026-10-28': 25, '2026-10-29': 25 }, pomodoroSessions: 3 },
    empty,
  )
  assert.deepEqual(merged.studyLog, { '2026-10-28': 50, '2026-10-29': 25 })
  assert.equal(merged.pomodoroSessions, 4)
})

test('trimState remove as conversas mais antigas até caber no limite', () => {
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

test('a sequência conta dias seguidos e atravessa a mudança de hora', () => {
  const log = { '2026-10-24': 25, '2026-10-25': 25, '2026-10-26': 25 }
  assert.equal(studyStreak(log, '2026-10-26'), 3)
  assert.equal(studyStreak(log, '2026-10-27'), 3)
  assert.equal(studyStreak(log, '2026-10-28'), 0)
})

test('a alteração mais recente de uma tarefa ganha entre dispositivos', () => {
  const server = { ...empty, tasks: [{ id: 'y', title: 'Y', done: true, updatedAt: '2026-11-04T10:00:00Z' }] }
  const local = { ...empty, tasks: [{ id: 'y', title: 'Y', done: false, updatedAt: '2026-11-04T09:00:00Z' }] }
  assert.equal(mergeStates(server, local, empty).tasks[0].done, true)
  const localNewer = { ...empty, tasks: [{ id: 'y', title: 'Y2', done: false, updatedAt: '2026-11-04T11:00:00Z' }] }
  assert.equal(mergeStates(server, localNewer, empty).tasks[0].title, 'Y2')
})

test('sem data de alteração, mantém-se a versão local (tarefas antigas)', () => {
  const server = { ...empty, tasks: [{ id: 'z', title: 'servidor' }] }
  const local = { ...empty, tasks: [{ id: 'z', title: 'local' }] }
  assert.equal(mergeStates(server, local, empty).tasks[0].title, 'local')
})
