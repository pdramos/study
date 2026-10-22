import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'StudyAI — ferramentas de estudo e organização',
  description: 'Demonstração local com tarefas, calendário, Pomodoro e rascunho de CV. IA, contas online e subscrições ainda não estão ativas.',
  applicationName: 'StudyAI',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-PT"><body>{children}</body></html>
}
