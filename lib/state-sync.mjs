import { mergeFocusSessions } from "./focus.mjs"

// Fusão do estado da conta quando dois dispositivos guardam ao mesmo tempo.
// O servidor recusa um PUT feito sobre uma versão antiga (409) e devolve a
// versão atual; o cliente funde as duas com mergeStates e volta a guardar.

/** Limite de tamanho do estado guardado (caracteres de JSON). */
export const STATE_MAX_CHARS = 1_500_000
/** A partir daqui o cliente começa a podar conversas antigas. */
export const STATE_SOFT_LIMIT = 1_200_000
const MAX_CONVERSATIONS = 120
const MAX_DELETED_IDS = 2000

function byId(items) {
  const map = new Map()
  for (const item of Array.isArray(items) ? items : []) {
    if (item && typeof item.id === 'string') map.set(item.id, item)
  }
  return map
}

function unionById(serverItems, localItems, deleted, pick) {
  const server = byId(serverItems)
  const local = byId(localItems)
  const out = []
  const seen = new Set()
  // Mantém a ordem local (o que a pessoa está a ver) e acrescenta o que só
  // existe no servidor.
  for (const [id, item] of local) {
    if (deleted.has(id)) continue
    out.push(server.has(id) ? pick(server.get(id), item) : item)
    seen.add(id)
  }
  for (const [id, item] of server) {
    if (seen.has(id) || deleted.has(id)) continue
    out.push(item)
  }
  return out
}

function newerConversation(server, local) {
  return String(server.updatedAt || '') > String(local.updatedAt || '') ? server : local
}

// Tarefas: ganha a alteração mais recente; sem data em nenhuma, fica a local
// (comportamento antigo, para tarefas gravadas antes de existir updatedAt).
function newerTask(server, local) {
  return String(server.updatedAt || '') > String(local.updatedAt || '') ? server : local
}

function isDefault(value, fallback) {
  return JSON.stringify(value ?? null) === JSON.stringify(fallback ?? null)
}

/**
 * Funde o estado do servidor com o local. Listas com id são unidas (com
 * eliminações respeitadas); contadores ficam com o maior valor; campos simples
 * ficam com o valor local, exceto se o local ainda for o valor por defeito.
 */
export function mergeStates(server, local, empty = {}) {
  const s = server && typeof server === 'object' ? server : {}
  const l = local && typeof local === 'object' ? local : {}
  const deleted = new Set([...(s.deletedIds || []), ...(l.deletedIds || [])])

  const merged = { ...empty, ...s }
  for (const key of Object.keys(l)) {
    if (!isDefault(l[key], empty[key]) || !(key in s)) merged[key] = l[key]
  }

  merged.tasks = unionById(s.tasks, l.tasks, deleted, newerTask)
  merged.conversations = unionById(s.conversations, l.conversations, deleted, newerConversation)
  merged.summaries = [...new Set([...(l.summaries || []), ...(s.summaries || [])])].slice(0, 30)

  const log = { ...(s.studyLog || {}) }
  for (const [day, minutes] of Object.entries(l.studyLog || {})) {
    log[day] = Math.max(Number(log[day]) || 0, Number(minutes) || 0)
  }
  merged.studyLog = log
  merged.pomodoroSessions = Math.max(Number(s.pomodoroSessions) || 0, Number(l.pomodoroSessions) || 0)
  // As sessões de foco são registos: juntam-se sempre, nunca se perdem.
  if (s.focusSessions || l.focusSessions) merged.focusSessions = mergeFocusSessions(s.focusSessions, l.focusSessions)
  merged.deletedIds = [...deleted].slice(-MAX_DELETED_IDS)
  return merged
}

/** Regista ids eliminados para que outro dispositivo não os faça reaparecer. */
export function withDeleted(state, id) {
  const ids = [...(state.deletedIds || []).filter((value) => value !== id), id]
  return ids.slice(-MAX_DELETED_IDS)
}

/**
 * Garante que o estado cabe no limite do servidor, removendo as conversas
 * mais antigas. Devolve quantas foram removidas.
 */
export function trimState(state, softLimit = STATE_SOFT_LIMIT) {
  let conversations = [...(state.conversations || [])].sort((a, b) =>
    String(b?.updatedAt || '').localeCompare(String(a?.updatedAt || '')),
  )
  let removed = 0
  if (conversations.length > MAX_CONVERSATIONS) {
    removed += conversations.length - MAX_CONVERSATIONS
    conversations = conversations.slice(0, MAX_CONVERSATIONS)
  }
  let next = { ...state, conversations }
  while (JSON.stringify(next).length > softLimit && conversations.length > 1) {
    conversations = conversations.slice(0, -1)
    removed += 1
    next = { ...state, conversations }
  }
  return { state: removed ? next : state, removed }
}

function shiftKey(key, offset) {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d + offset))
  return date.toISOString().slice(0, 10)
}

/** Dias seguidos com estudo registado, a contar de hoje (ou de ontem). */
export function studyStreak(studyLog, today) {
  const log = studyLog || {}
  let day = (Number(log[today]) || 0) > 0 ? today : shiftKey(today, -1)
  let streak = 0
  while ((Number(log[day]) || 0) > 0) {
    streak += 1
    day = shiftKey(day, -1)
  }
  return streak
}
