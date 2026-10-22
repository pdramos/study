import test from 'node:test'
import assert from 'node:assert/strict'
import { canUseFeature, getPlanLimits } from '../lib/plans.mjs'

test('plano gratuito e Premium aplicam limites e acesso diferenciados', () => {
  assert.equal(getPlanLimits('free').questionsPerDay, 10)
  assert.equal(getPlanLimits('premium').questionsPerDay, 100)
  assert.equal(getPlanLimits('premium').summariesPerMonth, 30)
  assert.equal(canUseFeature('free', 'voice'), false)
  assert.equal(canUseFeature('premium', 'voice'), true)
})

test('planos desconhecidos usam limites gratuitos por segurança', () => {
  assert.deepEqual(getPlanLimits('unknown'), getPlanLimits('free'))
})
