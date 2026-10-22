import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getAiConfig } from '@/lib/ai'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getPlanLimits } from '@/lib/plans.mjs'
import { clientKey, consumeDemoQuota } from '@/lib/demo-limit'

const schema = z.object({
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(5000) })).min(1).max(30),
  year: z.string().max(30).optional(),
  subject: z.string().max(50).optional(),
}).superRefine((value, context) => {
  if (value.messages.reduce((total, message) => total + message.content.length, 0) > 18000) {
    context.addIssue({ code: 'custom', message: 'A conversa excede o limite de texto permitido.' })
  }
})

async function authorizeAndCount(request: Request) {
  const supabase = await createClient()
  if (supabase) {
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error || !user) return { error: 'Inicia sessão para usar o assistente.', status: 401 as const }
    const { data: profile } = await supabase.from('profiles').select('plan,subscription_status').eq('id', user.id).maybeSingle()
    const plan = profile?.plan === 'premium' && ['active', 'trialing'].includes(profile.subscription_status ?? '') ? 'premium' : 'free'
    const admin = createAdminClient()
    if (!admin) return { error: 'Configura a chave privada Supabase para proteger os limites de utilização.', status: 503 as const }
    const { data: allowed, error: quotaError } = await admin.rpc('consume_ai_quota', { p_user_id: user.id, p_limit: getPlanLimits(plan).questionsPerDay })
    if (quotaError) return { error: 'Não foi possível confirmar o limite diário. Tenta novamente.', status: 503 as const }
    if (!allowed) return { error: 'Atingiste o limite de perguntas de hoje. Volta amanhã para continuares.' , status: 429 as const }
    return { plan, userId: user.id }
  }
  // Sem Supabase configurado o assistente funciona em modo demonstração, com um
  // limite diário por visitante para proteger o nível gratuito do fornecedor.
  const key = clientKey(request)
  if (!consumeDemoQuota(key, 'questions')) return { error: 'Atingiste o limite de perguntas da demonstração de hoje. Cria uma conta para continuares amanhã.', status: 429 as const }
  return { plan: 'free', userId: `demo:${key}`, demo: true }
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Pedido inválido. Revê a mensagem e tenta novamente.' }, { status: 400 })
  const ai = getAiConfig()
  if (!ai) return NextResponse.json({ error: 'A IA real ainda não está configurada neste servidor. Nenhuma resposta de demonstração será apresentada como resposta de IA.' }, { status: 503 })
  const auth = await authorizeAndCount(request)
  if ('error' in auth) return NextResponse.json({ error: auth.error }, { status: auth.status })
  const { messages, year, subject } = parsed.data
  try {
    const completion = await ai.client.chat.completions.create({
      model: ai.model,
      messages: [
        { role: 'system', content: `És a StudyAI, uma explicadora paciente para estudantes em Portugal. Responde sempre em português europeu. Aluno: ${year || 'secundário'}; disciplina: ${subject || 'geral'}. Ensina raciocínio passo a passo, faz perguntas orientadoras e evita dar apenas a resposta final. Não afirmes que exercícios gerados são exames oficiais. Não peças dados pessoais sensíveis.` },
        ...messages,
      ],
      max_tokens: 900,
    })
    return NextResponse.json({ answer: completion.choices[0]?.message?.content || 'Não consegui preparar uma resposta. Tenta reformular a pergunta.', mode: 'live' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('StudyAI chat error', error)
    return NextResponse.json({ error: 'O assistente está temporariamente indisponível. Tenta novamente dentro de momentos.' }, { status: 502 })
  }
}
