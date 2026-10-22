import Stripe from 'stripe'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST() {
  const supabase = await createClient()
  if (!supabase) return NextResponse.json({ error: 'Configura o Supabase antes de gerir assinaturas.' }, { status: 503 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Inicia sessão para continuar.' }, { status: 401 })
  if (!process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_')) return NextResponse.json({ error: 'Apenas Stripe em modo de testes está permitido.' }, { status: 503 })
  const { data: profile } = await supabase.from('profiles').select('stripe_customer_id').eq('id', user.id).maybeSingle()
  if (!profile?.stripe_customer_id) return NextResponse.json({ error: 'Ainda não existe uma assinatura para gerir.' }, { status: 404 })
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
    const portal = await stripe.billingPortal.sessions.create({ customer: profile.stripe_customer_id, return_url: `${process.env.NEXT_PUBLIC_APP_URL}/` })
    return NextResponse.json({ url: portal.url })
  } catch (error) {
    console.error('StudyAI portal error', error)
    return NextResponse.json({ error: 'Não foi possível abrir a gestão de assinatura.' }, { status: 502 })
  }
}
