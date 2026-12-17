const CITATION_REQUEST = /\b(quote|quotes|quoting|cite|cites|citing|transcribe|transcribes|transcribing)\b/i
const CITATION_TARGET = /\b(sentence|phrase|passage|excerpt|verse|line|text|work|book|novel|poem|short story|author|chapter|page|document|article|law|constitution|source)\b/i

const CURRENT_VALUE = /\b(what|how much|how many|who|give me|tell me|value|rate|number|percentage|price|cost|costs)\b/i
const CURRENT_TOPIC = /\b(unemployment|inflation|gdp|minimum wage|salary|salaries|price|statistic|statistics|population|debt|news|elections?|government|prime minister|president|interest rate)\b/i
const CURRENT_TIME = /\b(2025|2026|current|currently|now|this year|today|in portugal|of portugal)\b/i
const EXPLICIT_OLD_YEAR = /\b(19\d{2}|20[0-2][0-4])\b/
const CURRENT_WORD = /\b(2025|2026|current|currently|this year|today|now)\b/i
const DEFINITION_REQUEST = /\b(formula|definition|define|explain|what is a|what is an|what are|what does|means|meaning|how to calculate|how do you calculate|example)\b/i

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
  return "I don't have that value confirmed. For up-to-date data, please check INE, Eurostat, or the responsible official source."
}

export function buildCitationGuard(messages) {
  const question = lastUserMessage(messages)
  if (!CITATION_REQUEST.test(question) || !CITATION_TARGET.test(question)) return null
  if (hasProvidedText(messages)) return null
  return "I can't confirm a literal quotation without the text. Send me the excerpt, or tell me the work and chapter, and then I'll help you analyse it."
}

export function buildGuardReply(messages) {
  return buildCurrentDataGuard(messages) || buildCitationGuard(messages)
}
