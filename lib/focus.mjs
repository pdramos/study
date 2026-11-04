// Sessões de foco. Cada sessão é um registo com id, por isso dois
// dispositivos que estudam no mesmo dia juntam as sessões (união por id) em
// vez de um apagar o total do outro. O studyLog antigo (minutos por dia)
// mantém-se como base e soma-se às sessões.

let sequence = 0
function createId() {
  const api = globalThis.crypto
  if (api && typeof api.randomUUID === 'function') {
    try {
      return api.randomUUID()
    } catch {}
  }
  sequence += 1
  return `f-${Date.now().toString(36)}-${sequence}-${Math.random().toString(36).slice(2, 8)}`
}

/** Novo registo de sessão. `day` é o dia (YYYY-MM-DD) em que a sessão acabou. */
export function newFocusSession({ minutes, day, endedAt, taskId }) {
  return {
    id: createId(),
    day,
    minutes: Math.max(0, Math.round(minutes)),
    endedAt: new Date(endedAt).toISOString(),
    ...(taskId ? { taskId } : {}),
  }
}

/** Minutos de estudo por dia: o registo antigo mais as sessões novas. */
export function studyMinutesByDay(state) {
  const totals = { ...(state?.studyLog || {}) }
  for (const session of state?.focusSessions || []) {
    if (!session?.day) continue
    totals[session.day] = (Number(totals[session.day]) || 0) + (Number(session.minutes) || 0)
  }
  return totals
}

/** Junta as sessões de dois estados sem repetir nem perder nenhuma. */
export function mergeFocusSessions(serverSessions, localSessions) {
  const byId = new Map()
  for (const session of [...(serverSessions || []), ...(localSessions || [])]) {
    if (session && typeof session.id === 'string') byId.set(session.id, session)
  }
  // Sem limite: cortar sessões apagaria minutos de estudo.
  return [...byId.values()].sort((a, b) => String(a.endedAt || '').localeCompare(String(b.endedAt || '')))
}
