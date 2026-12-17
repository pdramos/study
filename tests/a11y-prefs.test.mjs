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
  speechChunks,
} from '../lib/a11y-prefs.mjs'

test('sanitizeA11y descarta valores desconhecidos e completa o que falta', () => {
  assert.deepEqual(sanitizeA11y(null), DEFAULT_A11Y)
  assert.deepEqual(sanitizeA11y({ size: 'gigante', contrast: 'high' }), { ...DEFAULT_A11Y, contrast: 'high' })
  assert.deepEqual(sanitizeA11y('lixo'), DEFAULT_A11Y)
})

test('parseStoredA11y sobrevive a JSON inválido', () => {
  assert.deepEqual(parseStoredA11y('{não é json'), DEFAULT_A11Y)
  assert.deepEqual(parseStoredA11y(''), DEFAULT_A11Y)
  assert.equal(parseStoredA11y('{"font":"readable"}').font, 'readable')
})

test('a11yAttributes devolve um data-* por preferência', () => {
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

test('speakableText tira Markdown, código e ligações', () => {
  const md = '## Título\n- **Passo** um com `x^2`\n```js\ncodigo()\n```\nVê [aqui](http://a.b).'
  const out = speakableText(md)
  assert.equal(out.includes('#'), false)
  assert.equal(out.includes('*'), false)
  assert.equal(out.includes('codigo'), false)
  assert.equal(out.includes('http'), false)
  assert.match(out, /Passo um com x\^2/)
  assert.match(out, /Vê aqui\./)
})

test('speechChunks respeita o tamanho máximo e não perde texto', () => {
  const text = Array.from({ length: 40 }, (_, i) => `Frase número ${i}.`).join(' ')
  const chunks = speechChunks(text, 100)
  assert.ok(chunks.length > 1)
  assert.ok(chunks.every((c) => c.length <= 100))
  assert.equal(chunks.join(' ').replace(/\s+/g, ' '), speakableText(text))
  assert.deepEqual(speechChunks('   '), [])
})

test('speechChunks parte frases enormes sem pontuação', () => {
  const chunks = speechChunks('a'.repeat(500), 200)
  assert.ok(chunks.every((c) => c.length <= 200))
  assert.equal(chunks.join('').length, 500)
})

test('pickVoice prefere pt-PT, depois pt, depois nada', () => {
  const br = { lang: 'pt-BR', name: 'br' }
  const pt = { lang: 'pt_PT', name: 'pt' }
  const en = { lang: 'en-US', name: 'en' }
  assert.equal(pickVoice([en, br, pt]).name, 'pt')
  assert.equal(pickVoice([en, br]).name, 'br')
  assert.equal(pickVoice([en]), null)
  assert.equal(pickVoice(undefined), null)
})

test('breathingPhaseAt percorre inspirar 4, segurar 4, expirar 6 em ciclo', () => {
  assert.equal(breathingPhaseAt(0).id, 'in')
  assert.equal(breathingPhaseAt(3).id, 'in')
  assert.equal(breathingPhaseAt(4).id, 'hold')
  assert.equal(breathingPhaseAt(8).id, 'out')
  assert.equal(breathingPhaseAt(13).id, 'out')
  assert.equal(breathingPhaseAt(14).id, 'in')
  assert.equal(breathingPhaseAt(0).remaining, 4)
})
