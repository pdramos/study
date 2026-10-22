import test from 'node:test'
import assert from 'node:assert/strict'
import { getRuntimeReadiness } from '../lib/runtime-readiness.mjs'

test('Groq só fica ativo com chave e configuração de conta/quota no servidor', () => {
  assert.deepEqual(getRuntimeReadiness({ AI_PROVIDER: 'groq', GROQ_API_KEY: 'server-secret' }), {
    provider: 'groq', aiCredentialsPresent: true, accountConfigured: false,
    cloudDataConfigured: false, assistantConfigured: false, billingTestConfigured: false,
  })
})

test('a StudyAI não anuncia a IA pronta se faltar uma chave privada', () => {
  const readiness = getRuntimeReadiness({
    AI_PROVIDER: 'groq', GROQ_API_KEY: 'server-secret',
    NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'public',
  })
  assert.equal(readiness.assistantConfigured, false)
  assert.equal(readiness.aiCredentialsPresent, true)
  assert.equal(readiness.accountConfigured, true)
})

test('uma configuração completa de IA exige Supabase público e chave administrativa', () => {
  const readiness = getRuntimeReadiness({
    AI_PROVIDER: 'groq', GROQ_API_KEY: 'server-secret',
    NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'public', SUPABASE_SECRET_KEY: 'admin-secret',
  })
  assert.equal(readiness.assistantConfigured, true)
})

test('proveedor desconhecido nunca é anunciado como configurado', () => {
  assert.equal(getRuntimeReadiness({ AI_PROVIDER: 'unknown', GROQ_API_KEY: 'key' }).aiCredentialsPresent, false)
})

test('a presença de credenciais não é apresentada como ligação testada', () => {
  const readiness = getRuntimeReadiness({ AI_PROVIDER: 'groq', GROQ_API_KEY: 'key', NEXT_PUBLIC_SUPABASE_URL: 'url', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'public', SUPABASE_SECRET_KEY: 'secret' })
  assert.equal(readiness.assistantConfigured, true)
  assert.equal('assistantReady' in readiness, false)
  assert.equal('connectionVerified' in readiness, false)
})
