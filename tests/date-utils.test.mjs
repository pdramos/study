import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'

// Testa o código real de lib/date-utils.ts: o Node remove os tipos e o
// módulo é carregado como ESM.
const source = stripTypeScriptTypes(readFileSync(new URL('../lib/date-utils.ts', import.meta.url), 'utf8'))
const { addDaysToKey, countLabel, formatWeekRange, hasDueInfo, monthGrid, parseLegacyDue, tasksOnDay, weekKeys, weekStartKey } = await import(`data:text/javascript,${encodeURIComponent(source)}`)

const at = (iso) => new Date(iso)

test('uma data explícita ganha a "Hoje" gravado noutro dia', () => {
  assert.equal(parseLegacyDue('Hoje, 24 out', at('2026-10-29T10:00:00Z')), '2026-10-24')
})

test('"Atrasada" com data mantém a data', () => {
  assert.equal(parseLegacyDue('Atrasada · 20 out', at('2026-10-29T10:00:00Z')), '2026-10-20')
  assert.equal(parseLegacyDue('Atrasada', at('2026-10-29T10:00:00Z')), null)
})

test('na viragem do ano, "5 jan" lido em dezembro é o janeiro seguinte', () => {
  assert.equal(parseLegacyDue('Seg, 5 jan', at('2026-12-28T10:00:00Z')), '2027-01-05')
  assert.equal(parseLegacyDue('Seg, 28 dez', at('2027-01-03T10:00:00Z')), '2026-12-28')
})

test('palavras relativas sem data continuam a funcionar', () => {
  assert.equal(parseLegacyDue('Amanhã', at('2026-10-29T10:00:00Z')), '2026-10-30')
})

test('somar dias atravessa a mudança de hora sem saltar dias', () => {
  assert.equal(addDaysToKey('2026-03-29', -1), '2026-03-28')
  assert.equal(addDaysToKey('2026-10-25', 1), '2026-10-26')
})

const { groupTasksByWhen, doneLabel } = await import(`data:text/javascript,${encodeURIComponent(
  stripTypeScriptTypes(readFileSync(new URL('../lib/date-utils.ts', import.meta.url), 'utf8')),
)}`)

test('as tarefas por fazer agrupam-se por quando, e as feitas ficam de fora', () => {
  const today = '2026-11-04'
  const tasks = [
    { id: 'a', title: 'a', due: '', date: '2026-11-02', done: false },
    { id: 'b', title: 'b', due: '', date: '2026-11-04', done: false },
    { id: 'c', title: 'c', due: '', date: '2026-11-11', done: false },
    { id: 'd', title: 'd', due: '', date: '2026-11-12', done: false },
    { id: 'e', title: 'e', due: 'Sem prazo', done: false },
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

test('uma tarefa feita nunca diz "Atrasada"', () => {
  const label = doneLabel({ id: 'f', title: 'f', due: '', date: '2020-01-05', done: true })
  assert.equal(label.includes('Atrasada'), false)
  assert.ok(label.startsWith('Feita'))
})

test('"Sem prazo" não conta como prazo; uma data ou texto antigo contam', () => {
  assert.equal(hasDueInfo({ title: 'a', due: 'Sem prazo', done: false }), false)
  assert.equal(hasDueInfo({ title: 'a', due: '', done: false }), false)
  assert.equal(hasDueInfo({ title: 'a', due: 'Sem prazo', date: '2026-11-06', done: false }), true)
  assert.equal(hasDueInfo({ title: 'a', due: 'Próxima aula', done: false }), true)
})

test('a semana começa à segunda-feira', () => {
  assert.equal(weekStartKey('2026-11-04'), '2026-11-02') // quarta
  assert.equal(weekStartKey('2026-11-02'), '2026-11-02') // segunda
  assert.equal(weekStartKey('2026-11-08'), '2026-11-02') // domingo
  assert.deepEqual(weekKeys('2026-12-28').slice(-2), ['2027-01-02', '2027-01-03'])
})

test('intervalo da semana no mesmo mês e entre meses', () => {
  assert.equal(formatWeekRange('2026-11-02'), '2–8 nov')
  assert.equal(formatWeekRange('2026-10-26'), '26 out – 1 nov')
})

test('grelha do mês começa à segunda e completa a última semana', () => {
  const cells = monthGrid(2026, 11) // 1 de novembro de 2026 é domingo
  assert.equal(cells.length % 7, 0)
  assert.equal(cells.slice(0, 6).every((cell) => cell === null), true)
  assert.equal(cells[6], '2026-11-01')
  assert.equal(cells.filter(Boolean).length, 30)
})

test('tarefas de um dia: testes primeiro, concluídas no fim', () => {
  const tasks = [
    { id: 'a', title: 'Ficha', kind: 'tarefa', due: '', date: '2026-11-06', done: false },
    { id: 'b', title: 'Feito', kind: 'teste', due: '', date: '2026-11-06', done: true },
    { id: 'c', title: 'Teste', kind: 'teste', due: '', date: '2026-11-06', done: false },
    { id: 'd', title: 'Outro dia', kind: 'teste', due: '', date: '2026-11-07', done: false },
  ]
  assert.deepEqual(tasksOnDay(tasks, '2026-11-06').map((task) => task.id), ['c', 'a', 'b'])
})

test('contagens no singular e no plural', () => {
  assert.equal(countLabel(0, 'prazo', 'prazos'), 'sem prazos')
  assert.equal(countLabel(1, 'prazo', 'prazos'), '1 prazo')
  assert.equal(countLabel(3, 'prazo', 'prazos'), '3 prazos')
})

test('tarefas de um dia: quem chama decide o que é um teste (tipo deduzido)', () => {
  const tasks = [
    { id: 'ficha', title: 'Ficha 3', kind: 'tarefa', due: '', date: '2026-11-06', done: false },
    { id: 'antigo', title: 'Teste de Matemática', due: '', date: '2026-11-06', done: false },
  ]
  const deduced = (task) => task.kind === 'teste' || /teste/i.test(task.title)
  assert.deepEqual(tasksOnDay(tasks, '2026-11-06', deduced).map((task) => task.id), ['antigo', 'ficha'])
})
