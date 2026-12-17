import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function DELETE() {
  const supabase = await createClient()
  if (!supabase) return NextResponse.json({ error: 'Account deletion is unavailable right now.' }, { status: 503 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in to delete your account.' }, { status: 401 })
  const admin = createAdminClient()
  if (!admin) {
    console.error('account: SUPABASE_SECRET_KEY em falta')
    return NextResponse.json({ error: 'Account deletion is unavailable right now.' }, { status: 503 })
  }
  // Delete first: if it fails, the person stays signed in and can try again.
  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) {
    console.error('account: deleteUser falhou', error.message)
    return NextResponse.json({ error: 'Could not delete the account right now.' }, { status: 502 })
  }
  await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined)
  return NextResponse.json({ deleted: true })
}
