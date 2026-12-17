import test from "node:test";
import assert from "node:assert/strict";
import { getRuntimeReadiness } from "../lib/runtime-readiness.mjs";

test("AI is only active with a provider and server-protected accounts", () => {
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

test("without an AI key the assistant is never announced as configured", () => {
  const readiness = getRuntimeReadiness({
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public",
    SUPABASE_SECRET_KEY: "admin-secret",
  });
  assert.equal(readiness.assistantConfigured, false);
  assert.equal(readiness.aiCredentialsPresent, false);
  assert.equal(readiness.quotaEnforced, true);
});

test("per-account quotas only exist with public Supabase and an admin key", () => {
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

test("an unknown provider is never announced as configured", () => {
  assert.equal(
    getRuntimeReadiness({ AI_PROVIDER: "unknown", GROQ_API_KEY: "key" })
      .aiCredentialsPresent,
    false,
  );
});

test("the presence of credentials is not presented as a tested connection", () => {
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
