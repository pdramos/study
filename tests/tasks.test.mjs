import test from 'node:test'
import assert from 'node:assert/strict'
import { effectiveKind, isAssessment, kindLabel, normalizeTask, normalizeTasks } from '../lib/tasks.mjs'
import { mergeStates } from '../lib/state-sync.mjs'

test('"Geral" e "Evento" deixam de ser disciplinas, sem mexer no resto', () => {
  assert.equal(normalizeTask({ id: 'a', title: 'Ler', subject: 'Geral' }).subject, '')
  assert.equal(normalizeTask({ id: 'b', title: 'Ler', subject: 'Evento' }).subject, '')
  const kept = { id: 'c', title: 'Teste de FQ', subject: 'Matemática A' }
  assert.equal(normalizeTask(kept), kept)
  assert.equal('kind' in normalizeTask({ id: 'd', title: 'Teste de FQ', subject: 'Geral' }), false)
})

test('o tipo deduzido só serve para mostrar e respeita palavras inteiras', () => {
  assert.equal(effectiveKind({ title: 'Teste de FQ' }), 'teste')
  assert.equal(effectiveKind({ title: 'Exame nacional de Português' }), 'exame')
  assert.equal(effectiveKind({ title: 'Miniteste de Inglês' }), 'teste')
  assert.equal(effectiveKind({ title: 'Questão-aula de História' }), 'teste')
  assert.equal(effectiveKind({ title: 'Trabalho de grupo' }), 'trabalho')
  for (const title of [
    'Estudar para o teste de FQ',
    'Assinar o teste de Matemática',
    'Corrigir a prova',
    'Provavelmente ir à biblioteca',
    'Ler o testemunho',
    'Fazer ficha 3',
  ]) {
    assert.equal(effectiveKind({ title }), 'tarefa', title)
  }
})

test('o tipo escolhido pelo aluno ganha sempre', () => {
  assert.equal(effectiveKind({ title: 'Teste de FQ', kind: 'tarefa' }), 'tarefa')
  assert.equal(effectiveKind({ title: 'Ler', kind: 'exame' }), 'exame')
})

test('tarefas antigas com disciplina (do Calendário) contam como teste', () => {
  assert.equal(isAssessment({ title: 'Matemática', subject: 'Matemática A' }), true)
  assert.equal(isAssessment({ title: 'Fazer ficha 3', subject: '' }), false)
  assert.equal(kindLabel(undefined), 'Tarefa')
})

test('normalizeTasks não cria um estado novo quando não há nada a mudar', () => {
  const state = { tasks: [{ id: 'a', title: 'Ler', subject: 'Português' }] }
  assert.equal(normalizeTasks(state), state)
})

test('a fusão entre dispositivos mantém o tipo e a disciplina vazia', () => {
  const empty = { tasks: [], conversations: [], summaries: [], studyLog: {}, pomodoroSessions: 0 }
  const server = { ...empty, tasks: [normalizeTask({ id: 'a', title: 'Teste de FQ', subject: 'Evento' })] }
  const local = { ...empty, tasks: [{ id: 'b', title: 'Ler', subject: '', kind: 'tarefa' }] }
  const merged = mergeStates(server, local, empty)
  const a = merged.tasks.find((task) => task.id === 'a')
  assert.equal(a.subject, '')
  assert.equal(effectiveKind(a), 'teste')
  assert.equal(merged.tasks.find((task) => task.id === 'b').kind, 'tarefa')
})
