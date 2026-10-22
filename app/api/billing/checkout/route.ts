import Stripe from 'stripe'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  if (!supabase) return NextResponse.json({ error: 'Configura o Supabase antes de ativar assinaturas.' }, { status: 503 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Inicia sessão para continuar.' }, { status: 401 })
  if (!process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_')) return NextResponse.json({ error: 'Apenas Stripe em modo de testes é permitido nesta versão.' }, { status: 503 })
  const { interval } = await request.json().catch(() => ({}))
  const price = interval === 'yearly' ? process.env.STRIPE_PRICE_YEARLY : process.env.STRIPE_PRICE_MONTHLY
  if (!price) return NextResponse.json({ error: 'Falta configurar o preço de teste no Stripe.' }, { status: 503 })
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription', line_items: [{ price, quantity: 1 }], customer_email: user.email,
      client_reference_id: user.id, metadata: { supabase_user_id: user.id },
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/?billing=success`, cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/?billing=cancelled`,
      consent_collection: { terms_of_service: 'required' },
    })
    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('StudyAI checkout error', error)
    return NextResponse.json({ error: 'Não foi possível iniciar o checkout de teste.' }, { status: 502 })
  }
}
