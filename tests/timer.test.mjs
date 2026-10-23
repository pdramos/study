import test from 'node:test'
import assert from 'node:assert/strict'
import { secondsUntil } from '../lib/timer.mjs'

test('o Pomodoro acompanha o relógio mesmo após uma pausa de execução do separador', () => {
  const start = Date.UTC(2026, 9, 23, 10, 0, 0)
  const deadline = start + 25 * 60 * 1000
  assert.equal(secondsUntil(deadline, start), 1500)
  assert.equal(secondsUntil(deadline, start + 2 * 60 * 1000), 1380)
  assert.equal(secondsUntil(deadline, deadline + 60 * 1000), 0)
})
