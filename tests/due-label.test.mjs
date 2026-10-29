import test from 'node:test'
import assert from 'node:assert/strict'

// Réplica antiga das funções de lib/date-utils.ts. Os testes novos de datas
// importam o código real: ver tests/date-utils.test.mjs.
const MONTHS_SHORT = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez']
const WEEKDAYS_SHORT = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']

const dayKey = (date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Lisbon',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)

function dateKeyParts(key) {
  const match = key.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return { year, month, day }
}

function daysBetweenKeys(from, to) {
  const a = dateKeyParts(from)
  const b = dateKeyParts(to)
  if (!a || !b) return 0
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86400000,
  )
}

function formatDueDisplay(key, now = new Date()) {
  const parts = dateKeyParts(key)
  if (!parts) return 'Sem prazo'
  const today = dayKey(now)
  const difference = daysBetweenKeys(today, key)
  const shortDate = `${parts.day} ${MONTHS_SHORT[parts.month - 1]}`
  if (difference === 0) return 'Hoje, ' + shortDate
  if (difference === 1) return 'Amanhã, ' + shortDate
  if (difference < 0) {
    const late = Math.abs(difference)
    return 'Atrasada ' + late + (late === 1 ? ' dia' : ' dias') + ' (' + shortDate + ')'
  }
  const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12)).getUTCDay()
  return `${WEEKDAYS_SHORT[weekday]}, ${shortDate}`
}

function dueLabel(task, now = new Date()) {
  if (task.date && dateKeyParts(task.date)) return formatDueDisplay(task.date, now)
  if (task.due) return task.due
  return 'Sem prazo'
}

test('tarefa atrasada mostra "Atrasada" e nao o texto antigo gravado', () => {
  const task = { id: '1', title: 'Prova', due: 'Sex, 24 out', date: '2026-10-24', subject: 'X', done: false }
  const label = dueLabel(task, new Date('2026-10-25T12:00:00Z'))
  assert.equal(label, 'Atrasada 1 dia (24 out)')
  assert.ok(!label.includes('Sex, 24 out'))
})

test('tarefa de hoje e de amanha sao rotuladas corretamente', () => {
  const today = { id: '1', title: 'A', due: 'x', date: '2026-10-25', subject: 'X', done: false }
  const tomorrow = { id: '2', title: 'B', due: 'x', date: '2026-10-26', subject: 'X', done: false }
  assert.equal(dueLabel(today, new Date('2026-10-25T10:00:00Z')), 'Hoje, 25 out')
  assert.equal(dueLabel(tomorrow, new Date('2026-10-25T10:00:00Z')), 'Amanhã, 26 out')
})

test('tarefa futura mantem o dia da semana', () => {
  const task = { id: '1', title: 'A', due: 'x', date: '2026-10-30', subject: 'X', done: false }
  assert.equal(dueLabel(task, new Date('2026-10-25T10:00:00Z')), 'Sex, 30 out')
})

test('tarefa sem data mantem o texto antigo ou Sem prazo', () => {
  assert.equal(dueLabel({ id: '1', title: 'A', due: 'Sem prazo', subject: 'X', done: false }), 'Sem prazo')
  assert.equal(dueLabel({ id: '2', title: 'B', due: 'qualquer', subject: 'X', done: false }), 'qualquer')
})
