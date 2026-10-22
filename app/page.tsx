'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Atom, Bell, BookOpen, BriefcaseBusiness,
  CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Clock3, Command,
  FileText, GraduationCap, Hash, Lightbulb, ListChecks, LoaderCircle, LogOut, Menu, MessageCircle,
  Moon, NotebookPen, Plus, Send, Settings2, ShieldCheck, Sparkles, SquareCheckBig, Sun, Target,
  Timer, TrendingUp, Users, WandSparkles, X, Zap,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type Task = { id: string; title: string; due: string; subject: string; done: boolean; date?: string }
type ChatLine = { role: 'user' | 'assistant'; content: string }
type SavedState = { tasks: Task[]; chats: Record<string, ChatLine[]>; summaries: string[]; pomodoroSessions: number; streak: number; studyLog:Record<string,number>; name: string; year: string; subjects: string[]; cv: string }
type User = { email: string; name: string; real: boolean }
type RuntimeStatus = { aiCredentialsPresent: boolean; accountConfigured: boolean; cloudDataConfigured: boolean; assistantConfigured: boolean; connectionVerified: boolean; billingTestConfigured: boolean; quotaEnforced: boolean; demoMode: boolean }
type View = 'overview' | 'chat' | 'subjects' | 'calendar' | 'tasks' | 'summaries' | 'career' | 'premium' | 'pomodoro' | 'settings'

const dayKey = (date:Date) => new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Lisbon',year:'numeric',month:'2-digit',day:'2-digit'}).format(date)
const emptyState: SavedState = { tasks: [], chats: {}, summaries: [], pomodoroSessions: 0, streak: 0, studyLog:{}, name: 'Estudante', year: '11.º ano', subjects: [], cv: '' }
const demoSubjects = ['Matemática A', 'Português', 'Biologia e Geologia', 'Física e Química A']
const shortDate = (offset: number) => new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'short' }).format(new Date(Date.now() + offset * 86400000))
function createDemoState(): SavedState {
  const log: Record<string, number> = {}
  ;[55, 0, 35, 25, 70, 45, 30].forEach((minutes, index) => { if (minutes) log[dayKey(new Date(Date.now() - (6 - index) * 86400000))] = minutes })
  return {
    tasks: [
      { id: 'demo-1', title: 'Rever funções quadráticas para o teste', due: `Sexta, ${shortDate(2)}`, subject: 'Matemática A', done: false },
      { id: 'demo-2', title: 'Acabar o resumo de Biologia', due: `Hoje, ${shortDate(0)}`, subject: 'Biologia e Geologia', done: false },
      { id: 'demo-3', title: 'Ler o capítulo 4 de Português', due: `Amanhã, ${shortDate(1)}`, subject: 'Português', done: false },
      { id: 'demo-4', title: 'Fazer 10 exercícios de Física', due: `Seg, ${shortDate(4)}`, subject: 'Física e Química A', done: false },
      { id: 'demo-5', title: 'Organizar apontamentos da semana', due: `Ontem, ${shortDate(-1)}`, subject: 'Geral', done: true },
      { id: 'demo-6', title: 'Preparar apresentação oral', due: `Ter, ${shortDate(5)}`, subject: 'Português', done: true },
    ],
    chats: {
      'Matemática A': [
        { role: 'user', content: 'Não percebo como encontro o vértice de uma parábola.' },
        { role: 'assistant', content: 'Vamos por partes. Numa função quadrática y = ax² + bx + c, o vértice fica em x = −b / (2a). Primeiro, identifica a, b e c na tua expressão. Consegues dizer-me quais são?' },
      ],
    },
    summaries: [
      'Biologia — Sistema respiratório\n\nIdeia principal: as trocas gasosas acontecem nos alvéolos, por difusão, do meio mais concentrado em O₂ para o sangue.\n\nConceitos-chave: alvéolos, hematose, diafragma, hemoglobina.\n\nRevisão: 1) Porque é que a parede dos alvéolos é fina? 2) O que acontece ao diafragma na inspiração? 3) Onde há mais CO₂: no sangue ou no ar alveolar?',
    ],
    pomodoroSessions: 9,
    streak: 4,
    studyLog: log,
    name: 'Inês',
    year: '11.º ano',
    subjects: demoSubjects,
    cv: '',
  }
}
const subjectColors = ['#2440b3', '#1e7a52', '#9a5b00', '#6b4fa0', '#b3261e', '#0f6e7a']

const navigation: { id: View; label: string; icon: typeof Activity; group: string }[] = [
  { id: 'overview', label: 'Visão geral', icon: Activity, group: 'PRINCIPAL' },
  { id: 'chat', label: 'Assistente IA', icon: Sparkles, group: 'PRINCIPAL' },
  { id: 'subjects', label: 'Disciplinas', icon: BookOpen, group: 'PRINCIPAL' },
  { id: 'calendar', label: 'Calendário', icon: CalendarDays, group: 'ORGANIZAÇÃO' },
  { id: 'tasks', label: 'Tarefas', icon: ListChecks, group: 'ORGANIZAÇÃO' },
  { id: 'summaries', label: 'Resumos', icon: FileText, group: 'FERRAMENTAS' },
  { id: 'career', label: 'Construtor de CV', icon: BriefcaseBusiness, group: 'FERRAMENTAS' },
  { id: 'pomodoro', label: 'Pomodoro', icon: Timer, group: 'FERRAMENTAS' },
  { id: 'premium', label: 'StudyAI Premium', icon: Zap, group: 'CONTA' },
  { id: 'settings', label: 'Perfil e privacidade', icon: Settings2, group: 'CONTA' },
]

