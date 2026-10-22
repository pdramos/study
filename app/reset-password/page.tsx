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
  async function submit(e:React.FormEvent){e.preventDefault();if(password.length<8){setMessage('Usa pelo menos 8 caracteres.');return}const supabase=createClient();if(!supabase){setMessage('A reposição de palavra-passe requer uma conta configurada.');return}setBusy(true);const {error}=await supabase.auth.updateUser({password});setBusy(false);if(error){setMessage(error.message);return}setMessage('Palavra-passe atualizada. Já podes continuar a estudar.');setTimeout(()=>router.replace('/'),900)}
  return <main className="reset-page"><form className="panel reset-card" onSubmit={submit}><div className="brand"><div className="brand-mark"><Sparkles size={18}/></div><span>Study<b>AI</b></span></div><div className="eyebrow">Segurança da conta</div><h1>Escolhe uma nova palavra-passe</h1><p>Cria uma palavra-passe com pelo menos 8 caracteres.</p><div className="field"><label htmlFor="new-password">Nova palavra-passe</label><input id="new-password" className="input" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></div><button className="primary" disabled={busy}>{busy?'A guardar…':'Atualizar palavra-passe'} <ArrowRight size={14}/></button>{message&&<div className="notice" role="status">{message}</div>}</form></main>
}
