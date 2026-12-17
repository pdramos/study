import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { STATE_MAX_CHARS } from '@/lib/state-sync.mjs'
import { mergeFocusSessions } from '@/lib/focus.mjs'

const bodySchema = z.object({
  state: z.record(z.string(), z.unknown()).refine(v => JSON.stringify(v).length < STATE_MAX_CHARS),
  // Versão (updated_at) em que o cliente se baseou; null quando ainda não há linha.
  baseUpdatedAt: z.string().nullable().optional(),
})

async function getUserClient() {
  const supabase = await createClient()
  if (!supabase) return { error: 'Sincronização indisponível neste momento.' }
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Sessão inválida.' }
  return { supabase, user }
}

export async function GET() {
  const auth = await getUserClient()
  if ('error' in auth) return NextResponse.json({ error: auth.error }, { status: 401 })
  const { data, error } = await auth.supabase.from('user_state').select('data,updated_at').eq('user_id', auth.user.id).maybeSingle()
  if (error) return NextResponse.json({ error: 'Não foi possível carregar os teus dados.' }, { status: 503 })
  return NextResponse.json(
    { state: data?.data ?? null, updatedAt: data?.updated_at ?? null },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function PUT(request: Request) {
  const auth = await getUserClient()
  if ('error' in auth) return NextResponse.json({ error: auth.error }, { status: 401 })
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos ou demasiado grandes.' }, { status: 400 })
  const { state, baseUpdatedAt } = parsed.data
  const { supabase, user } = auth
  const updatedAt = new Date().toISOString()

  // Só grava se ninguém guardou entretanto (controlo otimista de concorrência).
  // As sessões de foco só se acrescentam: o servidor junta sempre as que já
  // tem às que chegam, para nenhum cliente (nem uma versão antiga aberta num
  // separador) conseguir apagar minutos de estudo.
  if (baseUpdatedAt) {
    const { data: current } = await supabase
      .from('user_state')
      .select('focusSessions:data->focusSessions')
      .eq('user_id', user.id)
      .maybeSingle()
    const existing = (current as { focusSessions?: unknown } | null)?.focusSessions
    if (Array.isArray(existing) && existing.length) {
      const incoming = Array.isArray(state.focusSessions) ? state.focusSessions : []
      state.focusSessions = mergeFocusSessions(existing, incoming)
    }
  }

  // A fusão acima pode aumentar o estado: o limite tem de valer para o que
  // realmente se grava, não só para o que o cliente enviou.
  if (JSON.stringify(state).length >= STATE_MAX_CHARS) {
    return NextResponse.json({ error: 'Dados inválidos ou demasiado grandes.' }, { status: 413 })
  }

  let saved = false
  if (baseUpdatedAt) {
    const { data, error } = await supabase
      .from('user_state')
      .update({ data: state, updated_at: updatedAt })
      .eq('user_id', user.id)
      .eq('updated_at', baseUpdatedAt)
      .select('updated_at')
    if (error) return NextResponse.json({ error: 'Não foi possível guardar os teus dados.' }, { status: 503 })
    saved = (data?.length ?? 0) > 0
  } else {
    const { error } = await supabase.from('user_state').insert({ user_id: user.id, data: state, updated_at: updatedAt })
    // 23505: já existe uma linha (outro dispositivo criou-a primeiro) → conflito.
    if (error && error.code !== '23505') return NextResponse.json({ error: 'Não foi possível guardar os teus dados.' }, { status: 503 })
    saved = !error
  }

  if (!saved) {
    const { data: current, error } = await supabase.from('user_state').select('data,updated_at').eq('user_id', user.id).maybeSingle()
    if (error) return NextResponse.json({ error: 'Não foi possível guardar os teus dados.' }, { status: 503 })
    return NextResponse.json(
      { error: 'Os dados mudaram noutro dispositivo.', state: current?.data ?? null, updatedAt: current?.updated_at ?? null },
      { status: 409 },
    )
  }
  return NextResponse.json({ ok: true, updatedAt })
}
