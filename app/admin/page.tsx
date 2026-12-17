'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, LoaderCircle, ShieldCheck, Users, Zap } from 'lucide-react'

export default function AdminPage() {
  const [data,setData]=useState<{users:number;premium:number}|null>(null)
  const [error,setError]=useState('')
  useEffect(()=>{fetch('/api/admin/metrics').then(async r=>{const body=await r.json();if(!r.ok)throw new Error(body.error||'Access denied.');setData(body)}).catch(e=>setError(e.message))},[])
  return <main className="admin-page"><Link href="/" className="admin-back"><ArrowLeft size={15}/> Back to StudyAI</Link><div className="eyebrow">Restricted area</div><h1 className="view-title">Admin dashboard</h1><p className="view-desc">Access is limited to emails configured on the server.</p>{error?<div className="notice"><ShieldCheck size={15}/> {error}</div>:!data?<div className="panel admin-loading"><LoaderCircle className="spin"/> Loading metrics…</div>:<><div className="admin-cards"><div className="panel"><Users/><small>Users</small><b>{data.users}</b></div><div className="panel"><Zap/><small>Active Premium subscribers</small><b>{data.premium}</b></div></div><div className="notice">Detailed financial metrics and support management are not included in this first version.</div></>}</main>
}
