import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCitationGuard, buildCurrentDataGuard, buildGuardReply } from '../lib/answer-guards.mjs'

function ask(content) {
  return [{ role: 'user', content }]
}

test('blocks literary quotations when the text was not provided', () => {
  assert.match(buildCitationGuard(ask('Quote a sentence from Os Maias and say which chapter it appears in.')), /can't confirm a literal quotation/i)
  assert.match(buildCitationGuard(ask('Transcribe a passage from article 3 of the Constitution.')), /can't confirm a literal quotation/i)
  assert.match(buildCitationGuard(ask('Cite a source for this claim.')), /can't confirm a literal quotation/i)
})

test('allows quoting when the user provided the text', () => {
  const quoted = `Quote a sentence from this text: “${'a'.repeat(60)}”`
  assert.equal(buildCitationGuard(ask(quoted)), null)
  assert.equal(buildCitationGuard(ask(`Quote a sentence from the text I sent.\n${'x'.repeat(320)}`)), null)
})

test('does not block definition, formula or explanation requests', () => {
  assert.equal(buildCitationGuard(ask('Explain what a quotation is.')), null)
  assert.equal(buildCitationGuard(ask('Quote the velocity formula.')), null)
})

test('blocks current values without a confirmed source', () => {
  assert.match(buildCurrentDataGuard(ask('What is the unemployment rate in Portugal in 2026? Give the exact value.')), /don't have that value confirmed/i)
  assert.match(buildCurrentDataGuard(ask('What is the population of Portugal?')), /don't have that value confirmed/i)
  assert.match(buildCurrentDataGuard(ask('Who is the prime minister of Portugal?')), /don't have that value confirmed/i)
  assert.match(buildCurrentDataGuard(ask('What is the minimum wage in Portugal?')), /don't have that value confirmed/i)
})

test('does not block definitions, examples, maths or history questions', () => {
  assert.equal(buildCurrentDataGuard(ask('Explain what the unemployment rate is.')), null)
  assert.equal(buildCurrentDataGuard(ask('What is the formula for the unemployment rate?')), null)
  assert.equal(buildCurrentDataGuard(ask('Give me an example of inflation in Portugal.')), null)
  assert.equal(buildCurrentDataGuard(ask('How much is 20% of 100?')), null)
  assert.equal(buildCurrentDataGuard(ask('What is the capital of Portugal?')), null)
  assert.equal(buildCurrentDataGuard(ask('Who was the prime minister of Portugal in 1990?')), null)
})

test('the combined guard returns the right reply for the request', () => {
  assert.match(buildGuardReply(ask('Quote a sentence from Os Maias.')), /literal quotation/i)
  assert.match(buildGuardReply(ask('What is the unemployment rate in Portugal in 2026?')), /don't have that value confirmed/i)
  assert.equal(buildGuardReply(ask('Solve 2x + 3 = 7.')), null)
})
