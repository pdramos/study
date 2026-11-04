import test from 'node:test'
import assert from 'node:assert/strict'
import {
  conversationCount,
  conversationPreview,
  conversationTitle,
  migrateChatsToConversations,
  newConversation,
  sortConversations,
  studyConversationFor,
} from '../lib/chat-sessions.mjs'

test('uma conversa nova começa vazia, com disciplina e timestamps', () => {
  const conversation = newConversation('Geografia')
  assert.ok(conversation.id)
  assert.equal(conversation.subject, 'Geografia')
  assert.deepEqual(conversation.messages, [])
  assert.ok(conversation.createdAt)
  assert.ok(conversation.updatedAt)
})

test('o título vem do primeiro pedido do aluno e é cortado', () => {
  const conversation = newConversation()
  conversation.messages = [
    { role: 'user', content: '   Explica   a   célula  ' },
    { role: 'assistant', content: 'A célula é...' },
  ]
  assert.equal(conversationTitle(conversation), 'Explica a célula')
})

test('sem mensagens o título por omissão é Nova conversa', () => {
  assert.equal(conversationTitle(newConversation()), 'Nova conversa')
})

test('um título escrito à mão tem prioridade', () => {
  const conversation = newConversation()
  conversation.title = 'Biologia - teste 2'
  conversation.messages = [{ role: 'user', content: 'Outra pergunta' }]
  assert.equal(conversationTitle(conversation), 'Biologia - teste 2')
})

test('títulos longos são truncados com reticências', () => {
  const conversation = newConversation()
  conversation.messages = [{ role: 'user', content: 'a'.repeat(120) }]
  const title = conversationTitle(conversation)
  assert.ok(title.length <= 52)
  assert.ok(title.endsWith('…'))
})

test('a pré-visualização usa a última mensagem', () => {
  const conversation = newConversation()
  conversation.messages = [
    { role: 'user', content: 'Pergunta' },
    { role: 'assistant', content: 'Resposta final' },
  ]
  assert.equal(conversationPreview(conversation), 'Resposta final')
  assert.equal(conversationCount(conversation), 1)
})

test('ordena conversas pela mais recente', () => {
  const older = { ...newConversation(), id: 'a', updatedAt: '2026-10-01T10:00:00.000Z' }
  const newer = { ...newConversation(), id: 'b', updatedAt: '2026-10-02T10:00:00.000Z' }
  assert.deepEqual(
    sortConversations([older, newer]).map((item) => item.id),
    ['b', 'a'],
  )
})

test('migra conversas antigas por disciplina sem perder mensagens', () => {
  const state = {
    chats: {
      Geografia: [{ role: 'user', content: 'Pergunta antiga' }],
      Matemática: [],
    },
  }
  const migrated = migrateChatsToConversations(state)
  assert.equal(migrated.conversations.length, 1)
  assert.equal(migrated.conversations[0].subject, 'Geografia')
  assert.equal(migrated.conversations[0].messages.length, 1)
  assert.deepEqual(migrated.chats, {})
})

test('não migra duas vezes quando já existem conversas', () => {
  const existing = { ...newConversation(), id: 'keep' }
  const state = {
    conversations: [existing],
    chats: { Geografia: [{ role: 'user', content: 'antiga' }] },
  }
  const migrated = migrateChatsToConversations(state)
  assert.deepEqual(migrated, state)
})

test('estudar uma disciplina abre a conversa mais recente com perguntas', () => {
  const ask = (text) => [{ role: 'user', text }, { role: 'ai', text: 'ok' }]
  const conversations = [
    { id: 'velha', subject: 'Matemática', messages: ask('a'), updatedAt: '2026-11-01T10:00:00.000Z' },
    { id: 'vazia', subject: 'Matemática', messages: [], updatedAt: '2026-11-03T10:00:00.000Z' },
    { id: 'outra', subject: 'Português', messages: ask('b'), updatedAt: '2026-11-04T10:00:00.000Z' },
  ]
  assert.equal(studyConversationFor(conversations, 'Matemática').id, 'velha')
})

test('sem perguntas, reaproveita a conversa vazia; sem conversas, nada', () => {
  const conversations = [{ id: 'vazia', subject: 'Biologia', messages: [], updatedAt: '2026-11-03T10:00:00.000Z' }]
  assert.equal(studyConversationFor(conversations, 'Biologia').id, 'vazia')
  assert.equal(studyConversationFor(conversations, 'Física'), null)
  assert.equal(studyConversationFor([{ id: 'g', messages: [] }], 'Geral').id, 'g')
})
