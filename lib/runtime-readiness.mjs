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

  // Sem Supabase a demonstração usa um limite local de cortesia. Se o cliente
  // Supabase estiver configurado, as rotas exigem também a chave de servidor
  // para aplicar quotas. A presença de chaves não é uma ligação testada.
  const quotaEnforced = hasSupabasePublic && hasSupabaseAdmin
  const assistantConfigured = hasAiCredentials && (!hasSupabasePublic || hasSupabaseAdmin)

  return {
    provider: hasAiCredentials ? provider : null,
    aiCredentialsPresent: hasAiCredentials,
    accountConfigured: hasSupabasePublic,
    cloudDataConfigured: quotaEnforced,
    assistantConfigured,
    quotaEnforced,
    demoMode: hasAiCredentials && !hasSupabasePublic,
    billingTestConfigured: hasStripeTestConfig,
  }
}
