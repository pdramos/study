import test from "node:test";
import assert from "node:assert/strict";
import { getRuntimeReadiness } from "../lib/runtime-readiness.mjs";

test("a IA só fica ativa com fornecedor e contas protegidas no servidor", () => {
  const withoutAccounts = getRuntimeReadiness({
    AI_PROVIDER: "groq",
    GROQ_API_KEY: "server-secret",
  });
  assert.equal(withoutAccounts.provider, "groq");
  assert.equal(withoutAccounts.aiCredentialsPresent, true);
  assert.equal(withoutAccounts.assistantConfigured, false);
  assert.equal(withoutAccounts.quotaEnforced, false);
  assert.equal(withoutAccounts.accountConfigured, false);

  const complete = getRuntimeReadiness({
    AI_PROVIDER: "groq",
    GROQ_API_KEY: "server-secret",
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public",
    SUPABASE_SECRET_KEY: "admin-secret",
  });
  assert.equal(complete.assistantConfigured, true);
  assert.equal(complete.quotaEnforced, true);
  assert.equal(complete.accountConfigured, true);
});

test("sem chave de IA o assistente nunca é anunciado como configurado", () => {
  const readiness = getRuntimeReadiness({
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public",
    SUPABASE_SECRET_KEY: "admin-secret",
  });
  assert.equal(readiness.assistantConfigured, false);
  assert.equal(readiness.aiCredentialsPresent, false);
  assert.equal(readiness.quotaEnforced, true);
});

test("quotas por conta só existem com Supabase público e chave administrativa", () => {
  const partial = getRuntimeReadiness({
    AI_PROVIDER: "groq",
    GROQ_API_KEY: "server-secret",
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public",
  });
  assert.equal(partial.quotaEnforced, false);
  assert.equal(partial.assistantConfigured, false);

  const complete = getRuntimeReadiness({
    AI_PROVIDER: "groq",
    GROQ_API_KEY: "server-secret",
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public",
    SUPABASE_SECRET_KEY: "admin-secret",
  });
  assert.equal(complete.quotaEnforced, true);
  assert.equal(complete.assistantConfigured, true);
});

test("proveedor desconhecido nunca é anunciado como configurado", () => {
  assert.equal(
    getRuntimeReadiness({ AI_PROVIDER: "unknown", GROQ_API_KEY: "key" })
      .aiCredentialsPresent,
    false,
  );
});

test("a presença de credenciais não é apresentada como ligação testada", () => {
  const readiness = getRuntimeReadiness({
    AI_PROVIDER: "groq",
    GROQ_API_KEY: "key",
    NEXT_PUBLIC_SUPABASE_URL: "url",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public",
    SUPABASE_SECRET_KEY: "secret",
  });
  assert.equal(readiness.assistantConfigured, true);
  assert.equal("assistantReady" in readiness, false);
  assert.equal("connectionVerified" in readiness, false);
});
