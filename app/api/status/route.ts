import { NextResponse } from 'next/server'
import { getAiConfig } from '@/lib/ai'
import { getRuntimeReadiness } from '@/lib/runtime-readiness.mjs'

export const dynamic = 'force-dynamic'

export async function GET() {
  const readiness = getRuntimeReadiness()
  const ai = getAiConfig()
  return NextResponse.json(
    {
      ...readiness,
      model: ai?.model ?? null,
      premiumAvailable: false,
      connectionVerified: false,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