export default function Home() {
  const [view, setView] = useState<View>('overview')
  const [user, setUser] = useState<User | null>(null)
  const [authView, setAuthView] = useState<'login' | 'signup'>('login')
  const [appState, setAppState] = useState<SavedState>(emptyState)
  const [loaded, setLoaded] = useState(false)
  const [toast, setToast] = useState('')
  const [dark, setDark] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [aiCount, setAiCount] = useState(0)
  const [plan, setPlan] = useState<'free' | 'premium'>('free')
  const [chatSubject, setChatSubject] = useState('Geral')
  const [chatBusy, setChatBusy] = useState(false)
  const [summaryBusy, setSummaryBusy] = useState(false)
  const [summaryText, setSummaryText] = useState('')
  const [summaryOutput, setSummaryOutput] = useState('')
  const [summarySubject, setSummarySubject] = useState('Geral')
  const [summaryYear, setSummaryYear] = useState('11.º ano')
  const [taskDraft, setTaskDraft] = useState('')
  const [cvForm, setCvForm] = useState({ name: '', email: '', objective: '', education: '', skills: '' })
  const [billingBusy, setBillingBusy] = useState(false)
  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatus>({ aiCredentialsPresent: false, accountConfigured: false, cloudDataConfigured: false, assistantConfigured: false, connectionVerified: false, billingTestConfigured: false, quotaEnforced: false, demoMode: false })
  const [syncStatus, setSyncStatus] = useState<'local'|'saving'|'saved'|'error'>('local')
  const [canSync, setCanSync] = useState(false)
  const chatScroll = useRef<HTMLDivElement>(null)
  const supabase = useMemo(() => createClient(), [])

  const notify = useCallback((message: string) => { setToast(message); window.setTimeout(() => setToast(''), 3000) }, [])

  useEffect(() => {
    const raw = localStorage.getItem('studyai_state_v1')
    if (raw) {
      try {
        const saved = JSON.parse(raw)
        const legacySampleTitles = new Set(['Rever funções: domínio e contradomínio', 'Terminar análise do poema “Tabacaria”', 'Preparar experiência sobre circuitos'])
        const hadSampleTasks = Array.isArray(saved.tasks) && saved.tasks.some((task: Task) => legacySampleTitles.has(task.title))
        const clean = { ...emptyState, ...saved, tasks: (Array.isArray(saved.tasks) ? saved.tasks : []).filter((task: Task) => !legacySampleTitles.has(task.title)) }
        if (hadSampleTasks) {
          clean.studyLog = {}; clean.pomodoroSessions = 0; clean.streak = 0
          if (clean.name === 'Leonor' && clean.year === '11.º ano' && JSON.stringify(clean.subjects) === JSON.stringify(['Matemática A', 'Português', 'Física e Química A', 'Biologia e Geologia'])) {
            clean.name = 'Estudante'; clean.subjects = []
          }
        }
        if (clean.chats && typeof clean.chats === 'object') {
          clean.chats = Object.fromEntries(Object.entries(clean.chats).map(([subject, messages]) => [subject, (messages as ChatLine[]).filter(message => !(message.role === 'assistant' && message.content.startsWith('Olá, ') && message.content.includes('Sou a StudyAI.')))]))
        }
        setAppState(clean); setSummaryYear(clean.year || '11.º ano')
      } catch {}
    }
    const theme = localStorage.getItem('studyai_theme') === 'dark'
    setDark(theme)
    document.documentElement.dataset.theme = theme ? 'dark' : 'light'
    const demo = localStorage.getItem('studyai_demo_user')
    if (demo && !supabase) {
      try { setUser({ ...JSON.parse(demo), real: false }) } catch {}
    }
    if (supabase) {
      supabase.auth.getUser().then(async ({ data }) => {
        const current = data.user
        if (current) {
          setUser({ email: current.email || '', name: current.user_metadata?.full_name || 'Estudante', real: true })
          const [{ data: profile }, stateResponse] = await Promise.all([
            supabase.from('profiles').select('plan,subscription_status,full_name,school_year,subjects').eq('id', current.id).maybeSingle(),
            fetch('/api/state', { cache: 'no-store' }),
          ])
          let savedState: { state?: Partial<SavedState> } = {}
          if (stateResponse.ok) {
            savedState = await stateResponse.json()
            setCanSync(true); setSyncStatus('saved')
          } else {
            setSyncStatus('error')
          }
          const profileName = profile?.full_name || current.user_metadata?.full_name || 'Estudante'
          const profileYear = profile?.school_year || current.user_metadata?.school_year || '11.º ano'
          if (stateResponse.ok) setAppState({ ...emptyState, ...(savedState.state || {}), name: profileName, year: profileYear, subjects: profile?.subjects?.length ? profile.subjects : (savedState.state?.subjects || []) })
          else setAppState(prev => ({ ...prev, name: profileName, year: profileYear, subjects: profile?.subjects?.length ? profile.subjects : prev.subjects }))
          if (profile?.plan === 'premium' && ['active', 'trialing'].includes(profile.subscription_status)) setPlan('premium')
          setSummaryYear(profile?.school_year || current.user_metadata?.school_year || '11.º ano')
          const usageResponse = await fetch('/api/usage')
          if (usageResponse.ok) { const usage = await usageResponse.json(); setAiCount(usage.questions || 0); if (usage.plan) setPlan(usage.plan) }
        } else {
          localStorage.removeItem('studyai_demo_user')
        }
        setLoaded(true)
      })
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!session?.user) { setUser(null); setCanSync(false); setSyncStatus('local') }
        else setUser({ email: session.user.email || '', name: session.user.user_metadata?.full_name || 'Estudante', real: true })
      })
      return () => listener.subscription.unsubscribe()
    }
    setLoaded(true)
  }, [supabase])

  useEffect(() => {
    let active = true
    fetch('/api/status', { cache: 'no-store' }).then(response => response.ok ? response.json() : null).then(data => {
      if (active && data) setRuntimeStatus(data)
    }).catch(() => {})
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!loaded) return
    localStorage.setItem('studyai_state_v1', JSON.stringify(appState))
    if (user?.real && canSync) {
      let active = true
      setSyncStatus('saving')
      const timer = window.setTimeout(async () => {
        try {
          const response = await fetch('/api/state', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ state: appState }) })
          if (!response.ok) throw new Error('Sync failed')
          if (active) setSyncStatus('saved')
        } catch {
          if (active) setSyncStatus('error')
        }
      }, 600)
      return () => { active = false; window.clearTimeout(timer) }
    }
  }, [appState, loaded, user?.real, canSync])

  useEffect(() => { chatScroll.current?.scrollTo({ top: chatScroll.current.scrollHeight, behavior: 'smooth' }) }, [appState.chats, chatSubject, chatBusy])

  async function authenticate(form: FormData) {
    if (!supabase) return
    const email = String(form.get('email') || '').trim()
    const password = String(form.get('password') || '')
    const name = String(form.get('name') || '').trim() || 'Estudante'
    const year = String(form.get('year') || '11.º ano')
    const subjects = String(form.get('subjects') || '').split(',').map(value=>value.trim()).filter(Boolean).slice(0,12)
    if (!email || password.length < 8) { notify('Indica um email e uma palavra-passe com pelo menos 8 caracteres.'); return }
    if (authView === 'signup') {
        if (!form.get('guardian') || !form.get('terms')) { notify('Confirma a autorização e a leitura dos termos para criar a conta.'); return }
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/auth/callback`, data: { full_name: name, school_year: year, subjects } } })
        if (error) { notify(error.message); return }
        if (!data.session) { notify('Conta criada. Confirma o email para concluir o registo.'); return }
        setUser({ email, name, real: true }); setAppState(prev => ({ ...prev, name, year, subjects })); setView('overview')
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error || !data.user) { notify(error?.message || 'Não foi possível iniciar sessão.'); return }
        setUser({ email, name: data.user.user_metadata?.full_name || name, real: true }); setView('overview')
      }
    }

  function enterDemo() {
    const demoUser = { email: '', name: 'Inês' }
    localStorage.setItem('studyai_demo_user', JSON.stringify(demoUser))
    setUser({ ...demoUser, real: false }); setCanSync(false); setSyncStatus('local')
    setAppState(createDemoState())
    setView('overview')
  }

  async function logout() {
    if (user?.real && supabase) await supabase.auth.signOut()
    localStorage.removeItem('studyai_demo_user')
    setUser(null); setCanSync(false); setSyncStatus('local'); setView('overview')
  }

  function exportData() {
    const payload = { profile: { name: appState.name, year: appState.year, subjects: appState.subjects, email: user?.email }, studyData: appState, exportedAt: new Date().toISOString() }
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })); link.download = 'studyai-dados.json'; link.click(); URL.revokeObjectURL(link.href)
    notify('A tua exportação foi transferida para este dispositivo.')
  }

  async function deleteAccount() {
    if (!confirm(user?.real ? 'Queres mesmo eliminar a tua conta online e os dados guardados? Esta ação é permanente.' : 'Queres apagar os dados desta demonstração local? Esta ação é permanente.')) return
    if (user?.real) {
      const response = await fetch('/api/account', { method: 'DELETE' })
      if (!response.ok) { const data = await response.json().catch(() => ({})); notify(data.error || 'Não foi possível eliminar a conta.'); return }
      if (supabase) await supabase.auth.signOut()
    }
    localStorage.removeItem('studyai_state_v1'); localStorage.removeItem('studyai_demo_user')
    setUser(null); setAppState(emptyState); notify('Conta eliminada.')
  }

  async function saveProfile(name: string, year: string, subjects: string[]) {
    setAppState(prev => ({ ...prev, name, year, subjects }))
    setSummaryYear(year)
    if (user?.real && supabase) {
      const { data: { user: current } } = await supabase.auth.getUser()
      if (current) {
        const { error } = await supabase.from('profiles').update({ full_name: name, school_year: year, subjects, updated_at: new Date().toISOString() }).eq('id', current.id)
        if (error) { notify('Perfil guardado neste dispositivo. A sincronização falhou.'); return }
      }
    }
    notify('Perfil guardado.')
  }

  function navigate(next: View) { setView(next); setMobileMenu(false) }

  async function sendMessage(text: string) {
    const prompt = text.trim()
    if (!prompt || chatBusy) return
    if (!runtimeStatus.assistantConfigured) { notify('O assistente ainda não tem as credenciais necessárias neste servidor.'); return }
    const key = chatSubject
    const current = appState.chats[key] || []
    const next = [...current, { role: 'user' as const, content: prompt }]
    setAppState(prev => ({ ...prev, chats: { ...prev.chats, [key]: next } }))
    setChatBusy(true)
    try {
      const response = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: next.slice(-12), year: appState.year, subject: key }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'O assistente está indisponível.')
      setAppState(prev => ({ ...prev, chats: { ...prev.chats, [key]: [...next, { role: 'assistant', content: data.answer }] } }))
      setAiCount(value => value + 1)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro inesperado.'
      setAppState(prev => ({ ...prev, chats: { ...prev.chats, [key]: [...next, { role: 'assistant', content: `Não consegui responder agora. ${message}` }] } }))
    } finally { setChatBusy(false) }
  }

  async function generateSummary() {
    if (!runtimeStatus.assistantConfigured) { notify('Os resumos com IA ainda não têm credenciais configuradas neste servidor.'); return }
    setSummaryBusy(true); setSummaryOutput('')
    try {
      const response = await fetch('/api/summaries', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: summaryText, year: summaryYear, subject: summarySubject }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Não foi possível gerar o resumo.')
      setSummaryOutput(data.summary)
      setAppState(prev => ({ ...prev, summaries: [data.summary, ...prev.summaries].slice(0, 30) }))
    } catch (error) { notify(error instanceof Error ? error.message : 'Não foi possível gerar o resumo.') }
    finally { setSummaryBusy(false) }
  }

  function addTask() {
    if (!taskDraft.trim()) return
    setAppState(prev => ({ ...prev, tasks: [{ id: crypto.randomUUID(), title: taskDraft.trim(), due: 'Sem prazo', subject: chatSubject === 'Geral' ? 'Geral' : chatSubject, done: false }, ...prev.tasks] }))
    setTaskDraft(''); notify('Tarefa adicionada.')
  }

  function toggleTask(id: string) { setAppState(prev => ({ ...prev, tasks: prev.tasks.map(task => task.id === id ? { ...task, done: !task.done } : task) })) }

  async function checkout(interval: 'monthly' | 'yearly') {
    if (!user?.real) { notify('Inicia sessão numa conta configurada para continuar.'); setAuthView('signup'); return }
    setBillingBusy(true)
    try {
      const response = await fetch('/api/billing/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ interval }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Checkout indisponível.')
      location.href = data.url
    } catch (error) { notify(error instanceof Error ? error.message : 'Falha no checkout.') }
    finally { setBillingBusy(false) }
  }

  async function manageBilling() {
    try {
      const response = await fetch('/api/billing/portal', { method: 'POST' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Gestão indisponível.')
      location.href = data.url
    } catch (error) { notify(error instanceof Error ? error.message : 'Não foi possível gerir a assinatura.') }
  }

  function createCv() {
    const cv = `${cvForm.name || appState.name}\n${cvForm.email}\n\nOBJETIVO\n${cvForm.objective || 'Preenche o teu objetivo profissional.'}\n\nFORMAÇÃO\n${cvForm.education || 'Adiciona a tua formação.'}\n\nCOMPETÊNCIAS\n${cvForm.skills || 'Escreve competências que consigas demonstrar.'}\n\nRascunho criado na StudyAI — revê todos os dados antes de enviares.`
    setAppState(prev => ({ ...prev, cv })); notify('Rascunho de CV criado. Revê e edita antes de usar.')
  }

  function downloadCv() {
    if (!appState.cv) { notify('Cria primeiro o teu rascunho de CV.'); return }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([appState.cv], { type: 'text/plain;charset=utf-8' })); a.download = 'CV-StudyAI.txt'; a.click(); URL.revokeObjectURL(a.href)
  }

  function printCv() {
    if (!appState.cv) { notify('Cria primeiro o teu rascunho de CV.'); return }
    const printWindow = window.open('', '_blank')
    if (!printWindow) { notify('Permite a abertura da janela de impressão para guardar o CV em PDF.'); return }
    const safeText = appState.cv.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] || char)
    printWindow.document.write(`<!doctype html><html lang="pt-PT"><head><title>CV · StudyAI</title><meta charset="utf-8"><style>body{font:15px Arial,sans-serif;color:#25243a;margin:48px auto;max-width:760px;line-height:1.7}h1{font-size:23px;color:#5546a3;border-bottom:2px solid #8270e8;padding-bottom:12px}pre{font:14px/1.8 Arial,sans-serif;white-space:pre-wrap}@media print{body{margin:22mm}}</style></head><body><h1>Curriculum Vitae</h1><pre>${safeText}</pre><script>window.onload=()=>window.print()</script></body></html>`)
    printWindow.document.close()
  }

  async function recoverPassword(email: string) {
    if (!supabase || !email) { notify('Escreve primeiro o email da tua conta.'); return }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/reset-password` })
    notify(error ? error.message : 'Se o email existir, receberás instruções para repor a palavra-passe.')
  }

  function toggleTheme() { const next = !dark; setDark(next); document.documentElement.dataset.theme = next ? 'dark' : 'light'; localStorage.setItem('studyai_theme', next ? 'dark' : 'light') }

  if (!loaded) return <div className="loading-screen"><span className="brand-mark"><Sparkles /></span></div>
  if (!user) return <AuthOrLanding authView={authView} setAuthView={setAuthView} onSubmit={authenticate} onDemo={enterDemo} onRecover={recoverPassword} hasSupabase={Boolean(supabase)} />

  const navGroups = ['PRINCIPAL', 'ORGANIZAÇÃO', 'FERRAMENTAS', 'CONTA']
  const selectedTitle = navigation.find(item => item.id === view)?.label || 'Visão geral'
  const remaining = Math.max(0, (plan === 'premium' ? 100 : 10) - aiCount)
  return <div className="app">
    <aside className="sidebar">
      <Brand />
      {navGroups.map(group => <div key={group}><div className="nav-label">{group}</div><nav className="nav">{navigation.filter(item => item.group === group).map(item => <NavButton key={item.id} item={item} active={view === item.id} onClick={() => navigate(item.id)} />)}</nav></div>)}
      <div className="sidebar-bottom">
        {user.real && plan === 'free' && <div className="upgrade"><Sparkles size={16} className="spark" /><strong>Premium em preparação</strong><p>A subscrição e as funcionalidades Premium ainda não estão disponíveis.</p><button onClick={() => navigate('premium')}>Ver estado <ArrowRight size={12} /></button></div>}
        <div className="profile"><div className="avatar">{appState.name.slice(0, 1).toUpperCase()}</div><div><span>{appState.name}</span><small>{user.real ? `${appState.year} · ${plan === 'premium' ? 'Premium' : 'Free'}` : 'Demonstração local'}</small></div><button aria-label="Terminar sessão" onClick={logout}><LogOut size={15} /></button></div>
      </div>
    </aside>

    <main className={`main${view === 'chat' ? ' main-chat' : ''}`}>
      <header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Abrir navegação"><Menu /></button><div className="crumb"><span className="crumb-brand">StudyAI</span><span className="crumb-sep">/</span><strong>{selectedTitle}</strong></div><div className="top-actions"><button className="icon-btn" onClick={toggleTheme} aria-label="Mudar tema">{dark ? <Sun /> : <Moon />}</button><button className="icon-btn" aria-label="Lembretes" onClick={() => notify('Os lembretes automáticos ainda não estão disponíveis.')}><Bell /></button><div className="avatar">{appState.name.slice(0, 1).toUpperCase()}</div></div></header>
      {!user.real && <div className="notice" role="status">Modo de demonstração: os dados são exemplos guardados neste dispositivo. Podes apagá-los em Perfil e privacidade.</div>}
      {user.real && !runtimeStatus.assistantConfigured && <div className="notice" role="status">Assistente de IA indisponível: faltam credenciais de IA e/ou configuração de conta e limites no servidor.</div>}
      {user.real && syncStatus === 'error' && <div className="notice" role="alert">A sincronização falhou. As alterações permanecem neste navegador e não foram confirmadas na cloud.</div>}
      {mobileMenu && <div className="mobile-drawer"><button className="drawer-close" onClick={() => setMobileMenu(false)}><X size={17} /> Fechar</button>{navigation.map(item => <NavButton key={item.id} item={item} active={view === item.id} onClick={() => navigate(item.id)} />)}</div>}
      {view === 'overview' && <Dashboard state={appState} go={navigate} toggleTask={toggleTask} aiCount={aiCount} plan={plan} assistantReady={runtimeStatus.assistantConfigured} isLocalDemo={!user.real} />}
      {view === 'chat' && <ChatView state={appState} subject={chatSubject} setSubject={setChatSubject} busy={chatBusy} remaining={remaining} send={sendMessage} scrollRef={chatScroll} assistantReady={runtimeStatus.assistantConfigured} />}
      {view === 'subjects' && <SubjectsView subjects={appState.subjects} chats={appState.chats} go={navigate} setSubject={setChatSubject} />}
      {view === 'calendar' && <CalendarView state={appState} onAdd={(title,due,date) => setAppState(prev => ({ ...prev, tasks: [{ id: crypto.randomUUID(), title, due, date, subject: 'Evento', done: false }, ...prev.tasks] }))} />}
      {view === 'tasks' && <TasksView tasks={appState.tasks} draft={taskDraft} setDraft={setTaskDraft} add={addTask} toggle={toggleTask} />}
      {view === 'summaries' && <SummariesView busy={summaryBusy} text={summaryText} setText={setSummaryText} output={summaryOutput} generate={generateSummary} history={appState.summaries} subject={summarySubject} setSubject={setSummarySubject} year={summaryYear} setYear={setSummaryYear} subjects={appState.subjects} assistantReady={runtimeStatus.assistantConfigured} />}
      {view === 'career' && <CareerView form={cvForm} setForm={setCvForm} cv={appState.cv} setCv={cv=>setAppState(prev=>({...prev,cv}))} create={createCv} download={downloadCv} print={printCv} />}
      {view === 'premium' && <PremiumView />}
      {view === 'pomodoro' && <PomodoroView sessions={appState.pomodoroSessions} onComplete={() => {
        const today = dayKey(new Date())
        setAppState(prev => ({ ...prev, pomodoroSessions: prev.pomodoroSessions + 1, streak: Math.max(prev.streak, 1), studyLog: { ...prev.studyLog, [today]: (prev.studyLog[today] || 0) + 25 } }))
      }} />}
      {view === 'settings' && <SettingsView state={appState} user={user} plan={plan} syncStatus={syncStatus} save={saveProfile} exportData={exportData} deleteAccount={deleteAccount} onBilling={() => navigate('premium')} />}
    </main>
    <nav className="mobile-nav">{[navigation[0], navigation[1], navigation[3], navigation[4]].map(item => <button key={item.id} className={view === item.id ? 'active' : ''} onClick={() => navigate(item.id)}><item.icon />{item.label.split(' ')[0]}</button>)}<button className={['premium', 'settings', 'subjects', 'summaries', 'career', 'pomodoro'].includes(view) ? 'active' : ''} onClick={() => setMobileMenu(true)}><Menu />Mais</button></nav>
    <button className="floating-ai" aria-label="Abrir assistente StudyAI" onClick={() => navigate('chat')}><Sparkles size={19} /></button>
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>
}

function Brand() { return <div className="brand"><div className="brand-mark"><Sparkles size={18} strokeWidth={2.6} /></div><span>Study<b>AI</b></span></div> }
function NavButton({ item, active, onClick }: { item: typeof navigation[number]; active: boolean; onClick: () => void }) { const Icon = item.icon; return <button className={active ? 'active' : ''} onClick={onClick}><Icon />{item.label}</button> }

function AuthOrLanding({ authView, setAuthView, onSubmit, onDemo, onRecover, hasSupabase }: { authView: 'login' | 'signup'; setAuthView: (view: 'login' | 'signup') => void; onSubmit: (form: FormData) => void; onDemo:()=>void; onRecover:(email:string)=>void; hasSupabase: boolean }) {
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [emailInput, setEmailInput] = useState('')
  if (open && !hasSupabase) return <div className="auth-page"><div className="auth-side"><Brand /><div><div className="hero-kicker">Demonstração</div><h1>Explora o espaço de estudo.</h1><p>Esta versão não tem contas online configuradas. Podes testar o assistente, a organização e o Pomodoro; os dados ficam apenas neste dispositivo. A IA tem um limite diário por visitante.</p></div><div className="small-note" style={{ color: '#c4bfd9' }}>StudyAI · demonstração local</div></div><div className="auth-form"><div className="auth-box"><button type="button" className="secondary" onClick={() => setOpen(false)} style={{ marginBottom: 25 }}>← Voltar à página inicial</button><div className="eyebrow">Sem conta online</div><h2>Experimentar a demonstração</h2><p>Não introduzas email nem palavra-passe. Esta demonstração não cria uma conta.</p><div className="notice">A IA está disponível com um limite diário por visitante. A sincronização entre dispositivos e as subscrições ainda não estão ativas.</div><button type="button" className="primary" onClick={onDemo}>Entrar na demonstração local <ArrowRight size={14} /></button><p className="small-note" style={{ marginTop: 15 }}>Podes exportar os dados locais ou apagá-los na área de perfil.</p></div></div></div>
  if (open) return <div className="auth-page"><div className="auth-side"><Brand /><div><div className="hero-kicker">Aprende ao teu ritmo</div><h1>Estudar pode ser mais leve.</h1><p>Uma primeira versão para organizar tarefas, acompanhar o estudo e preparar um rascunho de CV. As integrações online aparecem quando estiverem configuradas.</p></div><div className="small-note" style={{ color: '#c4bfd9' }}>StudyAI · ferramentas de estudo em desenvolvimento</div></div><div className="auth-form"><form className="auth-box" onSubmit={e => { e.preventDefault(); onSubmit(new FormData(e.currentTarget)) }}><button type="button" className="secondary" onClick={() => setOpen(false)} style={{ marginBottom: 25 }}>← Voltar à página inicial</button><div className="eyebrow">{authView === 'login' ? 'Bem-vinda de volta' : 'Começa aqui'}</div><h2>{authView === 'login' ? 'Entra na StudyAI' : 'Cria a tua conta'}</h2><p>{authView === 'login' ? 'Continua de onde ficaste.' : 'O teu espaço de estudo começa aqui.'}</p>
    {authView === 'signup' && <><div className="field"><label htmlFor="name">Nome</label><input id="name" name="name" className="input" autoComplete="name" required placeholder="Como te chamamos?" /></div><div className="field"><label htmlFor="year">Ano escolar</label><select id="year" name="year" className="select-input" defaultValue="11.º ano">{['7.º ano','8.º ano','9.º ano','10.º ano','11.º ano','12.º ano','Ensino superior'].map(year => <option key={year}>{year}</option>)}</select></div><div className="field"><label htmlFor="subjects">Disciplinas</label><input id="subjects" name="subjects" className="input" placeholder="Ex.: Matemática A, Português"/><small className="field-hint">Separa as disciplinas por vírgulas. Podes alterá-las mais tarde.</small></div></>}
    <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" className="input" type="email" autoComplete="email" required placeholder="tu@exemplo.pt" value={emailInput} onChange={e=>setEmailInput(e.target.value)} /></div><div className="field"><label htmlFor="password">Palavra-passe</label><input id="password" name="password" className="input" type="password" autoComplete={authView === 'login' ? 'current-password' : 'new-password'} minLength={8} required placeholder="Pelo menos 8 caracteres" /></div>
    {authView === 'login' && hasSupabase && <button type="button" className="recover-link" onClick={()=>onRecover(emailInput)}>Esqueceste-te da palavra-passe?</button>}
    {authView === 'signup' && <div className="notice"><label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 9 }}><input type="checkbox" name="terms" required style={{ marginTop: 2 }} /><span>Li e aceito os <a href="/terms">Termos de utilização</a> e a <a href="/privacy">Política de privacidade</a>.</span></label><label style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}><input type="checkbox" name="guardian" required style={{ marginTop: 2 }} /><span>Confirmo que tenho autorização para criar uma conta. Se sou menor de idade, obtive autorização do meu encarregado de educação. Este protótipo não verifica essa autorização.</span></label></div>}
    {!hasSupabase && <div className="notice">Modo demonstração: usa um email e uma palavra-passe fictícios. Não introduzas credenciais reais.</div>}
    <button className="primary" type="submit">{authView === 'login' ? 'Entrar' : 'Criar conta'} <ArrowRight size={14} /></button><p className="small-note" style={{ marginTop: 15 }}>{authView === 'signup' ? <>A conta real requer confirmação do email. A reposição de palavra-passe está disponível no início de sessão.</> : <>Ao iniciar sessão, aplica-se a versão atual dos <a href="/terms">Termos de utilização</a> e da <a href="/privacy">Política de privacidade</a>.</>}</p><div className="auth-switch">{authView === 'login' ? 'Ainda não tens conta?' : 'Já tens conta?'} <button type="button" onClick={() => setAuthView(authView === 'login' ? 'signup' : 'login')}>{authView === 'login' ? 'Criar conta' : 'Iniciar sessão'}</button></div>
    </form></div></div>

  return <div className="landing">
    <header className="landing-nav"><Brand /><nav className={menu ? 'open' : ''} onClick={() => setMenu(false)}><a href="#como-funciona">Como funciona</a><a href="#ferramentas">Ferramentas</a><a href="#precos">Planos</a><a href="/sobre">Sobre</a></nav><div className="landing-actions"><button className="login-link" onClick={() => { setAuthView('login'); setOpen(true) }}>{hasSupabase ? 'Iniciar sessão' : 'Entrar'}</button><button className="primary" onClick={() => { if (hasSupabase) { setAuthView('signup'); setOpen(true) } else onDemo() }}>Experimentar grátis <ArrowRight size={14} /></button></div><button className="icon-btn landing-menu" onClick={() => setMenu(!menu)} aria-label={menu ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menu}><Menu /></button></header>

    <section className="landing-hero">
      <div className="landing-copy">
        <div className="landing-pill"><Sparkles size={13} /> Feito para o 7.º ao 12.º ano em Portugal</div>
        <h1>Estuda com um plano claro e uma IA que <span>explica passo a passo.</span></h1>
        <p>Assistente de estudo, resumos, tarefas, calendário e Pomodoro num só sítio. A StudyAI ensina o raciocínio em vez de dar só a resposta — para perceberes a matéria e não apenas cumprires o trabalho.</p>
        <div className="landing-buttons"><button className="primary" onClick={() => { if (hasSupabase) { setAuthView('signup'); setOpen(true) } else onDemo() }}>Experimentar grátis <ArrowRight size={15} /></button><a href="#como-funciona" className="learn-link"><span>▶</span> Ver como funciona</a></div>
        <div className="trustline"><span>Sem cartão de crédito · Português de Portugal · Dados no teu dispositivo na demonstração</span></div>
      </div>
      <div className="landing-visual"><div className="visual-glow" /><div className="mock-window"><div className="mock-top"><span /><span /><span /><small>Pré-visualização</small></div><div className="mock-content"><div className="mock-greet">Bom dia, Pedro <small>3 tarefas para esta semana</small></div><div className="mock-purple"><Sparkles /><b>Explica-me as funções quadráticas</b><small>Vamos por partes: primeiro, o que já sabes sobre parábolas?</small><div className="mock-send"><ArrowRight /></div></div><div className="mock-cards"><div><span>⏱</span><b>4h 15m</b><small>esta semana</small></div><div><span>✓</span><b>7/9</b><small>tarefas feitas</small></div></div><div className="mock-tiny-title">Próximos prazos</div><div className="mock-event"><i /> <span>Teste de Matemática · sexta</span></div><div className="mock-event"><i style={{ background: '#1e7a52' }} /> <span>Resumo de Biologia · domingo</span></div></div></div></div>
    </section>

    <div className="landing-proof"><span>UMA AJUDA EXTRA PARA</span><b>MATEMÁTICA</b><b>PORTUGUÊS</b><b>CIÊNCIAS</b><b>EXAMES</b><b>O TEU FUTURO</b></div>

    <section className="landing-section" id="como-funciona">
      <div className="section-intro"><div className="eyebrow">Como funciona</div><h2>Um passo de cada vez.<br />Sempre com o porquê.</h2><p>A StudyAI não despeja respostas. Guia-te pela matéria até conseguires resolver sozinho.</p></div>
      <div className="landing-steps">
        <article className="step-card"><span>01</span><h3>Diz o que queres aprender</h3><p>Escolhe a disciplina e escreve a dúvida, o enunciado ou cola os apontamentos da aula.</p></article>
        <article className="step-card"><span>02</span><h3>Recebe um caminho, não um atalho</h3><p>A IA divide o problema em passos, faz perguntas e explica cada parte em português europeu.</p></article>
        <article className="step-card"><span>03</span><h3>Organiza e acompanha</h3><p>Transforma o estudo em tarefas e sessões Pomodoro, e vê o progresso a crescer na semana.</p></article>
      </div>
    </section>

    <section className="landing-tools" id="ferramentas"><div><div className="eyebrow">Ferramentas</div><h2>Tudo o que precisas<br />para estudar melhor.</h2><p>Um espaço único para organizar o estudo e tirar dúvidas, sem andar a saltar entre cinco aplicações.</p><button className="primary" onClick={() => { if (hasSupabase) { setAuthView('signup'); setOpen(true) } else onDemo() }}>Abrir a StudyAI <ArrowRight size={14} /></button></div><div className="landing-tool-list"><div><span className="tool-badge purple"><Sparkles /></span><b>Assistente de IA</b><small>Explica a matéria passo a passo</small><ArrowRight /></div><div><span className="tool-badge green"><FileText /></span><b>Gerador de resumos</b><small>Apontamentos transformados em revisão</small><ArrowRight /></div><div><span className="tool-badge orange"><Timer /></span><b>Temporizador Pomodoro</b><small>Sessões de foco e estatísticas</small><ArrowRight /></div><div><span className="tool-badge blue"><BriefcaseBusiness /></span><b>Construtor de CV</b><small>O primeiro currículo, sem inventar</small><ArrowRight /></div></div></section>

    <section className="landing-section" id="seguranca">
      <div className="section-intro"><div className="eyebrow">Privacidade</div><h2>Feito com cuidado.<br />Porque são dados de menores.</h2><p>Privacidade não é um extra: é parte do produto desde o primeiro dia.</p></div>
      <div className="landing-feature-grid"><Feature icon={<ShieldCheck />} title="Dados sob controlo" text="Exporta os teus dados ou elimina a conta a qualquer momento, diretamente no perfil." color="#e6f3ec" /><Feature icon={<Users />} title="Pensado para famílias" text="O registo pede autorização do encarregado de educação para menores de idade." color="#e9edfb" /><Feature icon={<Target />} title="Sem respostas inventadas" text="A IA é instruída a não inventar factos e a admitir quando não sabe. Revê sempre com os teus materiais." color="#fff4d6" /></div>
    </section>

    <section className="landing-pricing" id="precos"><div className="eyebrow">Planos</div><h2>Começa grátis.<br />Sobe de nível quando precisares.</h2><p>Sem compromisso e sem cartão para começar.</p><div className="landing-price-cards"><div><small>StudyAI Free</small><b>0 € <i>/ para sempre</i></b><span>Assistente, resumos, tarefas, calendário, Pomodoro e CV. Limites diários para um uso pessoal.</span><button className="secondary" onClick={() => { if (hasSupabase) { setAuthView('signup'); setOpen(true) } else onDemo() }}>Começar grátis</button></div><div className="price-featured"><small>StudyAI Premium <span>EM VALIDAÇÃO</span></small><b>4,99 € <i>/ mês</i></b><span>Mais perguntas por dia, mais resumos por mês e acesso antecipado às ferramentas de exames.</span><button className="primary" onClick={() => { if (hasSupabase) { setAuthView('signup'); setOpen(true) } else onDemo() }}>Experimentar a demonstração</button></div></div><div className="landing-footnote">O plano Premium está em validação: 39,99 €/ano como alternativa. Ainda não são aceites pagamentos nesta versão.</div></section>

    <section className="landing-section" id="equipa">
      <div className="section-intro"><div className="eyebrow">Quem somos</div><h2>Um projeto de três estudantes,<br />para estudantes.</h2><p>A StudyAI nasceu num trabalho escolar de criação de empresa, com um objetivo simples: construir a ferramenta que gostaríamos de ter tido mais cedo.</p></div>
      <div className="team-grid"><div className="team-card"><b>Pedro Ramos</b><small>Produto e desenvolvimento</small></div><div className="team-card"><b>Martim</b><small>Equipa StudyAI</small></div><div className="team-card"><b>Vicente</b><small>Equipa StudyAI</small></div></div>
    </section>

    <footer className="landing-footer"><Brand /><span>© 2026 StudyAI. Aprende ao teu ritmo.</span><span><a href="/sobre">Sobre</a> · <a href="/privacy">Privacidade</a> · <a href="/terms">Termos</a></span></footer>
  </div>
}

function Feature({ icon, title, text, color }: { icon: React.ReactNode; title: string; text: string; color: string }) { return <article className="landing-feature"><div className="landing-feature-icon" style={{ background: color }}>{icon}</div><h3>{title}</h3><p>{text}</p></article> }

function Dashboard({ state, go, toggleTask, aiCount, plan, assistantReady, isLocalDemo }: { state: SavedState; go: (view: View) => void; toggleTask: (id: string) => void; aiCount:number;plan:'free'|'premium';assistantReady:boolean;isLocalDemo:boolean }) {
  const done = state.tasks.filter(t => t.done).length
  const weeklyMinutes = Object.entries(state.studyLog).filter(([date])=>date>=dayKey(new Date(Date.now()-6*86400000))).reduce((total,[,minutes])=>total+minutes,0)
  const timeLabel = weeklyMinutes>=60 ? `${Math.floor(weeklyMinutes/60)}h ${String(weeklyMinutes%60).padStart(2,'0')}m` : `${weeklyMinutes} min`
  const todayLong = new Intl.DateTimeFormat('pt-PT',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Lisbon'}).format(new Date())
  const todayShort = new Intl.DateTimeFormat('pt-PT',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Lisbon'}).format(new Date())
  return <><div className="welcome-row"><div><div className="eyebrow">{todayLong}</div><h1>Olá, {state.name} <span className="wave">👋</span></h1><p>Um passo de cada vez. Estás a construir algo bom.</p></div><div className="today"><CalendarDays /> {todayShort}</div></div>
    <section className="hero"><div className="hero-copy"><div className="hero-kicker">{assistantReady ? 'Assistente disponível' : 'O teu plano de estudo'}</div><h2>{assistantReady ? 'Uma dúvida? Vamos descobrir juntos.' : 'Começa por organizar o próximo passo.'}</h2><p>{assistantReady ? 'Pergunta o que quiseres: a IA explica passo a passo e faz-te perguntas pelo caminho. Confirma sempre as respostas com os teus materiais.' : 'Cria tarefas, planeia eventos e usa o Pomodoro. O assistente fica disponível quando as credenciais estiverem configuradas no servidor.'}</p><button onClick={() => go(assistantReady ? 'chat' : 'tasks')}>{assistantReady ? 'Experimentar o assistente' : 'Criar uma tarefa'} <ArrowRight size={14} /></button></div><div className="hero-art"><div className="orb"><Sparkles /></div><div className="float-card fc1">O teu plano de estudo</div><div className="float-card fc2">Um passo de cada vez.</div><div className="float-card fc3">✧</div></div></section>
    <div className="section-head"><h2>O teu progresso</h2><button className="sub-link" onClick={() => go('pomodoro')}>Ver estatísticas <ArrowRight /></button></div>
    <div className="stats"><Stat icon={<Clock3 />} label="Tempo de estudo" value={timeLabel} note={<>registado nos últimos 7 dias</>} color="#e9edfb" accent="#2440b3" /><Stat icon={<CheckCircle2 />} label="Tarefas concluídas" value={`${done}/${state.tasks.length}`} note={<>na tua lista atual</>} color="#e6f3ec" accent="#1e7a52" /><Stat icon={<Zap />} label="Sessões Pomodoro" value={`${state.pomodoroSessions}`} note={<>registadas neste modo</>} color="#fff4d6" accent="#9a5b00" /><Stat icon={<TrendingUp />} label="Perguntas à IA" value={assistantReady ? `${aiCount}/${plan==='premium'?100:10}` : 'Indisponível'} note={assistantReady ? (isLocalDemo ? 'demo · limite por visitante' : `usadas hoje · limite ${plan==='premium'?100:10}`) : 'requer configuração no servidor'} color="#eef0f7" accent="#4c5563" /></div>
    <div className="grid-two"><section className="panel"><div className="panel-title"><div><h3>Ritmo de estudo</h3><small>Tempo dedicado nos últimos 7 dias</small></div><span className="chart-period">Últimos 7 dias</span></div>{weeklyMinutes ? <div className="chart"><StudyChart log={state.studyLog} /></div> : <div className="empty">Ainda não há sessões registadas para mostrar.</div>}</section><section className="panel"><div className="panel-title"><div><h3>Tarefas pendentes</h3><small>Tarefas que adicionaste</small></div><button className="sub-link" onClick={() => go('calendar')}>Calendário <ArrowRight /></button></div><div className="agenda-list">{state.tasks.filter(task => !task.done).slice(0,3).map(task => <Agenda key={task.id} time={task.due} title={task.title} info={task.subject} tag="TAREFA" />)}{state.tasks.filter(task => !task.done).length === 0 && <div className="empty">Ainda não adicionaste tarefas.</div>}</div></section></div>
    <div className="lower"><section className="panel"><div className="panel-title"><div><h3>As tuas disciplinas</h3><small>Disciplinas que adicionaste ao perfil</small></div><button className="sub-link" onClick={() => go('subjects')}>Ver todas <ArrowRight /></button></div>{state.subjects.length ? state.subjects.slice(0, 3).map((subject, i) => <SubjectRow key={subject} subject={subject} messages={state.chats[subject]?.filter(message => message.role === 'user').length || 0} color={subjectColors[i % subjectColors.length]} />) : <div className="empty">Ainda não adicionaste disciplinas.</div>}</section><section className="panel"><div className="panel-title"><div><h3>Tarefas em destaque</h3><small>As tarefas da tua lista</small></div><button className="sub-link" onClick={() => go('tasks')}>Ver todas <ArrowRight /></button></div>{state.tasks.length ? state.tasks.slice(0, 3).map(task => <div className="task-row" key={task.id}><button className={`check ${task.done ? 'done' : ''}`} onClick={() => toggleTask(task.id)} aria-label={task.done ? 'Marcar como pendente' : 'Concluir tarefa'}>{task.done && <Check />}</button><div><strong style={{ textDecoration: task.done ? 'line-through' : 'none', opacity: task.done ? .55 : 1 }}>{task.title}</strong><small>{task.subject} · {task.due}</small></div></div>) : <div className="empty">As tarefas que criares aparecem aqui.</div>}</section><section className="panel"><div className="panel-title"><div><h3>Atalhos do teu espaço</h3><small>Abre as ferramentas e vê os requisitos</small></div></div><div className="quick-grid"><Quick icon={<WandSparkles />} text={assistantReady ? 'Testar resumo com IA' : 'Estado dos resumos'} color="#e9edfb" action={() => go('summaries')} /><Quick icon={<MessageCircle />} text="Falar com o assistente" color="#e6f3ec" action={() => go('chat')} /><Quick icon={<Timer />} text="Sessão Pomodoro" color="#fff4d6" action={() => go('pomodoro')} /><Quick icon={<BriefcaseBusiness />} text="Preparar o meu CV" color="#eef0f7" action={() => go('career')} /></div></section></div></>
}

function Stat({ icon, label, value, note, color, accent }: { icon: React.ReactNode; label: string; value: string; note: React.ReactNode; color: string; accent: string }) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className="stat-ico" style={{ background: color, color: accent }}>{icon}</div></div><div className="stat-val">{value}</div><div className="stat-note">{note}</div></div> }
function Agenda({ time, title, info, tag }: { time: string; title: string; info: string; tag: string }) { return <div className="agenda-row"><div className="time">{time}</div><div className="agenda-line" /><div className="agenda-info"><strong>{title}</strong><small>{info}</small></div><span className="agenda-tag">{tag}</span></div> }
function SubjectRow({ subject, messages, color }: { subject: string; messages: number; color: string }) { return <div className="subject"><div className="subject-icon" style={{ color, background: `${color}18` }}><Atom /></div><div className="subject-main"><strong>{subject}</strong><small>{messages ? `${messages} perguntas no assistente` : 'Ainda sem conversas guardadas'}</small></div></div> }
function Quick({ icon, text, color, action }: { icon: React.ReactNode; text: string; color: string; action: () => void }) { return <button className="quick" onClick={action}><span style={{ background: color }}>{icon}</span><small>{text}</small></button> }
function StudyChart({log}:{log:Record<string,number>}) { const days=[6,5,4,3,2,1,0].map(offset=>{const date=new Date(Date.now()-offset*86400000);return {key:dayKey(date),label:new Intl.DateTimeFormat('pt-PT',{weekday:'short',timeZone:'Europe/Lisbon'}).format(date),minutes:log[dayKey(date)]||0}});const max=Math.max(60,...days.map(x=>x.minutes));const points=days.map((d,i)=>({x:40+i*72,y:145-(d.minutes/max)*112,day:d}));const line=points.map(p=>`${p.x},${p.y}`).join(' ');const fill=`40,153 ${line} 472,153`;return <svg viewBox="0 0 500 180" role="img" aria-label="Gráfico do tempo de estudo nos últimos sete dias"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#8877ed" stopOpacity=".2"/><stop offset="100%" stopColor="#8877ed" stopOpacity="0"/></linearGradient></defs>{[25,65,105,145].map(y=><line key={y} x1="30" y1={y} x2="485" y2={y} className="chart-grid"/>)}<polygon className="chart-fill" points={fill}/><polyline className="chart-line" points={line}/>{points.map(p=><circle className="chart-dot" key={p.day.key} cx={p.x} cy={p.y} r="4"><title>{p.day.label}: {p.day.minutes} min</title></circle>)}{points.map(p=><text key={p.day.key} className="chart-label" x={p.x} y="174" textAnchor="middle">{p.day.label}</text>)}</svg> }

function ChatView({ state, subject, setSubject, busy, remaining, send, scrollRef, assistantReady }: { state: SavedState; subject: string; setSubject: (s: string) => void; busy: boolean; remaining: number; send: (text: string) => void; scrollRef: React.RefObject<HTMLDivElement | null>; assistantReady:boolean }) {
  const [draft, setDraft] = useState('')
  const lines = state.chats[subject] || []
  function submit(e: React.FormEvent) { e.preventDefault(); if (!draft.trim()) return; send(draft); setDraft('') }
  return <><div className="view-head"><div><div className="eyebrow">Aprender com calma, um passo de cada vez</div><h1 className="view-title">Assistente StudyAI</h1><p className="view-desc">Uma explicação de cada vez. O importante é perceberes o caminho.</p></div>{assistantReady && <span className="quota"><Zap size={12} /> {remaining} perguntas hoje</span>}</div><section className="chat-shell"><div className="chat-head"><div className="ai-avatar"><Sparkles /></div><div><strong>Assistente de estudo</strong><small><i className={assistantReady ? 'online' : ''} /> {assistantReady ? 'IA configurada' : 'Assistente indisponível de momento'}</small></div><select className="select" value={subject} onChange={e => setSubject(e.target.value)} aria-label="Escolher disciplina"><option>Geral</option>{state.subjects.map(s => <option key={s}>{s}</option>)}</select></div><div className="chat-messages" ref={scrollRef}>{lines.length===0 && <div className="empty">{assistantReady ? 'Escreve uma pergunta para começares. Podes pedir uma explicação passo a passo, um exemplo ou um plano de estudo.' : 'Ainda não há uma ligação de IA ativa para esta conta. As mensagens não serão enviadas nem respondidas com texto fictício.'}</div>}{lines.map((line,i)=><div key={i} className={`bubble ${line.role === 'user' ? 'user' : ''}`}>{line.content}<div className="bubble-meta">{line.role === 'assistant' ? 'Assistente IA' : 'Tu'} · agora</div></div>)}{busy && <div className="bubble ai-thinking"><span /><span /><span /> A pensar nos passos…</div>}</div><div className="chat-compose"><div className="suggestions">{['Explica-me este tema passo a passo.','Faz-me 3 perguntas para rever esta matéria.','Ajuda-me a criar um plano de estudo para esta semana.'].map(s=><button key={s} disabled={!assistantReady} onClick={() => send(s)}>{s.includes('Explica')?'Explica passo a passo':s.includes('perguntas')?'Faz-me perguntas':'Plano de estudo'}</button>)}</div><form className="composer" onSubmit={submit}><textarea value={draft} onChange={e => setDraft(e.target.value)} disabled={!assistantReady} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(e) } }} placeholder={assistantReady ? 'Escreve a tua pergunta… (Enter para enviar)' : 'Indisponível até configurar IA, conta online e limites'} aria-label="Escreve a tua pergunta" /><button className="send-btn" type="submit" disabled={busy||!assistantReady} aria-label="Enviar pergunta">{busy ? <LoaderCircle className="spin" /> : <Send />}</button></form><div className="hint">A IA pode cometer erros. Confirma sempre os factos importantes com os teus materiais e professores.</div></div></section></>
}

function SubjectsView({ subjects, chats, go, setSubject }: { subjects: string[]; chats:Record<string,ChatLine[]>; go: (v: View) => void; setSubject: (s: string) => void }) { return <><div className="eyebrow">O teu espaço de aprendizagem</div><h1 className="view-title">As tuas disciplinas</h1><p className="view-desc">Escolhe uma matéria para conversar com a IA e retomar uma conversa guardada.</p><div className="subject-cards">{subjects.map((s,i)=><button className="subject-large" key={s} onClick={() => { setSubject(s); go('chat') }}><div className="subject-icon" style={{ color: subjectColors[i%6], background: `${subjectColors[i%6]}18` }}><BookOpen /></div><strong>{s}</strong><small>{chats[s]?.filter(m=>m.role==='user').length||0} perguntas guardadas</small><span className="subject-card-foot">Abrir conversa <ArrowRight size={14} /></span></button>)}</div>{subjects.length===0&&<div className="panel empty">Adiciona as tuas disciplinas em Perfil e privacidade para começares.</div>}</> }

function CalendarView({ state,onAdd }: { state: SavedState;onAdd:(title:string,due:string,date:string)=>void }) { const [offset, setOffset] = useState(0);const [form,setForm]=useState(false);const [title,setTitle]=useState('');const [due,setDue]=useState(''); const days = useMemo(() => { const now = new Date(); const month = new Date(now.getFullYear(), now.getMonth()+offset,1); const first = month.getDay(); const count = new Date(month.getFullYear(),month.getMonth()+1,0).getDate(); const entries = Array.from({length:first},(_,i)=>({n:0,key:`p${i}`})).concat(Array.from({length:count},(_,i)=>({n:i+1,key:`d${i}`}))); while(entries.length%7) entries.push({n:0,key:`f${entries.length}`}); return { month, entries } }, [offset]); return <><div className="row-between"><div><div className="eyebrow">Organização escolar</div><h1 className="view-title">Calendário</h1><p className="view-desc">Um olhar tranquilo à tua semana e ao que aí vem.</p></div><button className="primary" onClick={() => setForm(!form)}>{form?'Fechar':'+'} Novo evento</button></div>{form&&<form className="panel event-form" onSubmit={e=>{e.preventDefault();if(!title.trim()||!due)return;onAdd(title.trim(),new Date(`${due}T12:00:00`).toLocaleDateString('pt-PT'),due);setTitle('');setDue('');setForm(false)}}><label className="field"><span>Nome do teste, trabalho ou evento</span><input className="input" required value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex.: Teste de Matemática"/></label><label className="field"><span>Data</span><input className="input" required type="date" value={due} onChange={e=>setDue(e.target.value)}/></label><button className="primary">Guardar evento</button></form>}<section className="panel calendar-panel"><div className="calendar-controls"><button className="icon-btn" onClick={() => setOffset(o=>o-1)}><ChevronLeft /></button><strong>{days.month.toLocaleDateString('pt-PT',{month:'long',year:'numeric'})}</strong><button className="icon-btn" onClick={() => setOffset(o=>o+1)}><ChevronRight /></button><button className="secondary" onClick={() => setOffset(0)}>Hoje</button></div><div className="calendar-grid weekdays">{['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(d=><span key={d}>{d}</span>)}</div><div className="calendar-grid">{days.entries.map(day=><div className={`calendar-day ${!day.n?'muted':''} ${day.n===new Date().getDate()&&offset===0?'today':''}`} key={day.key}>{day.n||''}{day.n > 0 && state.tasks.some(t=>t.date===`${days.month.getFullYear()}-${String(days.month.getMonth()+1).padStart(2,'0')}-${String(day.n).padStart(2,'0')}`)&&<i className="event-dot" />}</div>)}</div></section><div className="section-head"><h2>Próximos prazos</h2><span className="subtle">{state.tasks.length} tarefas</span></div><section className="panel">{state.tasks.filter(t=>!t.done).map(task=><div key={task.id} className="task-full"><div className="agenda-line" /><div className="task-content"><strong>{task.title}</strong><small>{task.subject}</small></div><span className="task-date">{task.due}</span></div>)}</section></> }

function TasksView({ tasks, draft, setDraft, add, toggle }: { tasks: Task[]; draft: string; setDraft: (v:string)=>void; add:()=>void; toggle:(id:string)=>void }) {
  const [filter,setFilter]=useState<'all'|'open'|'done'>('all')
  const visible=tasks.filter(task=>filter==='all'||(filter==='open'?!task.done:task.done))
  return <><div className="eyebrow">Organização escolar</div><h1 className="view-title">Tarefas e objetivos</h1><p className="view-desc">Divide o teu trabalho em passos pequenos. Marca cada conquista quando estiver pronta.</p><section className="panel"><form className="task-add" onSubmit={e=>{e.preventDefault();add()}}><input className="input" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="O que precisas de fazer?" aria-label="Nova tarefa"/><button className="primary"><Plus size={15}/> Adicionar</button></form><div className="task-filter"><button className={filter==='all'?'selected':''} aria-pressed={filter==='all'} onClick={()=>setFilter('all')}>Todas <span>{tasks.length}</span></button><button className={filter==='open'?'selected':''} aria-pressed={filter==='open'} onClick={()=>setFilter('open')}>Pendentes <span>{tasks.filter(t=>!t.done).length}</span></button><button className={filter==='done'?'selected':''} aria-pressed={filter==='done'} onClick={()=>setFilter('done')}>Concluídas <span>{tasks.filter(t=>t.done).length}</span></button></div>{visible.length ? visible.map(task=><div className={'task-full'} key={task.id}><button className={'check '+(task.done?'done':'')} onClick={()=>toggle(task.id)} aria-label={task.done?'Marcar como pendente':'Concluir tarefa'} aria-pressed={task.done}>{task.done&&<Check/>}</button><div className="task-content"><strong style={{textDecoration:task.done?'line-through':'none',opacity:task.done?.55:1}}>{task.title}</strong><small>{task.subject}</small></div><span className="task-date">{task.due}</span></div>):<div className="empty">{filter==='done'?'Ainda não concluíste tarefas nesta lista.':'Ainda não tens tarefas pendentes. Adiciona o primeiro passo acima.'}</div>}</section></>
}

function SummariesView({ busy,text,setText,output,generate,history,subject,setSubject,year,setYear,subjects,assistantReady }: { busy:boolean;text:string;setText:(v:string)=>void;output:string;generate:()=>void;history:string[];subject:string;setSubject:(v:string)=>void;year:string;setYear:(v:string)=>void;subjects:string[];assistantReady:boolean }) { return <><div className="eyebrow">Ferramentas de estudo</div><h1 className="view-title">Resumos</h1><p className="view-desc">Cola apontamentos para pedir à IA um resumo organizado. Revê sempre o resultado com os teus materiais.</p><div className="summary-layout"><section className="panel"><div className="panel-title"><h3>Texto para resumir</h3><small>{text.length.toLocaleString('pt-PT')} / 18 000</small></div><div className="form-grid"><div className="field"><label htmlFor="summary-subject">Disciplina</label><select id="summary-subject" className="select-input" value={subject} onChange={e=>setSubject(e.target.value)}><option>Geral</option>{subjects.map(s=><option key={s}>{s}</option>)}</select></div><div className="field"><label htmlFor="summary-year">Ano escolar</label><select id="summary-year" className="select-input" value={year} onChange={e=>setYear(e.target.value)}>{['7.º ano','8.º ano','9.º ano','10.º ano','11.º ano','12.º ano','Ensino superior'].map(s=><option key={s}>{s}</option>)}</select></div></div><textarea className="input summary-textarea" value={text} onChange={e=>setText(e.target.value)} placeholder="Cola aqui os teus apontamentos (mínimo 40 caracteres)…"/><div className="notice">{assistantReady ? 'Esta ferramenta envia o texto ao fornecedor de IA configurado quando pedes um resumo. Evita incluir dados pessoais.' : 'A geração por IA está indisponível. Este texto não será enviado nem transformado num resumo fictício. PDFs e imagens também não são suportados nesta versão.'}</div><button className="primary" disabled={!assistantReady||busy||text.trim().length<40} onClick={generate}>{busy?<LoaderCircle className="spin"/>:<WandSparkles size={14}/>} {busy?'A preparar o resumo…':assistantReady?'Criar resumo':'IA indisponível'}</button>{output&&<div className="summary-output"><h4>Resumo gerado</h4>{output}</div>}</section><section className="panel summary-help"><h3>Como estudar com um resumo</h3><div className="study-step"><span>1</span><div><b>Lê para perceber</b><small>Confirma que reconheces as ideias principais.</small></div></div><div className="study-step"><span>2</span><div><b>Fecha o texto e explica</b><small>Usa as tuas palavras para explicar cada conceito.</small></div></div><div className="study-step"><span>3</span><div><b>Testa-te</b><small>Responde às perguntas sem consultar os apontamentos.</small></div></div>{history.length>0&&<div className="history"><h4>Resumos recentes</h4>{history.slice(0,3).map((s,i)=><div key={i}><FileText size={13}/><span>Resumo {history.length-i}</span></div>)}</div>}</section></div></> }

function CareerView({ form,setForm,cv,setCv,create,download,print }: { form:{name:string;email:string;objective:string;education:string;skills:string};setForm:(v:{name:string;email:string;objective:string;education:string;skills:string})=>void;cv:string;setCv:(v:string)=>void;create:()=>void;download:()=>void;print:()=>void }) { const update=(k:keyof typeof form,v:string)=>setForm({...form,[k]:v}); return <><div className="eyebrow">Construtor de CV · o teu próximo passo</div><h1 className="view-title">O teu percurso começa aqui.</h1><p className="view-desc">Cria um primeiro rascunho de currículo com as tuas próprias informações. Este construtor não usa IA.</p><div className="career-grid"><section className="panel"><div className="panel-title"><h3>Construtor de CV</h3><span className="draft-status">RASCUNHO</span></div><div className="field"><label>Nome</label><input className="input" value={form.name} onChange={e=>update('name',e.target.value)} placeholder="O teu nome"/></div><div className="field"><label>Email de contacto</label><input className="input" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="tu@exemplo.pt"/></div><div className="field"><label>Objetivo ou área de interesse</label><textarea className="input" value={form.objective} onChange={e=>update('objective',e.target.value)} placeholder="Que tipo de oportunidade procuras?"/></div><div className="field"><label>Formação</label><textarea className="input" value={form.education} onChange={e=>update('education',e.target.value)} placeholder="Escola, ano, cursos ou formação que concluíste…"/></div><div className="field"><label>Competências que consegues demonstrar</label><textarea className="input" value={form.skills} onChange={e=>update('skills',e.target.value)} placeholder="Ex.: trabalho em equipa, Excel…"/></div><div className="notice">Confirma cada detalhe. Este construtor organiza apenas o que escreveres — não cria experiências, competências ou qualificações fictícias.</div><button className="primary" onClick={create}><WandSparkles size={14}/> Criar rascunho</button></section><section className="panel cv-preview"><div className="panel-title"><h3>Pré-visualização</h3><div className="cv-actions"><button className="secondary" onClick={download}><FileText size={13}/> .txt</button><button className="secondary" onClick={print}><FileText size={13}/> Guardar como PDF</button></div></div>{cv?<textarea aria-label="Editar CV" className="input cv-edit" value={cv} onChange={e=>setCv(e.target.value)} />:<div className="cv-empty"><div><BriefcaseBusiness/></div><b>O teu CV vai aparecer aqui</b><small>Preenche os campos e cria o primeiro rascunho.</small></div>}<div className="coming-soon"><Sparkles size={14}/> Modelos, cartas de motivação e entrevistas estão planeados para a Fase 2.</div></section></div></> }

function PremiumView() { return <><div className="premium-hero"><div className="premium-kicker"><Sparkles size={13}/> StudyAI Premium</div><h2>Subscrições ainda não disponíveis.</h2><p>O plano Premium e os respetivos recursos ainda estão em desenvolvimento. Esta página não inicia um checkout e não pode cobrar pagamentos.</p><span className="safe-pill"><ShieldCheck size={12}/> Sem pagamentos ativos</span></div><section className="panel"><h3>O que está confirmado nesta versão</h3><ul><li>O Premium não pode ser subscrito neste site.</li><li>Não há preços de venda confirmados.</li><li>PDFs, imagens, voz, flashcards, quizzes, entrevistas e relatórios avançados ainda não estão implementados.</li><li>Os limites previstos (10 perguntas por dia no Free e 100 no Premium) só podem ser aplicados depois de ativar contas e quotas no backend.</li></ul><p className="legal-note">O preço de 4,99 €/mês ou 39,99 €/ano é uma hipótese de negócio ainda por validar; não é uma oferta comercial ativa.</p></section></> }

function SettingsView({ state,user,plan,syncStatus,save,exportData,deleteAccount,onBilling }: {state:SavedState;user:User;plan:'free'|'premium';syncStatus:'local'|'saving'|'saved'|'error';save:(name:string,year:string,subjects:string[])=>void;exportData:()=>void;deleteAccount:()=>void;onBilling:()=>void}) {
  const [name,setName]=useState(state.name); const [year,setYear]=useState(state.year); const [subjects,setSubjects]=useState(state.subjects.join(', '));
  return <><div className="eyebrow">A tua conta · privacidade</div><h1 className="view-title">Perfil e privacidade</h1><p className="view-desc">Revê as tuas preferências, exporta os dados da StudyAI ou elimina a conta.</p><div className="settings-grid"><section className="panel"><div className="panel-title"><h3>Perfil de estudante</h3><span className="plan-chip">{user.real ? `Plano ${plan === 'premium' ? 'Premium' : 'Free'}` : 'Demonstração local'}</span></div><div className="field"><label>Nome</label><input className="input" value={name} onChange={e=>setName(e.target.value)} /></div>{user.real && <div className="field"><label>Email</label><input className="input" value={user.email} disabled /></div>}<div className="field"><label>Ano escolar</label><select className="select-input" value={year} onChange={e=>setYear(e.target.value)}>{['7.º ano','8.º ano','9.º ano','10.º ano','11.º ano','12.º ano','Ensino superior'].map(v=><option key={v}>{v}</option>)}</select></div><div className="field"><label>Disciplinas (separadas por vírgulas)</label><input className="input" value={subjects} onChange={e=>setSubjects(e.target.value)} /></div><button className="primary" onClick={()=>save(name,year,subjects.split(',').map(s=>s.trim()).filter(Boolean))}>Guardar perfil</button></section><section className="panel"><h3>Os teus dados</h3><p className="settings-copy">{user.real ? 'Os dados online só ficam guardados quando a aplicação confirma a sincronização.' : 'Os dados desta demonstração ficam no armazenamento local deste navegador. Não estão numa conta e não sincronizam para outros dispositivos.'}</p><p className="field-hint" role="status">{user.real ? syncStatus==='saved'?'Sincronização confirmada.':syncStatus==='saving'?'A sincronizar…':syncStatus==='error'?'Erro de sincronização; as alterações locais não estão confirmadas.':'Ainda não há sincronização online.' : 'Modo local; não há sincronização online.'}</p><button className="secondary settings-action" onClick={exportData}><FileText size={15}/> Exportar estes dados</button>{user.real && <button className="secondary settings-action" onClick={onBilling}><Zap size={15}/> Consultar subscrição</button>}<div className="privacy-card"><ShieldCheck/><div><b>Privacidade</b><small>As mensagens são enviadas ao serviço de IA apenas quando pedes uma resposta e o assistente está ativo. Não introduzas dados pessoais sensíveis.</small></div></div><div className="danger-zone"><b>{user.real ? 'Eliminar conta online' : 'Apagar demonstração local'}</b><p>{user.real ? 'Pede a eliminação da conta e dos dados associados.' : 'Apaga os dados guardados neste navegador e termina a demonstração.'}</p><button className="danger-btn" onClick={deleteAccount}>{user.real ? 'Eliminar a minha conta' : 'Apagar os meus dados locais'}</button></div></section></div><div className="minor-note">Se és menor de idade, envolve o teu encarregado de educação na utilização e em qualquer compra. A demonstração não recolhe pagamentos nem sincroniza dados.</div></>
}

function PomodoroView({ onComplete, sessions }: {onComplete:()=>void;sessions:number}) { const [running,setRunning]=useState(false);const [seconds,setSeconds]=useState(25*60);const [kind,setKind]=useState<'focus'|'break'>('focus');useEffect(()=>{if(!running)return;const timer=setInterval(()=>setSeconds(s=>{if(s<=1){clearInterval(timer);setRunning(false);if(kind==='focus')onComplete();setKind(k=>k==='focus'?'break':'focus');return kind==='focus'?5*60:25*60}return s-1}),1000);return()=>clearInterval(timer)},[running,kind,onComplete]);const reset=()=>{setRunning(false);setSeconds(kind==='focus'?25*60:5*60)};const clock=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;return <><div className="eyebrow">Tempo para ti</div><h1 className="view-title">Pomodoro</h1><p className="view-desc">Foca-te numa coisa de cada vez. Depois faz uma pausa merecida.</p><div className="pomodoro-layout"><section className="panel pomodoro"><div className="pom-tabs"><button className={kind==='focus'?'active':''} onClick={()=>{setKind('focus');setSeconds(25*60);setRunning(false)}}>Foco · 25 min</button><button className={kind==='break'?'active':''} onClick={()=>{setKind('break');setSeconds(5*60);setRunning(false)}}>Pausa · 5 min</button></div><div className="timer-ring"><div><small>{kind==='focus'?'Sessão de foco':'Pausa'}</small><strong>{clock}</strong><span>{running?'Estás a fazer um bom trabalho.':'Pronta quando estiveres.'}</span></div></div><div className="pom-actions"><button className="primary" onClick={()=>setRunning(!running)}>{running?'Pausar':'Começar'} <ArrowRight size={14}/></button><button className="secondary" onClick={reset}>Reiniciar</button></div><p>Uma sessão concluída conta para as tuas estatísticas de estudo.</p></section><section className="panel"><h3>Uma dica gentil</h3><div className="tip-card"><Lightbulb/><p>Escolhe uma tarefa pequena para esta sessão. Se a matéria parecer difícil, começa por escrever o que já sabes.</p></div><div className="pom-summary"><b>Hoje</b><span>{sessions} sessões</span><small>Continua ao teu ritmo — não há uma forma única de estudar.</small></div></section></div></> }
