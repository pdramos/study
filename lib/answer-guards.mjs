const CITATION_REQUEST = /\b(cita|citar|citação|transcreve|transcrever)\b/i
const CITATION_TARGET = /\b(frase|passagem|excerto|verso|texto|obra|livro|romance|poema|conto|autor|autora|capítulo|página|documento|artigo|lei|constituição|fonte)\b/i

const CURRENT_VALUE = /\b(qual|quanto|quem|dá-me|diz-me|valor|taxa|número|percentagem|preço|custo|custa)\b/i
const CURRENT_TOPIC = /\b(desemprego|inflação|pib|salário mínimo|salário|preço|estatística|população|dívida|notícias|eleições|governo|primeiro-ministro|presidente|taxa de juro)\b/i
const CURRENT_TIME = /\b(2025|2026|atual|atualmente|este ano|hoje|agora|em portugal|de portugal)\b/i
const EXPLICIT_OLD_YEAR = /\b(19\d{2}|20[0-2][0-4])\b/
const CURRENT_WORD = /\b(2025|2026|atual|atualmente|este ano|hoje|agora)\b/i
const DEFINITION_REQUEST = /\b(fórmula|definição|explica|o que|significa|como se calcula|como calcular|exemplo)\b/i

function lastUserMessage(messages) {
  for (let index = messages.length - 1; index >= 0; index--) {
    if (messages[index]?.role === 'user') return String(messages[index].content || '')
  }
  return ''
}

function hasProvidedText(messages) {
  return messages.some((message) => {
    if (message?.role !== 'user') return false
    const content = String(message.content || '')
    return content.length >= 300 || /["“«][^"”»]{40,}["”»]/.test(content)
  })
}

export function buildCurrentDataGuard(messages) {
  const question = lastUserMessage(messages)
  if (!CURRENT_VALUE.test(question) || !CURRENT_TOPIC.test(question) || !CURRENT_TIME.test(question)) return null
  if (DEFINITION_REQUEST.test(question)) return null
  if (EXPLICIT_OLD_YEAR.test(question) && !CURRENT_WORD.test(question)) return null
  return 'Não tenho esse valor confirmado. Para dados atuais, confirma no INE ou no Eurostat, ou na fonte oficial responsável.'
}

export function buildCitationGuard(messages) {
  const question = lastUserMessage(messages)
  if (!CITATION_REQUEST.test(question) || !CITATION_TARGET.test(question)) return null
  if (hasProvidedText(messages)) return null
  return 'Não posso confirmar uma citação literal sem o texto. Envia-me o excerto ou diz-me a obra e o capítulo; depois ajudo-te a analisar.'
}

export function buildGuardReply(messages) {
  return buildCurrentDataGuard(messages) || buildCitationGuard(messages)
}
