'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, LoaderCircle, ShieldCheck, Users, Zap } from 'lucide-react'

export default function AdminPage() {
  const [data,setData]=useState<{users:number;premium:number}|null>(null)
  const [error,setError]=useState('')
  useEffect(()=>{fetch('/api/admin/metrics').then(async r=>{const body=await r.json();if(!r.ok)throw new Error(body.error||'Acesso negado.');setData(body)}).catch(e=>setError(e.message))},[])
  return <main className="admin-page"><Link href="/" className="admin-back"><ArrowLeft size={15}/> Voltar à StudyAI</Link><div className="eyebrow">ÁREA RESTRITA</div><h1 className="view-title">Painel de administração</h1><p className="view-desc">Acesso limitado a emails configurados no servidor.</p>{error?<div className="notice"><ShieldCheck size={15}/> {error}</div>:!data?<div className="panel admin-loading"><LoaderCircle className="spin"/> A carregar métricas…</div>:<><div className="admin-cards"><div className="panel"><Users/><small>Utilizadores</small><b>{data.users}</b></div><div className="panel"><Zap/><small>Assinantes Premium ativos</small><b>{data.premium}</b></div></div><div className="notice">As métricas financeiras detalhadas e gestão de suporte não estão incluídas nesta primeira versão. Os pagamentos ficam em modo de teste.</div></>}</main>
}
