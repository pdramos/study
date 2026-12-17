import type { Metadata } from 'next'
import { Atkinson_Hyperlegible, Bricolage_Grotesque, Instrument_Sans } from 'next/font/google'
import AccessibilityMenu from '@/components/AccessibilityMenu'
import './styles/tokens.css'
import './styles/base.css'
import './styles/app.css'
import './styles/shell.css'
import './styles/today.css'
import './styles/redesign.css'
import './styles/views/chat.css'
import './styles/views/tasks.css'
import './styles/views/focus.css'
import './styles/views/subjects.css'
import './styles/views/calendar.css'
import './styles/views/summaries.css'
import './styles/marketing.css'
import './styles/accessibility.css'

const display = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--nf-display',
  display: 'swap',
})

const ui = Instrument_Sans({
  subsets: ['latin'],
  variable: '--nf-ui',
  display: 'swap',
})

const readable = Atkinson_Hyperlegible({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--nf-readable',
  display: 'swap',
})

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: 'StudyAI — assistente de estudo com IA para o 7.º ao 12.º ano',
    template: '%s · StudyAI',
  },
  description: 'Assistente de estudo, resumos, tarefas, calendário, Pomodoro e construtor de CV num só sítio. Feito para estudantes portugueses do 7.º ao 12.º ano.',
  applicationName: 'StudyAI',
  keywords: ['estudar', 'assistente de estudo', 'IA para estudantes', 'explicações', 'secundário', 'Portugal', 'resumos', 'tarefas escolares'],
  authors: [{ name: 'Equipa StudyAI' }],
  creator: 'StudyAI',
  openGraph: {
    type: 'website',
    locale: 'pt_PT',
    url: appUrl,
    siteName: 'StudyAI',
    title: 'StudyAI — estuda com um plano claro e uma IA que explica passo a passo',
    description: 'Assistente de estudo, resumos, tarefas, calendário e Pomodoro num só sítio. Para o 7.º ao 12.º ano, em português de Portugal.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'StudyAI — a tua IA para estudar',
    description: 'Assistente de estudo, resumos, tarefas, calendário e Pomodoro para estudantes do 7.º ao 12.º ano.',
  },
  icons: { icon: '/icon.svg' },
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-PT" className={`${display.variable} ${ui.variable} ${readable.variable}`}>
      <body>
        {children}
        <AccessibilityMenu />
      </body>
    </html>
  )
}
