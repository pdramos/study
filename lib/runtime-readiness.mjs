export function getRuntimeReadiness(env = process.env) {
  const provider = env.AI_PROVIDER || (env.GROQ_API_KEY ? "groq" : "openai");
  const hasAiCredentials =
    provider === "groq"
      ? Boolean(env.GROQ_API_KEY)
      : provider === "openai" && Boolean(env.OPENAI_API_KEY);
  const hasSupabasePublic = Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const hasSupabaseAdmin = Boolean(env.SUPABASE_SECRET_KEY);

  // As contas são a porta de entrada. A IA só é anunciada como disponível
  // quando existe fornecedor configurado e quotas por conta protegidas no
  // servidor (Supabase público + chave administrativa).
  const quotaEnforced = hasSupabasePublic && hasSupabaseAdmin;
  const assistantConfigured = hasAiCredentials && quotaEnforced;

  return {
    provider: hasAiCredentials ? provider : null,
    aiCredentialsPresent: hasAiCredentials,
    accountConfigured: hasSupabasePublic,
    cloudDataConfigured: quotaEnforced,
    assistantConfigured,
    quotaEnforced,
  };
}
