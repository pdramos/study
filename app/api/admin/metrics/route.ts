import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET() {
  const supabase = await createClient()
  if (!supabase) return NextResponse.json({ error: 'Admin indisponível.' }, { status: 503 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email || !user.email_confirmed_at || !process.env.STUDYAI_ADMIN_EMAILS?.split(',').map(v => v.trim().toLowerCase()).includes(user.email.toLowerCase())) {
    return NextResponse.json({ error: 'Acesso não autorizado.' }, { status: 403 })
  }
  const admin = createAdminClient()
  if (!admin) return NextResponse.json({ error: 'Métricas indisponíveis neste momento.' }, { status: 503 })
  const { count: users } = await admin.from('profiles').select('*', { count: 'exact', head: true })
  const { count: premium } = await admin.from('profiles').select('*', { count: 'exact', head: true }).eq('plan', 'premium').eq('subscription_status', 'active')
  return NextResponse.json({ users: users ?? 0, premium: premium ?? 0, source: 'supabase' })
}
