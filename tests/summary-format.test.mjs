import test from 'node:test'
import assert from 'node:assert/strict'
import { summaryBlocks, summaryPreview } from '../lib/summary-format.mjs'

const sample = `Ideia central:
A fotossíntese transforma energia luminosa em energia química.

Conceitos-chave:
- Clorofila: pigmento que absorve a luz.
- Estomas: aberturas por onde entra o CO2.

Perguntas de revisão:
1. Onde ocorre a fotossíntese?
2. Que gás é libertado?`

test('títulos, listas e parágrafos', () => {
  const blocks = summaryBlocks(sample)
  assert.deepEqual(
    blocks.map((block) => block.type),
    ['heading', 'paragraph', 'heading', 'list', 'heading', 'list'],
  )
  assert.equal(blocks[0].text, 'Ideia central')
  assert.equal(blocks[3].ordered, false)
  assert.deepEqual(blocks[3].items[0], { lead: 'Clorofila', text: 'pigmento que absorve a luz.' })
  assert.equal(blocks[5].ordered, true)
  assert.equal(blocks[5].items[1].text, 'Que gás é libertado?')
})

test('rótulo na mesma linha de um parágrafo', () => {
  const [block] = summaryBlocks('Ideia central: a célula é a unidade da vida.')
  assert.equal(block.type, 'paragraph')
  assert.equal(block.lead, 'Ideia central')
  assert.equal(block.text, 'a célula é a unidade da vida.')
})

test('uma frase com dois pontos a meio não vira rótulo', () => {
  const [block] = summaryBlocks('O autor diz que é simples. Resultado: nada mudou.')
  assert.equal(block.lead, undefined)
})

test('texto vazio não dá blocos', () => {
  assert.deepEqual(summaryBlocks(''), [])
  assert.deepEqual(summaryBlocks(null), [])
})

test('pré-visualização salta o título e corta com reticências', () => {
  assert.equal(summaryPreview(sample), 'A fotossíntese transforma energia luminosa em energia química.')
  assert.equal(summaryPreview(sample, 20), 'A fotossíntese tran…')
})

test('a numeração do texto mantém-se, mesmo com linhas em branco', () => {
  const blocks = summaryBlocks('Perguntas:\n\n1. Onde ocorre?\n\n2. Que gás?\n\n3. Porquê?')
  const numbers = blocks.filter((block) => block.type === 'list').flatMap((block) => block.items.map((item) => item.number))
  assert.deepEqual(numbers, [1, 2, 3])
})

test('secções numeradas viram títulos e as perguntas ficam 1, 2, 3', () => {
  const text = '1. Ideia central:\nA célula.\n2. Conceitos-chave:\n- Núcleo: controla.\n3. Perguntas de revisão:\n1. Onde?\n2. Porquê?\n3. Como?'
  const blocks = summaryBlocks(text)
  assert.deepEqual(
    blocks.filter((block) => block.type === 'heading').map((block) => block.text),
    ['Ideia central', 'Conceitos-chave', 'Perguntas de revisão'],
  )
  const last = blocks.at(-1)
  assert.equal(last.type, 'list')
  assert.deepEqual(last.items.map((item) => item.number), [1, 2, 3])
})

test('um sub-item com "-" não reinicia a numeração', () => {
  const blocks = summaryBlocks('1. Fase luminosa\n   - nos tilacoides\n2. Fase escura')
  assert.equal(blocks.at(-1).items[0].number, 2)
})
