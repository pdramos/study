# StudyAI

**A tua IA para estudar, organizar e construir o teu futuro.**

StudyAI é uma aplicação Next.js responsiva em português de Portugal, preparada para estudantes do 7.º ao 12.º ano. O site público atual é uma demonstração local. As integrações de IA, contas online e dados na cloud só são anunciadas como configuradas quando as credenciais necessárias estão presentes no servidor.

## Executar localmente

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Sem credenciais, a aplicação permite uma **demonstração local** com dados vazios. Tarefas, eventos, Pomodoro e o rascunho de CV ficam neste navegador. Não há conta online, sincronização ou resposta de IA. As rotas de IA devolvem um erro explícito se faltar configuração; não geram texto fictício.

Para usar contas e sincronização real:

1. Cria um projeto Supabase e preenche `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY` em `.env.local`. A chave `SUPABASE_SECRET_KEY` é exclusivamente de servidor.
2. Executa `supabase/migrations/202610220001_studyai_initial_schema.sql` no SQL Editor do projeto.
3. Nas definições de Auth, configura o URL do site e o redireccionamento `http://localhost:3000/auth/callback` (mais os URLs de produção quando existirem).
4. Os projetos Supabase recentes podem exigir que `public` seja explicitamente exposto nas definições da Data API. A migração já concede apenas as permissões necessárias e ativa RLS nas tabelas; confirma também os grants e as políticas no painel.
5. Para respostas reais, configura o fornecedor de IA e a chave em `.env.local`. A chave é lida só no servidor. O assistente em produção também exige autenticação Supabase e o segredo de servidor para aplicar quotas. As mensagens enviadas ao chat ou ao gerador de resumos são transmitidas ao fornecedor escolhido para processamento.

### Opção gratuita para desenvolvimento: Groq

