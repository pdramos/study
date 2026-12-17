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
    default: 'StudyAI — AI study assistant for grades 7–12',
    template: '%s · StudyAI',
  },
  description: 'Study assistant, summaries, tasks, planner, Pomodoro focus timer and CV builder in one place. Made for students in grades 7–12.',
  applicationName: 'StudyAI',
  keywords: ['study', 'study assistant', 'AI for students', 'explanations', 'high school', 'summaries', 'school tasks'],
  authors: [{ name: 'StudyAI team' }],
  creator: 'StudyAI',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: appUrl,
    siteName: 'StudyAI',
    title: 'StudyAI — study with a clear plan and an AI that explains step by step',
    description: 'Study assistant, summaries, tasks, planner and Pomodoro focus timer in one place. For students in grades 7–12.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'StudyAI — your AI for studying',
    description: 'Study assistant, summaries, tasks, planner and Pomodoro focus timer for students in grades 7–12.',
  },
  icons: { icon: '/icon.svg' },
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${ui.variable} ${readable.variable}`}>
      <body>
        {children}
        <AccessibilityMenu />
      </body>
    </html>
  )
}
