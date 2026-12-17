let sequence = 0

function fallbackId(prefix) {
  sequence += 1
  return `${prefix}-${Date.now().toString(36)}-${sequence}-${Math.random().toString(36).slice(2, 8)}`
}

function createId() {
  const cryptoApi = globalThis.crypto
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    try {
      return cryptoApi.randomUUID()
    } catch {}
  }
  return fallbackId('c')
}

export function newConversation(subject = 'General') {
  const now = new Date().toISOString()
  return {
    id: createId(),
    title: '',
    subject: subject || 'General',
    messages: [],
    createdAt: now,
    updatedAt: now,
  }
}

export function conversationTitle(conversation) {
  const explicit = String(conversation?.title || '').trim()
  if (explicit) return explicit
  const firstUser = (conversation?.messages || []).find((message) => message?.role === 'user')
  const text = String(firstUser?.content || '').replace(/\s+/g, ' ').trim()
  if (!text) return 'New conversation'
  const max = 52
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

export function conversationPreview(conversation) {
  const messages = conversation?.messages || []
  const last = [...messages].reverse().find((message) => String(message?.content || '').trim())
  if (!last) return 'No messages yet'
  const text = String(last.content).replace(/\s+/g, ' ').trim()
  return text.length > 70 ? `${text.slice(0, 69).trimEnd()}…` : text
}

export function conversationCount(conversation) {
  return (conversation?.messages || []).filter((message) => message?.role === 'user').length
}

export function sortConversations(conversations) {
  return [...(conversations || [])].sort((a, b) =>
    String(b?.updatedAt || '').localeCompare(String(a?.updatedAt || '')),
  )
}

/**
 * Conversation to open for studying a subject: the most recent one with
 * questions ("Continue conversation"); with none, the most recent (empty, reused).
 */
// "Geral" is the value old accounts saved for "General".
const subjectKey = (value) => {
  const name = value || 'General'
  return name === 'Geral' ? 'General' : name
}

export function studyConversationFor(conversations, subject = 'General') {
  const ofSubject = sortConversations(
    (conversations || []).filter((conversation) => subjectKey(conversation?.subject) === subjectKey(subject)),
  )
  return ofSubject.find((conversation) => conversationCount(conversation) > 0) || ofSubject[0] || null
}

export function migrateChatsToConversations(state) {
  const existing = Array.isArray(state?.conversations) ? state.conversations : []
  if (existing.length) return state
  const chats = state?.chats && typeof state.chats === 'object' ? state.chats : {}
  const migrated = []
  for (const [subject, messages] of Object.entries(chats)) {
    if (!Array.isArray(messages) || messages.length === 0) continue
    migrated.push({
      id: createId(),
      title: '',
      subject: subject || 'General',
      messages,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
  }
  if (!migrated.length) return { ...state, conversations: [] }
  return { ...state, conversations: migrated, chats: {} }
}