1. Cria uma chave própria em [console.groq.com/keys](https://console.groq.com/keys).
2. No `.env.local`, define `AI_PROVIDER=groq`, `GROQ_API_KEY` com a tua chave e `AI_MODEL=openai/gpt-oss-20b`. Confirma os modelos e limites disponíveis na tua conta Groq.
3. Reinicia o servidor com `Ctrl+C` e `npm run dev`.

O backend usa a API compatível com OpenAI da Groq. A disponibilidade gratuita, os modelos, os limites e as regras de retenção podem mudar; confirma-os na conta e documentação do fornecedor antes de usar. Usa dados de teste e não coloques dados pessoais de estudantes.

Para qualquer fornecedor, cria e guarda a chave apenas em `.env.local` ou num gestor de segredos; nunca a coloques numa variável `NEXT_PUBLIC_`, num repositório ou numa mensagem pública.

## Stripe em modo de teste

1. Cria produtos e preços de teste no Stripe e define `STRIPE_SECRET_KEY` com uma chave `sk_test_...`, `STRIPE_PRICE_MONTHLY` e `STRIPE_PRICE_YEARLY`.
2. Configura um webhook para `/api/billing/webhook` com `checkout.session.completed`, `customer.subscription.updated` e `customer.subscription.deleted`, depois define `STRIPE_WEBHOOK_SECRET`.
3. Ativa o Customer Portal no modo de teste para permitir ao cliente gerir ou cancelar a assinatura.
4. Define `NEXT_PUBLIC_APP_URL` e testa os fluxos com dados de pagamento de teste do Stripe antes de voltar a expor qualquer botão de checkout.

O backend recusa chaves Stripe que não comecem por `sk_test_`. Não introduzas credenciais de produção. O fluxo de checkout está oculto na interface atual; a página Premium informa que não há subscrições ativas.

## Administração

Define `STUDYAI_ADMIN_EMAILS` no servidor com uma lista de emails separados por vírgulas. O endpoint `/api/admin/metrics` verifica a sessão e a lista no servidor. A página `/admin` não expõe métricas sem autorização. A primeira versão mostra apenas contagens de utilizadores e assinantes Premium; não calcula receita nem inclui suporte, auditoria operacional ou gestão de contas.

## Dados e segurança

- As tabelas de utilizador têm políticas RLS por `auth.uid()`.
- O plano e estado de assinatura não podem ser alterados pelo cliente; apenas o webhook Stripe com a chave de servidor os atualiza.
- As quotas Free/Premium são verificadas no servidor e consumidas atomicamente no PostgreSQL quando a migração está aplicada e as credenciais Supabase estão configuradas.
- Exportação e eliminação da conta estão em Perfil e privacidade. A eliminação tenta cancelar uma assinatura Stripe de teste antes de remover a conta.
- O formulário de registo pede confirmação de autorização para menores, mas o protótipo não verifica idade nem autorização parental. **Não disponibilizar a menores comercialmente sem implementar e rever um fluxo apropriado com encarregados de educação.**
- As páginas `/privacy` e `/terms` são minutas com campos por preencher, não documentos jurídicos prontos para publicação. Preenche a entidade responsável, contactos, retenção, condições comerciais e acordos de tratamento antes de um lançamento público.
- O componente de IA ensina passo a passo, lembra que respostas podem conter erros e não apresenta exercícios gerados como exames oficiais.

## Verificações

```bash
npm run typecheck
npm test
npm run build
```

Os testes unitários cobrem os limites dos planos e o estado de configuração. Neste ambiente, `npm run build` não concluiu porque a imagem Node do workspace não disponibiliza o hook nativo `uv_resident_set_memory` consultado pelo Next.js; não foi possível validar o build de produção aqui. Numa instalação normal, executa `npm run build` para confirmar.

## Funcionalidades presentes no código

- Landing page da marca e experiência responsiva com tema claro/escuro.
- Registo, início de sessão, confirmação de email e reposição de palavra-passe via Supabase, quando configurado.
- Perfil de estudante, ano escolar, disciplinas, exportação e pedido de eliminação de dados online, quando configurado; perfil local na demonstração.
- Dashboard sem tarefas nem métricas de exemplo, conversas por disciplina e armazenamento local ou sincronizado conforme configuração.
- Assistente e gerador de resumos com integração Groq/OpenAI no servidor; ficam bloqueados até existirem credenciais, autenticação e controlo de quotas. A presença das credenciais não confirma que o fornecedor esteja operacional: a ligação é testada no primeiro pedido.
- Calendário mensal, eventos simples, tarefas persistentes e temporizador Pomodoro.
- Construtor de CV baseado apenas em informação fornecida pelo estudante, exportação `.txt` e impressão/guardar como PDF.
- Backend preparado para Stripe de teste; subscrições e botões de checkout estão desativados na interface.
- Painel administrativo básico protegido por lista de emails no servidor.

## Ainda por desenvolver

Análise real de PDFs e imagens, flashcards, mapas mentais, quizzes, simuladores e preparação de exames nacionais, voz, memória personalizada, notificações proativas, planos gerados por IA, relatórios detalhados, importação de ficheiros, gestão de suporte e faturação avançada. Estas capacidades devem ser lançadas por etapas, com testes, controlos de privacidade e monitorização de custos.

## Alojamento

O projeto pode ser alojado na Vercel. Importa o repositório, configura as variáveis de ambiente apenas nos âmbitos necessários, aplica a migração Supabase e adiciona os domínios de callback à autenticação. Confirma que produção continua com chaves Stripe de teste. Ativar pagamentos reais exige uma alteração deliberada do backend, validação legal/financeira e autorização explícita dos responsáveis da StudyAI.

O deploy atual ainda não tem credenciais de IA, Supabase ou quotas. Para ativar IA real em produção, configura uma chave Groq em `GROQ_API_KEY`, `AI_PROVIDER=groq`, `AI_MODEL=openai/gpt-oss-20b`, as chaves Supabase de cliente e servidor e aplica a migração SQL. Define todos os segredos no servidor Vercel; não uses `NEXT_PUBLIC_` na chave do fornecedor. Sem estes requisitos, o site mostra a demonstração local e não simula respostas de IA.

## Descrição comercial

Vê [PRESENTACAO.md](./PRESENTACAO.md) para a apresentação curta da ideia, público-alvo, proposta de valor, modelo de negócio e estado atual do produto.
