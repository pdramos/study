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

  // A chave do fornecedor de IA é suficiente para o assistente responder. Sem
  // Supabase a aplicação funciona em modo demonstração e aplica um limite por
  // visitante; com Supabase configurado o limite é aplicado por conta na base
  // de dados. A presença de chaves nunca é apresentada como ligação testada.
  const quotaEnforced = hasSupabasePublic && hasSupabaseAdmin

  return {
    provider: hasAiCredentials ? provider : null,
    aiCredentialsPresent: hasAiCredentials,
    accountConfigured: hasSupabasePublic,
    cloudDataConfigured: quotaEnforced,
    assistantConfigured: hasAiCredentials,
    quotaEnforced,
    demoMode: hasAiCredentials && !quotaEnforced,
    billingTestConfigured: hasStripeTestConfig,
  }
}
