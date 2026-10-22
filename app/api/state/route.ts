import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const stateSchema = z.record(z.string(), z.unknown()).refine(v => JSON.stringify(v).length < 500_000)

async function getUserClient() {
  const supabase = await createClient()
  if (!supabase) return { error: 'Configuração Supabase em falta.' }
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Sessão inválida.' }
  return { supabase, user }
}

export async function GET() {
  const auth = await getUserClient()
  if ('error' in auth) return NextResponse.json({ error: auth.error }, { status: 401 })
  const { data, error } = await auth.supabase.from('user_state').select('data').eq('user_id', auth.user.id).maybeSingle()
  if (error) return NextResponse.json({ error: 'Não foi possível carregar os teus dados.' }, { status: 503 })
  return NextResponse.json({ state: data?.data ?? null })
}

export async function PUT(request: Request) {
  const auth = await getUserClient()
  if ('error' in auth) return NextResponse.json({ error: auth.error }, { status: 401 })
  const parsed = stateSchema.safeParse((await request.json().catch(() => null))?.state)
  if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 })
  const { error } = await auth.supabase.from('user_state').upsert({ user_id: auth.user.id, data: parsed.data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  if (error) return NextResponse.json({ error: 'Não foi possível guardar os teus dados.' }, { status: 503 })
  return NextResponse.json({ ok: true })
}
