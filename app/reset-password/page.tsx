'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password,setPassword]=useState('')
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  async function submit(e:React.FormEvent){e.preventDefault();if(password.length<8){setMessage('Use at least 8 characters.');return}const supabase=createClient();if(!supabase){setMessage('Password reset requires a configured account.');return}setBusy(true);const {error}=await supabase.auth.updateUser({password});setBusy(false);if(error){setMessage(error.message);return}setMessage('Password updated. You can keep studying now.');setTimeout(()=>router.replace('/'),900)}
  return <main className="reset-page"><form className="panel reset-card" onSubmit={submit}><div className="brand"><div className="brand-mark"><Sparkles size={18}/></div><span>Study<b>AI</b></span></div><div className="eyebrow">Account security</div><h1>Choose a new password</h1><p>Create a password with at least 8 characters.</p><div className="field"><label htmlFor="new-password">New password</label><input id="new-password" className="input" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></div><button className="primary" disabled={busy}>{busy?'Saving…':'Update password'} <ArrowRight size={14}/></button>{message&&<div className="notice" role="status">{message}</div>}</form></main>
}
