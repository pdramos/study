import test from 'node:test'
import assert from 'node:assert/strict'
import { summaryBlocks, summaryPreview } from '../lib/summary-format.mjs'

const sample = `Central idea:
Photosynthesis turns light energy into chemical energy.

Key concepts:
- Chlorophyll: pigment that absorbs light.
- Stomata: openings where CO2 enters.

Review questions:
1. Where does photosynthesis happen?
2. Which gas is released?`

test('headings, lists and paragraphs', () => {
  const blocks = summaryBlocks(sample)
  assert.deepEqual(
    blocks.map((block) => block.type),
    ['heading', 'paragraph', 'heading', 'list', 'heading', 'list'],
  )
  assert.equal(blocks[0].text, 'Central idea')
  assert.equal(blocks[3].ordered, false)
  assert.deepEqual(blocks[3].items[0], { lead: 'Chlorophyll', text: 'pigment that absorbs light.' })
  assert.equal(blocks[5].ordered, true)
  assert.equal(blocks[5].items[1].text, 'Which gas is released?')
})

test('label on the same line as a paragraph', () => {
  const [block] = summaryBlocks('Central idea: the cell is the unit of life.')
  assert.equal(block.type, 'paragraph')
  assert.equal(block.lead, 'Central idea')
  assert.equal(block.text, 'the cell is the unit of life.')
})

test('a sentence with a colon in the middle does not become a label', () => {
  const [block] = summaryBlocks('The author says it is simple. Result: nothing changed.')
  assert.equal(block.lead, undefined)
})

test('empty text gives no blocks', () => {
  assert.deepEqual(summaryBlocks(''), [])
  assert.deepEqual(summaryBlocks(null), [])
})

test('preview skips the heading and truncates with an ellipsis', () => {
  assert.equal(summaryPreview(sample), 'Photosynthesis turns light energy into chemical energy.')
  assert.equal(summaryPreview(sample, 20), 'Photosynthesis turn…')
})

test('numbering is kept even with blank lines', () => {
  const blocks = summaryBlocks('Questions:\n\n1. Where does it happen?\n\n2. Which gas?\n\n3. Why?')
  const numbers = blocks.filter((block) => block.type === 'list').flatMap((block) => block.items.map((item) => item.number))
  assert.deepEqual(numbers, [1, 2, 3])
})

test('numbered sections become headings and questions stay 1, 2, 3', () => {
  const text = '1. Central idea:\nThe cell.\n2. Key concepts:\n- Nucleus: controls.\n3. Review questions:\n1. Where?\n2. Why?\n3. How?'
  const blocks = summaryBlocks(text)
  assert.deepEqual(
    blocks.filter((block) => block.type === 'heading').map((block) => block.text),
    ['Central idea', 'Key concepts', 'Review questions'],
  )
  const last = blocks.at(-1)
  assert.equal(last.type, 'list')
  assert.deepEqual(last.items.map((item) => item.number), [1, 2, 3])
})

test('a "-" sub-item does not restart numbering', () => {
  const blocks = summaryBlocks('1. Light phase\n   - in the thylakoids\n2. Dark phase')
  assert.equal(blocks.at(-1).items[0].number, 2)
})
