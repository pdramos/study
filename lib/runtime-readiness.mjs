export function getRuntimeReadiness(env = process.env) {
  const provider = env.AI_PROVIDER || (env.GROQ_API_KEY ? 'groq' : 'openai')
  const hasAiCredentials = provider === 'groq'
    ? Boolean(env.GROQ_API_KEY)
    : provider === 'openai' && Boolean(env.OPENAI_API_KEY)
  const hasSupabasePublic = Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
  const hasSupabaseAdmin = Boolean(env.SUPABASE_SECRET_KEY)
  const hasStripeTestConfig = Boolean(
    env.STRIPE_SECRET_KEY?.startsWith('sk_test_') &&
    env.STRIPE_WEBHOOK_SECRET?.startsWith('whsec_') &&
    env.STRIPE_PRICE_MONTHLY &&
    env.STRIPE_PRICE_YEARLY &&
    env.NEXT_PUBLIC_APP_URL,
  )

  return {
    provider: hasAiCredentials ? provider : null,
    aiCredentialsPresent: hasAiCredentials,
    accountConfigured: hasSupabasePublic,
    cloudDataConfigured: hasSupabasePublic,
    // Presence of secrets is not a live health check. The app must describe
    // this as configuration present, never as a verified working connection.
    assistantConfigured: hasAiCredentials && hasSupabasePublic && hasSupabaseAdmin,
    billingTestConfigured: hasStripeTestConfig,
  }
}
