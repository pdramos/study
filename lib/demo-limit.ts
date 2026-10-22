// Limite de cortesia para visitantes sem conta (modo demonstração).
//
// Não é uma barreira de segurança: cada instância do servidor tem a sua própria
// memória e pode ser reciclada a qualquer momento. Serve apenas para proteger o
// nível gratuito do fornecedor de IA quando não existe Supabase configurado.
// Assim que o Supabase estiver ativo, os limites passam a ser contados por conta
// na base de dados.

export const DEMO_LIMITS = { questionsPerDay: 10, summariesPerMonth: 6 }

type Bucket = { day: string; questions: number; month: string; summaries: number }

const buckets = new Map<string, Bucket>()

export function clientKey(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for') || ''
  const ip = forwarded.split(',')[0]?.trim() || request.headers.get('x-real-ip')?.trim() || 'visitante'
  return ip
}

function bucketFor(key: string, day: string, month: string): Bucket {
  const existing = buckets.get(key)
  if (!existing) return { day, questions: 0, month, summaries: 0 }
  if (existing.day !== day) { existing.day = day; existing.questions = 0 }
  if (existing.month !== month) { existing.month = month; existing.summaries = 0 }
  return existing
}

export function consumeDemoQuota(key: string, kind: 'questions' | 'summaries') {
  const now = new Date()
  const day = now.toISOString().slice(0, 10)
  const month = day.slice(0, 7)
  const bucket = bucketFor(key, day, month)
  const limit = kind === 'questions' ? DEMO_LIMITS.questionsPerDay : DEMO_LIMITS.summariesPerMonth
  if (bucket[kind] >= limit) return false
  bucket[kind] += 1
  if (buckets.size > 5000) buckets.clear()
  buckets.set(key, bucket)
  return true
}
