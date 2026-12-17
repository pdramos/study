import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeStudyAnswer } from '../lib/answer-format.mjs'

test('removes LaTeX delimiters and converts fractions to readable text', () => {
  const input = String.raw`**Initial equation**
\(2x + 3 = 7\)

Subtract 3: \(2x + 3 - 3 = 7 - 3\) \to \(2x = 4\)

Divide by 2: \(\dfrac{2x}{2} = \dfrac{4}{2}\) \to \(x = 2\)`

  const output = normalizeStudyAnswer(input)

  assert.doesNotMatch(output, /\\[()[\]]|\\d?frac|\$\$/)
  assert.match(output, /2x \+ 3 = 7/)
  assert.match(output, /\(2x\)\/\(2\) = \(4\)\/\(2\)/)
  assert.match(output, /→ x = 2/)
  assert.match(output, /Initial equation/)
  assert.doesNotMatch(output, /\*\*/)
})

test('converts simple symbols and commands without breaking normal text', () => {
  const input = String.raw`Root: \sqrt{9} = 3. Product: 2 \times 3 = 6. Comparison: x \leq 4 and y \geq 1.`

  const output = normalizeStudyAnswer(input)

  assert.match(output, /√\(9\) = 3/)
  assert.match(output, /2 × 3 = 6/)
  assert.match(output, /x ≤ 4 and y ≥ 1/)
  assert.equal(normalizeStudyAnswer('Hello, this is normal text.'), 'Hello, this is normal text.')
  assert.equal(normalizeStudyAnswer(null), '')
})

test('strips raw Markdown for the plain-text chat bubble', () => {
  const input = [
    '### Title',
    '**Important:** use this.',
    '- item one',
    '- item two',
    '',
    '```text',
    'example',
    '```',
    '',
    '[link](https://example.com)',
    '',
    '---',
  ].join('\n')

  const output = normalizeStudyAnswer(input)

  assert.doesNotMatch(output, /\*\*|^#{1,6}\s|```|\(https?:\/\//m)
  assert.match(output, /Title/)
  assert.match(output, /Important: use this\./)
  assert.match(output, /- item one/)
  assert.match(output, /example/)
  assert.match(output, /link/)
})

test('fixes non-breaking hyphens and common Portuguese spellings', () => {
  const input = 'The auto‑estradas, the co‑financiamento and the infra‑estruturas; the public‑private project.'
  assert.equal(
    normalizeStudyAnswer(input),
    'The autoestradas, the cofinanciamento and the infraestruturas; the public-private project.',
  )
})
