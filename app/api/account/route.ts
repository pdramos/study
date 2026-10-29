import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function DELETE() {
  const supabase = await createClient()
  if (!supabase) return NextResponse.json({ error: 'A eliminação de contas está indisponível neste momento.' }, { status: 503 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Inicia sessão para eliminar a conta.' }, { status: 401 })
  const admin = createAdminClient()
  if (!admin) {
    console.error('account: SUPABASE_SECRET_KEY em falta')
    return NextResponse.json({ error: 'A eliminação de contas está indisponível neste momento.' }, { status: 503 })
  }
  // Eliminar primeiro: se falhar, a pessoa continua com sessão e pode tentar de novo.
  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) {
    console.error('account: deleteUser falhou', error.message)
    return NextResponse.json({ error: 'Não foi possível eliminar a conta agora.' }, { status: 502 })
  }
  await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined)
  return NextResponse.json({ deleted: true })
}
