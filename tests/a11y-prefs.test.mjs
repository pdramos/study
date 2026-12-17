import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_A11Y,
  a11yAttributes,
  breathingPhaseAt,
  isDefaultA11y,
  parseStoredA11y,
  pickVoice,
  sanitizeA11y,
  speakableText,
  SIMPLIFY_PROMPT,
  speechChunks,
} from '../lib/a11y-prefs.mjs'

test('sanitizeA11y descarta valores desconhecidos e completa o que falta', () => {
  assert.deepEqual(sanitizeA11y(null), DEFAULT_A11Y)
  assert.deepEqual(sanitizeA11y({ size: 'gigante', contrast: 'high' }), { ...DEFAULT_A11Y, contrast: 'high' })
  assert.deepEqual(sanitizeA11y('lixo'), DEFAULT_A11Y)
})

test('parseStoredA11y survives invalid JSON', () => {
  assert.deepEqual(parseStoredA11y('{not json'), DEFAULT_A11Y)
  assert.deepEqual(parseStoredA11y(''), DEFAULT_A11Y)
  assert.equal(parseStoredA11y('{"font":"readable"}').font, 'readable')
})

test('a11yAttributes returns one data-* per preference', () => {
  const attrs = a11yAttributes({ size: 'large', motion: 'reduced' })
  assert.equal(attrs['data-a11y-size'], 'large')
  assert.equal(attrs['data-a11y-motion'], 'reduced')
  assert.equal(attrs['data-a11y-font'], 'default')
  assert.equal(Object.keys(attrs).length, 5)
})

test('isDefaultA11y distingue o estado predefinido', () => {
  assert.equal(isDefaultA11y({}), true)
  assert.equal(isDefaultA11y({ spacing: 'relaxed' }), false)
})

test('speakableText strips Markdown, code and links', () => {
  const md = '## Title\n- **Step** one with `x^2`\n```js\ncode()\n```\nSee [here](http://a.b).'
  const out = speakableText(md)
  assert.equal(out.includes('#'), false)
  assert.equal(out.includes('*'), false)
  assert.equal(out.includes('code()'), false)
  assert.equal(out.includes('http'), false)
  assert.match(out, /Step one with x\^2/)
  assert.match(out, /See here\./)
})

test('speechChunks respects the maximum size and loses no text', () => {
  const text = Array.from({ length: 40 }, (_, i) => `Sentence number ${i}.`).join(' ')
  const chunks = speechChunks(text, 100)
  assert.ok(chunks.length > 1)
  assert.ok(chunks.every((c) => c.length <= 100))
  assert.equal(chunks.join(' ').replace(/\s+/g, ' '), speakableText(text))
  assert.deepEqual(speechChunks('   '), [])
})

test('speechChunks splits huge sentences without punctuation', () => {
  const chunks = speechChunks('a'.repeat(500), 200)
  assert.ok(chunks.every((c) => c.length <= 200))
  assert.equal(chunks.join('').length, 500)
})

test('pickVoice prefers en-US, then en-GB, then any English, then nothing', () => {
  const pt = { lang: 'pt-PT', name: 'pt' }
  const au = { lang: 'en_AU', name: 'au' }
  const gb = { lang: 'en-GB', name: 'gb' }
  const us = { lang: 'en-US', name: 'us' }
  assert.equal(pickVoice([pt, au, gb, us]).name, 'us')
  assert.equal(pickVoice([pt, au, gb]).name, 'gb')
  assert.equal(pickVoice([pt, au]).name, 'au')
  assert.equal(pickVoice([pt]), null)
  assert.equal(pickVoice(undefined), null)
})

test('breathingPhaseAt cycles breathe in 4, hold 4, breathe out 6', () => {
  assert.equal(breathingPhaseAt(0).id, 'in')
  assert.equal(breathingPhaseAt(3).id, 'in')
  assert.equal(breathingPhaseAt(4).id, 'hold')
  assert.equal(breathingPhaseAt(8).id, 'out')
  assert.equal(breathingPhaseAt(13).id, 'out')
  assert.equal(breathingPhaseAt(14).id, 'in')
  assert.equal(breathingPhaseAt(0).remaining, 4)
})

test('SIMPLIFY_PROMPT is an English instruction', () => {
  assert.match(SIMPLIFY_PROMPT, /^Explain that again more simply/)
})
