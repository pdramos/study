import test from 'node:test'
import assert from 'node:assert/strict'

// Old replica of the lib/date-utils.ts functions. The newer date tests
// import the real code: see tests/date-utils.test.mjs.
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const WEEKDAYS_SHORT = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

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
  if (!parts) return 'No due date'
  const today = dayKey(now)
  const difference = daysBetweenKeys(today, key)
  const shortDate = `${MONTHS_SHORT[parts.month - 1]} ${parts.day}`
  if (difference === 0) return 'Today, ' + shortDate
  if (difference === 1) return 'Tomorrow, ' + shortDate
  if (difference < 0) {
    const late = Math.abs(difference)
    return 'Overdue ' + late + (late === 1 ? ' day' : ' days') + ' (' + shortDate + ')'
  }
  const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12)).getUTCDay()
  return `${WEEKDAYS_SHORT[weekday]}, ${shortDate}`
}

function dueLabel(task, now = new Date()) {
  if (task.date && dateKeyParts(task.date)) return formatDueDisplay(task.date, now)
  if (task.due) return task.due
  return 'No due date'
}

test('an overdue task shows "Overdue" and not the old saved text', () => {
  const task = { id: '1', title: 'Test', due: 'Fri, Oct 24', date: '2026-10-24', subject: 'X', done: false }
  const label = dueLabel(task, new Date('2026-10-25T12:00:00Z'))
  assert.equal(label, 'Overdue 1 day (Oct 24)')
  assert.ok(!label.includes('Fri, Oct 24'))
})

test('tasks due today and tomorrow are labelled correctly', () => {
  const today = { id: '1', title: 'A', due: 'x', date: '2026-10-25', subject: 'X', done: false }
  const tomorrow = { id: '2', title: 'B', due: 'x', date: '2026-10-26', subject: 'X', done: false }
  assert.equal(dueLabel(today, new Date('2026-10-25T10:00:00Z')), 'Today, Oct 25')
  assert.equal(dueLabel(tomorrow, new Date('2026-10-25T10:00:00Z')), 'Tomorrow, Oct 26')
})

test('a future task keeps its weekday', () => {
  const task = { id: '1', title: 'A', due: 'x', date: '2026-10-30', subject: 'X', done: false }
  assert.equal(dueLabel(task, new Date('2026-10-25T10:00:00Z')), 'Fri, Oct 30')
})

test('a task without a date keeps the old text or No due date', () => {
  assert.equal(dueLabel({ id: '1', title: 'A', due: 'No due date', subject: 'X', done: false }), 'No due date')
  assert.equal(dueLabel({ id: '2', title: 'B', due: 'anything', subject: 'X', done: false }), 'anything')
})
