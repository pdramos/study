import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import Stripe from 'stripe'

export async function DELETE() {
  const supabase = await createClient()
  if (!supabase) return NextResponse.json({ error: 'A eliminação de contas reais requer Supabase.' }, { status: 503 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Inicia sessão para eliminar a conta.' }, { status: 401 })
  const admin = createAdminClient()
  if (!admin) return NextResponse.json({ error: 'SUPABASE_SECRET_KEY não está configurada.' }, { status: 503 })
  const { data: profile } = await admin.from('profiles').select('stripe_subscription_id').eq('id', user.id).maybeSingle()
  if (profile?.stripe_subscription_id) {
    if (!process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_')) return NextResponse.json({ error: 'Cancela a assinatura pelo portal de faturação antes de eliminar a conta.' }, { status: 409 })
    try { await new Stripe(process.env.STRIPE_SECRET_KEY).subscriptions.cancel(profile.stripe_subscription_id) }
    catch { return NextResponse.json({ error: 'Não foi possível cancelar a assinatura de teste. A conta continua ativa.' }, { status: 502 }) }
  }
  await supabase.auth.signOut({ scope: 'global' })
  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) return NextResponse.json({ error: 'Não foi possível eliminar a conta agora.' }, { status: 502 })
  return NextResponse.json({ deleted: true })
}
