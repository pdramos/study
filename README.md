# StudyAI

**A tua IA para estudar, organizar e construir o teu futuro.**

StudyAI é uma aplicação Next.js em português de Portugal para estudantes do 7.º ao 12.º ano. Junta assistente de IA, gerador de resumos, tarefas, calendário, Pomodoro e construtor de CV num só espaço.

- **Site:** https://studyai-umber.vercel.app
- **Equipa:** Pedro Ramos, Martim e Vicente
- **Contexto:** projeto nascido num trabalho escolar de criação de empresa

---

## Executar localmente

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Abre `http://localhost:3000`.

Sem credenciais, a aplicação entra em **modo demonstração**: mostra dados de exemplo, guarda tudo neste navegador e o assistente de IA responde apenas se existir uma chave de fornecedor configurada.

---

## Ativar a IA (Groq — gratuito)

1. Cria uma chave em [console.groq.com/keys](https://console.groq.com/keys).
2. Em `.env.local`:

```bash
AI_PROVIDER=groq
GROQ_API_KEY=a_tua_chave
AI_MODEL=openai/gpt-oss-120b
```

3. Reinicia o servidor.

O modelo recomendado para explicações é `openai/gpt-oss-120b`; a versão de 20B responde mais depressa, mas pode ser menos capaz. Confirma o modelo e os limites efetivos em **Limits** na tua conta Groq: os valores variam por conta e podem mudar. Se a Vercel já tiver `AI_MODEL=openai/gpt-oss-20b`, altera também essa variável para usar o modelo novo. Sem `GROQ_API_KEY`, o assistente devolve um erro explícito.

> A chave é lida **só no servidor**. Nunca a coloques numa variável `NEXT_PUBLIC_` nem no repositório.

### Sem Supabase

O assistente funciona em modo demonstração com um limite por visitante (10 perguntas/dia e 6 resumos/mês) definido em `lib/demo-limit.ts`. Este limite é uma proteção de cortesia para o nível gratuito do fornecedor, não uma barreira de segurança: é guardado em memória e reinicia quando a instância é reciclada.

### Com Supabase (contas reais e quotas por utilizador)

1. Cria um projeto Supabase e preenche `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY`. A chave `SUPABASE_SECRET_KEY` é exclusivamente de servidor.
2. Executa `supabase/migrations/202610220001_studyai_initial_schema.sql` no SQL Editor.
3. Em Auth, configura o URL do site e o redireccionamento `http://localhost:3000/auth/callback` (e os URLs de produção).
4. Os projetos Supabase recentes podem exigir que `public` seja explicitamente exposto nas definições da Data API. A migração já concede apenas as permissões necessárias e ativa RLS; confirma também os grants e as políticas no painel.

Com Supabase configurado, as quotas passam a ser contadas por conta na base de dados (`consume_ai_quota`, `consume_summary_quota`).

---

## Publicar na Vercel

1. Importa o repositório em [vercel.com/new](https://vercel.com/new).
2. Define as variáveis de ambiente em **Production** (e Preview, se quiseres):
   - `AI_PROVIDER`, `GROQ_API_KEY`, `AI_MODEL`
   - `NEXT_PUBLIC_APP_URL` = o domínio final
   - Opcional: Supabase e Stripe
3. Faz deploy. O projeto não precisa de `vercel.json`.

---

## Stripe em modo de teste

1. Cria produtos e preços de teste no Stripe e define `STRIPE_SECRET_KEY` com uma chave `sk_test_...`, `STRIPE_PRICE_MONTHLY` e `STRIPE_PRICE_YEARLY`.
2. Configura um webhook para `/api/billing/webhook` com `checkout.session.completed`, `customer.subscription.updated` e `customer.subscription.deleted`, depois define `STRIPE_WEBHOOK_SECRET`.
3. Ativa o Customer Portal no modo de teste.
4. Define `NEXT_PUBLIC_APP_URL` e testa os fluxos com dados de pagamento de teste.

O backend recusa chaves Stripe que não comecem por `sk_test_`. O fluxo de checkout está oculto na interface atual.

---

## Administração

Define `STUDYAI_ADMIN_EMAILS` com uma lista de emails separados por vírgulas. O endpoint `/api/admin/metrics` verifica a sessão e a lista no servidor. A página `/admin` não expõe métricas sem autorização e mostra apenas contagens de utilizadores e assinantes Premium.

---

## Dados e segurança

- As tabelas de utilizador têm políticas RLS por `auth.uid()`.
- O plano e o estado de assinatura não podem ser alterados pelo cliente; apenas o webhook Stripe com a chave de servidor os atualiza.
- As quotas Free/Premium são verificadas no servidor e consumidas atomicamente no PostgreSQL.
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
- Modo demonstração sem registo, com dados de exemplo.
- Assistente de IA com Groq/OpenAI (explicações adaptadas ao ano em pt-PT) e limites por plano ou por visitante; respostas reais exigem credenciais válidas.
- Gerador de resumos a partir de apontamentos.
- Dashboard com tempo de estudo, tarefas e progresso semanal.
- Calendário com seleção de dia, tarefas com remoção e temporizador Pomodoro que acompanha o relógio após o separador ficar em segundo plano.
- Construtor de CV estruturado a partir dos dados do estudante, pré-visualização A4, exportação `.txt` e impressão/guardar como PDF. Não usa IA para inventar dados.
- Registo, início de sessão, confirmação de email e reposição de palavra-passe via Supabase, quando configurado.
- Perfil de estudante, exportação e eliminação de dados.
- Backend preparado para Stripe de teste e painel administrativo básico.

## Ainda por desenvolver

Análise de PDFs e imagens, flashcards, mapas mentais, quizzes, simuladores e preparação de exames nacionais, voz, memória personalizada, notificações proativas, planos gerados por IA, relatórios detalhados e faturação avançada.

## Documentação de apoio

- [Plano de negócio](docs/plano-negocio.md)
- [Guião de apresentação](docs/pitch.md)
- [Apresentação curta](PRESENTACAO.md)
- [Sobre a StudyAI](app/sobre/page.tsx)
