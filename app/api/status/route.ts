import { NextResponse } from 'next/server'
import { getRuntimeReadiness } from '@/lib/runtime-readiness.mjs'

export const dynamic = 'force-dynamic'

export async function GET() {
  const readiness = getRuntimeReadiness()
  return NextResponse.json({ ...readiness, premiumAvailable: false, connectionVerified: false }, { headers: { 'Cache-Control': 'no-store' } })
}
