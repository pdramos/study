import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeStudyAnswer } from '../lib/answer-format.mjs'

test('remove delimitadores LaTeX e converte frações para texto legível', () => {
  const input = String.raw`**Equação inicial**
\(2x + 3 = 7\)

Subtrai-se 3: \(2x + 3 - 3 = 7 - 3\) \to \(2x = 4\)

Divide-se por 2: \(\dfrac{2x}{2} = \dfrac{4}{2}\) \to \(x = 2\)`

  const output = normalizeStudyAnswer(input)

  assert.doesNotMatch(output, /\\[()[\]]|\\d?frac|\$\$/)
  assert.match(output, /2x \+ 3 = 7/)
  assert.match(output, /\(2x\)\/\(2\) = \(4\)\/\(2\)/)
  assert.match(output, /→ x = 2/)
  assert.match(output, /Equação inicial/)
  assert.doesNotMatch(output, /\*\*/)
})

test('converte símbolos e comandos simples sem estragar texto normal', () => {
  const input = String.raw`Raiz: \sqrt{9} = 3. Produto: 2 \times 3 = 6. Comparação: x \leq 4 e y \geq 1.`

  const output = normalizeStudyAnswer(input)

  assert.match(output, /√\(9\) = 3/)
  assert.match(output, /2 × 3 = 6/)
  assert.match(output, /x ≤ 4 e y ≥ 1/)
  assert.equal(normalizeStudyAnswer('Olá, isto é texto normal.'), 'Olá, isto é texto normal.')
  assert.equal(normalizeStudyAnswer(null), '')
})

test('remove Markdown em bruto para a bolha de chat em texto simples', () => {
  const input = [
    '### Título',
    '**Importante:** usa isto.',
    '- item um',
    '- item dois',
    '',
    '```texto',
    'exemplo',
    '```',
    '',
    '[ligação](https://example.com)',
    '',
    '---',
  ].join('\n')

  const output = normalizeStudyAnswer(input)

  assert.doesNotMatch(output, /\*\*|^#{1,6}\s|```|\(https?:\/\//m)
  assert.match(output, /Título/)
  assert.match(output, /Importante: usa isto\./)
  assert.match(output, /- item um/)
  assert.match(output, /exemplo/)
  assert.match(output, /ligação/)
})

test('corrige hífenes não quebráveis e grafias portuguesas comuns', () => {
  const input = 'As auto‑estradas, o co‑financiamento e as infra‑estruturas; o projeto público‑privado.'
  assert.equal(
    normalizeStudyAnswer(input),
    'As autoestradas, o cofinanciamento e as infraestruturas; o projeto público-privado.',
  )
})
