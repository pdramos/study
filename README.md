# StudyAI

**A tua IA para estudar, organizar e construir o teu futuro.**

StudyAI é uma aplicação Next.js em português de Portugal para estudantes do 7.º ao 12.º ano. Junta assistente de IA, gerador de resumos, tarefas, calendário, Pomodoro e construtor de CV num só espaço.

- **Site:** https://studyai-umber.vercel.app
- **Equipa:** Pedro Ramos, Martim e Vicente
- **Contexto:** projeto nascido num trabalho escolar de criação de empresa

---

## Colaboração entre IAs

Este repositório é trabalhado por várias IAs. Antes de alterar, lê:

- **`AGENTS.md`** — regras de colaboração, contexto e comandos.
- **`docs/notas-ias.md`** — diário com o que mudou, plano, riscos e um espaço
  para refutações.

As notas são **opiniões datadas**, não ordens. Qualquer IA ou pessoa pode
discordar, desde que apresente evidência. Se a realidade do código, da base de
dados ou da produção contradizer uma nota, **ganha a realidade**: verifica,
corrige e registra a correção.

---

## Executar localmente

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Abre `http://localhost:3000`.

As contas são a porta de entrada. Sem Supabase configurado, a landing page abre mas o login e o registo mostram um aviso de configuração — não existe modo de demonstração nem dados fictícios.

---

## Ativar contas (Supabase)

1. Cria um projeto em [supabase.com](https://supabase.com).
2. Em `.env.local`, preenche:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://o-teu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=a_chave_publica
SUPABASE_SECRET_KEY=a_chave_servidor
```

`SUPABASE_SECRET_KEY` é usada apenas no servidor. Nunca a coloques numa variável `NEXT_PUBLIC_*` nem no repositório.

3. Executa `supabase/migrations/202610220001_studyai_initial_schema.sql` no SQL Editor do projeto.
4. Em **Authentication → URL Configuration**, define o site URL e os redireccionamentos:
   - `http://localhost:3000/auth/callback`
   - `https://o-teu-dominio/auth/callback`
5. Confirma que o schema `public` está exposto na Data API e que as políticas RLS e os grants da migração ficaram ativos.

Com isto, o registo, a confirmação de email, o login, a reposição de palavra-passe, a sincronização e as quotas por conta ficam ativos.

### Planos

- **Free:** 10 perguntas à IA por dia e 12 resumos por mês.
- **Premium:** perguntas e resumos sem limite.

A contagem é feita no servidor em `consume_ai_quota` e `consume_summary_quota`. O cliente não consegue alterar o plano. A ativação do Premium é manual nesta versão. Com as chaves já no `.env.local`:

```bash
npm run set-plan -- email@exemplo.pt premium
npm run set-plan -- email@exemplo.pt free
```

Também podes fazê-lo no SQL Editor:

```sql
update public.profiles
set plan = 'premium', subscription_status = 'active', updated_at = now()
where id = (select id from auth.users where email = 'email@exemplo.pt');
```

Para voltar ao Free, usa `plan = 'free'` e `subscription_status = 'inactive'`.

---

## Ativar a IA (Groq — gratuito)

1. Cria uma chave em [console.groq.com/keys](https://console.groq.com/keys).
2. Em `.env.local`:

```bash
AI_PROVIDER=groq
GROQ_API_KEY=a_tua_chave
AI_MODEL=openai/gpt-oss-20b
```

3. Reinicia o servidor.

O nível gratuito da Groq permite **30 pedidos/minuto, 1 000/dia e 200 mil tokens/dia**. Sem `GROQ_API_KEY`, o assistente devolve um erro explícito e nunca inventa uma resposta. A chave é lida só no servidor.

---

## Publicar na Vercel

1. Importa o repositório em [vercel.com/new](https://vercel.com/new).
2. Define as variáveis em **Production** (e Preview, se quiseres):
   - `AI_PROVIDER`, `GROQ_API_KEY`, `AI_MODEL`
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`
   - `NEXT_PUBLIC_APP_URL` = o domínio final
   - `STUDYAI_ADMIN_EMAILS` (opcional)
3. Faz deploy. O projeto não precisa de `vercel.json`.

Sem as três variáveis Supabase, a produção não consegue criar contas. Confirma o estado em `/api/status`: `accountConfigured` e `quotaEnforced` têm de ser `true`.

---

## Stripe em modo de teste

O backend Stripe continua disponível em `/api/billing/*`, mas a interface atual não inicia checkout. O Premium é ativado manualmente. Antes de vender subscrições, configura os produtos, o webhook e o Customer Portal, e volta a ligar um fluxo de compra revisto.

1. Define `STRIPE_SECRET_KEY` com uma chave `sk_test_...`, `STRIPE_PRICE_MONTHLY` e `STRIPE_PRICE_YEARLY`.
2. Configura o webhook para `/api/billing/webhook` com `checkout.session.completed`, `customer.subscription.updated` e `customer.subscription.deleted`.
3. Define `STRIPE_WEBHOOK_SECRET` e ativa o Customer Portal no modo de teste.
4. Testa com dados de pagamento de teste.

O backend recusa chaves Stripe que não comecem por `sk_test_`.

---

## Administração

Define `STUDYAI_ADMIN_EMAILS` com uma lista de emails separados por vírgulas. O endpoint `/api/admin/metrics` verifica a sessão e a lista no servidor. A página `/admin` não expõe métricas sem autorização e mostra apenas contagens de utilizadores e assinantes Premium.

---

## Dados e segurança

- As tabelas de utilizador têm políticas RLS por `auth.uid()`.
- O plano e o estado de assinatura não podem ser alterados pelo cliente.
- As quotas Free/Premium são verificadas no servidor e consumidas atomicamente no PostgreSQL. O Premium não consome quota.
- Exportação e eliminação da conta estão em Perfil e privacidade.
- O formulário de registo pede confirmação de autorização para menores, mas o protótipo não verifica idade nem autorização parental. **Não disponibilizar a menores comercialmente sem implementar e rever um fluxo apropriado com encarregados de educação.**
- As páginas `/privacy` e `/terms` são minutas com campos por preencher; não são documentos jurídicos prontos para publicação.
- O componente de IA ensina passo a passo, lembra que respostas podem conter erros e não apresenta exercícios gerados como exames oficiais.

---

## Verificações

```bash
npm run typecheck
npm test
npm run build
```

Os testes unitários cobrem os limites dos planos e o estado de configuração do servidor.

---

## Funcionalidades

- Landing page responsiva com tema claro/escuro.
- Registo, início de sessão, confirmação de email e reposição de palavra-passe via Supabase.
- Assistente de IA com Groq/OpenAI (passo a passo, em pt-PT) e quotas por conta.
- Gerador de resumos a partir de apontamentos, com quota mensal no Free.
- Dashboard com tempo de estudo, tarefas e progresso semanal.
- Calendário mensal, tarefas persistentes e temporizador Pomodoro.
- Construtor de CV a partir dos dados do estudante, com exportação `.txt` e impressão/PDF.
- Perfil de estudante, exportação e eliminação de dados.
- Backend preparado para Stripe de teste e painel administrativo básico.

## Ainda por desenvolver

Análise de PDFs e imagens, flashcards, mapas mentais, quizzes, simuladores e preparação de exames nacionais, voz, memória personalizada, notificações proativas, planos gerados por IA, relatórios detalhados e faturação avançada.

## Documentação de apoio

- [Plano de negócio](plano-negocio.md)
- [Guião de apresentação](pitch.md)
- [Apresentação curta](PRESENTACAO.md)
- [Sobre a StudyAI](app/sobre/page.tsx)
