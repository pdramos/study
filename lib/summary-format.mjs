// O resumo chega em texto simples (o prompt pede listas com "-" e sem
// Markdown). Aqui parte-se em blocos para o mostrar com títulos, listas e
// parágrafos; copiar e descarregar continuam a usar o texto original.

const ITEM = /^(?:[-•*–]|(\d{1,2})[.)])\s+(.+)$/
// "Ideia central: A fotossíntese…" → rótulo curto e o resto.
const LEAD = /^([^:.!?]{2,40}):\s+(.+)$/

function withLead(text) {
  const match = text.match(LEAD)
  return match ? { lead: match[1], text: match[2] } : { text }
}

/**
 * Blocos do resumo:
 * - { type: 'heading', text }   — linha curta que acaba em ":"
 * - { type: 'list', ordered, items: [{ text, lead?, number? }] } — number é o
 *   do próprio texto, para a numeração no ecrã bater com a do texto copiado
 * - { type: 'paragraph', text, lead? }
 */
export function summaryBlocks(value) {
  const blocks = []
  let list = null
  for (const raw of String(value || '').replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim()
    if (!line) {
      list = null
      continue
    }
    const item = line.match(ITEM)
    if (item) {
      const number = item[1] ? Number(item[1]) : undefined
      const text = item[2]
      // "2. Conceitos-chave:" é o título de uma secção numerada, não um item.
      if (number !== undefined && text.length <= 60 && text.endsWith(':')) {
        list = null
        blocks.push({ type: 'heading', text: text.slice(0, -1).trim() })
        continue
      }
      const ordered = number !== undefined
      if (!list || list.ordered !== ordered) {
        list = { type: 'list', ordered, items: [] }
        blocks.push(list)
      }
      list.items.push(ordered ? { ...withLead(text), number } : withLead(text))
      continue
    }
    list = null
    if (line.length <= 60 && line.endsWith(':')) {
      blocks.push({ type: 'heading', text: line.slice(0, -1).trim() })
      continue
    }
    blocks.push({ type: 'paragraph', ...withLead(line) })
  }
  return blocks
}

/** Primeira frase útil do resumo, para a lista de guardados. */
export function summaryPreview(value, max = 90) {
  const first = summaryBlocks(value).find((block) => block.type !== 'heading')
  const text = first ? (first.type === 'list' ? first.items[0]?.text || '' : first.text) : ''
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
}
