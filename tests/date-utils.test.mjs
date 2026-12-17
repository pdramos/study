import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'

// Tests the real code of lib/date-utils.ts: Node strips the types and the
// module is loaded as ESM.
const source = stripTypeScriptTypes(readFileSync(new URL('../lib/date-utils.ts', import.meta.url), 'utf8'))
const { addDaysToKey, countLabel, formatWeekRange, hasDueInfo, monthGrid, parseLegacyDue, tasksOnDay, weekKeys, weekStartKey } = await import(`data:text/javascript,${encodeURIComponent(source)}`)

const at = (iso) => new Date(iso)

test('an explicit date beats a "Today" saved on another day', () => {
  assert.equal(parseLegacyDue('Hoje, 24 out', at('2026-10-29T10:00:00Z')), '2026-10-24')
})

test('"Overdue" with a date keeps the date', () => {
  assert.equal(parseLegacyDue('Atrasada · 20 out', at('2026-10-29T10:00:00Z')), '2026-10-20')
  assert.equal(parseLegacyDue('Atrasada', at('2026-10-29T10:00:00Z')), null)
})

test('at the turn of the year, "Jan 5" read in December is the next January', () => {
  assert.equal(parseLegacyDue('Mon, Jan 5', at('2026-12-28T10:00:00Z')), '2027-01-05')
  assert.equal(parseLegacyDue('Mon, Dec 28', at('2027-01-03T10:00:00Z')), '2026-12-28')
})

test('relative words without a date keep working', () => {
  assert.equal(parseLegacyDue('Amanhã', at('2026-10-29T10:00:00Z')), '2026-10-30')
  assert.equal(parseLegacyDue('Tomorrow', at('2026-10-29T10:00:00Z')), '2026-10-30')
  assert.equal(parseLegacyDue('Today, Oct 24', at('2026-10-29T10:00:00Z')), '2026-10-24')
})

test('adding days crosses the clock change without skipping days', () => {
  assert.equal(addDaysToKey('2026-03-29', -1), '2026-03-28')
  assert.equal(addDaysToKey('2026-10-25', 1), '2026-10-26')
})

const { groupTasksByWhen, doneLabel } = await import(`data:text/javascript,${encodeURIComponent(
  stripTypeScriptTypes(readFileSync(new URL('../lib/date-utils.ts', import.meta.url), 'utf8')),
)}`)

test('open tasks are grouped by when, and finished ones are left out', () => {
  const today = '2026-11-04'
  const tasks = [
    { id: 'a', title: 'a', due: '', date: '2026-11-02', done: false },
    { id: 'b', title: 'b', due: '', date: '2026-11-04', done: false },
    { id: 'c', title: 'c', due: '', date: '2026-11-11', done: false },
    { id: 'd', title: 'd', due: '', date: '2026-11-12', done: false },
    { id: 'e', title: 'e', due: 'No due date', done: false },
    { id: 'f', title: 'f', due: '', date: '2026-11-01', done: true },
  ]
  const groups = groupTasksByWhen(tasks, today)
  assert.deepEqual(groups.map((g) => [g.id, g.tasks.map((t) => t.id).join('')]), [
    ['overdue', 'a'],
    ['today', 'b'],
    ['week', 'c'],
    ['later', 'd'],
    ['none', 'e'],
  ])
})

test('a finished task never says "Overdue"', () => {
  const label = doneLabel({ id: 'f', title: 'f', due: '', date: '2020-01-05', done: true })
  assert.equal(label.includes('Overdue'), false)
  assert.ok(label.startsWith('Done'))
})

test('"No due date" does not count as a deadline; a date or old text does', () => {
  assert.equal(hasDueInfo({ title: 'a', due: 'No due date', done: false }), false)
  assert.equal(hasDueInfo({ title: 'a', due: '', done: false }), false)
  assert.equal(hasDueInfo({ title: 'a', due: 'No due date', date: '2026-11-06', done: false }), true)
  assert.equal(hasDueInfo({ title: 'a', due: 'Next class', done: false }), true)
})

test('the week starts on Monday', () => {
  assert.equal(weekStartKey('2026-11-04'), '2026-11-02') // Wednesday
  assert.equal(weekStartKey('2026-11-02'), '2026-11-02') // Monday
  assert.equal(weekStartKey('2026-11-08'), '2026-11-02') // Sunday
  assert.deepEqual(weekKeys('2026-12-28').slice(-2), ['2027-01-02', '2027-01-03'])
})

test('week range within one month and across months', () => {
  assert.equal(formatWeekRange('2026-11-02'), 'Nov 2–8')
  assert.equal(formatWeekRange('2026-10-26'), 'Oct 26 – Nov 1')
})

test('the month grid starts on Monday and completes the last week', () => {
  const cells = monthGrid(2026, 11) // 1 November 2026 is a Sunday
  assert.equal(cells.length % 7, 0)
  assert.equal(cells.slice(0, 6).every((cell) => cell === null), true)
  assert.equal(cells[6], '2026-11-01')
  assert.equal(cells.filter(Boolean).length, 30)
})

test('tasks of a day: tests first, completed last', () => {
  const tasks = [
    { id: 'a', title: 'Worksheet', kind: 'tarefa', due: '', date: '2026-11-06', done: false },
    { id: 'b', title: 'Done', kind: 'teste', due: '', date: '2026-11-06', done: true },
    { id: 'c', title: 'Test', kind: 'teste', due: '', date: '2026-11-06', done: false },
    { id: 'd', title: 'Another day', kind: 'teste', due: '', date: '2026-11-07', done: false },
  ]
  assert.deepEqual(tasksOnDay(tasks, '2026-11-06').map((task) => task.id), ['c', 'a', 'b'])
})

test('counts in singular and plural', () => {
  assert.equal(countLabel(0, 'deadline', 'deadlines'), 'no deadlines')
  assert.equal(countLabel(1, 'deadline', 'deadlines'), '1 deadline')
  assert.equal(countLabel(3, 'deadline', 'deadlines'), '3 deadlines')
})

test('tarefas de um dia: the caller decides what a test is (inferred kind)', () => {
  const tasks = [
    { id: 'ficha', title: 'Worksheet 3', kind: 'tarefa', due: '', date: '2026-11-06', done: false },
    { id: 'antigo', title: 'Maths test', due: '', date: '2026-11-06', done: false },
  ]
  const deduced = (task) => task.kind === 'teste' || /test/i.test(task.title)
  assert.deepEqual(tasksOnDay(tasks, '2026-11-06', deduced).map((task) => task.id), ['antigo', 'ficha'])
})
