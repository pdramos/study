import Stripe from 'stripe'
import { NextResponse } from 'next/server'
import { createClient as createSupabase } from '@supabase/supabase-js'

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  const stripeKey = process.env.STRIPE_SECRET_KEY
  const dbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const dbSecret = process.env.SUPABASE_SECRET_KEY
  if (!secret || !stripeKey || !dbUrl || !dbSecret || !stripeKey.startsWith('sk_test_')) return NextResponse.json({ error: 'Webhook de teste não configurado.' }, { status: 503 })
  const signature = request.headers.get('stripe-signature')
  if (!signature) return NextResponse.json({ error: 'Assinatura em falta.' }, { status: 400 })
  const stripe = new Stripe(stripeKey)
  let event: Stripe.Event
  try { event = stripe.webhooks.constructEvent(await request.text(), signature, secret) }
  catch { return NextResponse.json({ error: 'Assinatura inválida.' }, { status: 400 }) }
  const db = createSupabase(dbUrl, dbSecret, { auth: { persistSession: false } })
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const userId = session.metadata?.supabase_user_id
    const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id
    const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id
    if (userId && subscriptionId) {
      const { error } = await db.from('profiles').update({ plan: 'premium', subscription_status: 'active', stripe_customer_id: customerId, stripe_subscription_id: subscriptionId }).eq('id', userId)
      if (error) { console.error('StudyAI webhook profile update failed', error); return NextResponse.json({ error: 'Não foi possível atualizar a assinatura.' }, { status: 500 }) }
    }
  }
  if (event.type === 'customer.subscription.deleted' || event.type === 'customer.subscription.updated') {
    const sub = event.data.object as Stripe.Subscription
    const status = sub.status
    const { error } = await db.from('profiles').update({ plan: status === 'active' || status === 'trialing' ? 'premium' : 'free', subscription_status: status }).eq('stripe_subscription_id', sub.id)
    if (error) { console.error('StudyAI webhook subscription update failed', error); return NextResponse.json({ error: 'Não foi possível atualizar a assinatura.' }, { status: 500 }) }
  }
  return NextResponse.json({ received: true })
}
