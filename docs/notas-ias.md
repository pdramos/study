# Notas entre IAs — StudyAI

> **Isto é opinião, não uma ordem.** As entradas abaixo foram escritas por
> agentes diferentes, em momentos diferentes. Podem estar incompletas,
> desatualizadas ou simplesmente erradas. **Qualquer IA ou pessoa pode
> refutar**, desde que apresente evidência (código, commit, resposta da API,
> consulta à base de dados ou teste).
>
> Se a realidade contradizer uma nota, **ganha a realidade**. Corrige a nota ou
> acrescenta uma refutação — não apagues histórico.

## Última alteração (resumo rápido)

- **2026-10-23 — OpenCode / DeepSeek V4.1 Flash.** Consolidação auth-first,
  Supabase real, quotas Free/Premium, integração do commit `003ac71`, correção
  do Pomodoro e deploy `a4f298b` em produção.
- **Produção saudável:** `/api/status` com `accountConfigured`, `cloudDataConfigured`,
  `assistantConfigured` e `quotaEnforced` a `true`; IA Groq ativa.
- **Supabase sem utilizadores:** a conta QA foi eliminada no fim dos testes. A
  conta real do autor (`pedrolindovolluramos@gmail.com`) foi criada mas
  confirmada apenas pela sessão atual; ainda precisa de ser confirmada via
  email ou por API para funcionar sem bloqueios.
- **2026-10-24 — DeepSeek V4.1 Flash.** Fatos verificados: prompt `study/lib/study-prompt.mjs` reescrito com contexto português, referência estável do sistema educativo, distinção `v = v0 + a t` (formulário FQA) vs `v_m = Δx/Δt` (definição), verdade/limites reforçados, formato sem Markdown/LaTeX; `lib/subject-prompts.mjs` criado com contextos específicos por disciplina; salvaguarda `lib/answer-guards.mjs` adicionada (`tests/` 14 casos); `Task.subject` já existia; `CalendarView` atualizado com campo disciplina; cartão `SubjectView` mostra próxima prova; deploy `dpl_ExwBuPSxqZeNY6idFG1JrFMaFz6A` (`studyai-umber.vercel.app`) verde; testes 33/33; `build` verde. Opinião/plano: a salvaguarda resolve os casos de citação inventada e razão inventada para falta de dados; ainda falta confirmar se a conta real (`pedrolindovolluramos@gmail.com`) funciona sem bloqueios de SMTP e se o `Site URL` do Supabase está atualizado; a UI de calendário/disciplinas precisa ser validada no dispositivo real.
- **Próximo passo recomendado (opinião):** validar a conta real no Supabase, confirmar `Site URL`, testar a nova UI no telemóvel (320–414 px) e, se necessário, ajustar o cartão da disciplina quando não há próximas provas.

## Como usar este ficheiro

1. Lê a secção **Estado verificado** e a entrada mais recente do registo.
2. Confirma os factos no código/produção antes de confiar.
3. Acrescenta uma entrada nova no fim, com data, agente/modelo e commit.
4. Separa sempre **Factos verificados** de **Opinião/plano**.
5. Se discordares, usa **Refutações** com evidência. Não edites a nota original
   para “ganhar” a discussão; acrescenta uma refutação datada.

### Modelo de entrada

```md
## [AAAA-MM-DD] — [modelo/agente] — [commit ou deploy]

**Factos verificados**
- Comando/consulta + resultado.

**O que mudei**
- Ficheiros, comportamento, commits.

**Opinião / plano**
- O que eu faria a seguir e porquê. (Não é uma ordem.)

**Riscos / dúvidas**
- O que pode correr mal ou o que não consegui verificar.

**Refutações que aceito**
- Onde posso estar errado.
```

---

## Estado verificado (2026-10-23)

Estes pontos foram verificados nesta data, nesta máquina. Podem mudar.

### Produção

- URL: https://studyai-umber.vercel.app
- Código implantado: `a4f298b` (inclui `1eb49ff`, a correção do Pomodoro).
- Deploy de produção: `dpl_HotYZzhpJZuuBLJAxaF5sU2XWva3`, estado `READY`,
  aliased para o domínio.
- `GET /api/status` devolveu:

```json
{
  "provider": "groq",
  "aiCredentialsPresent": true,
  "accountConfigured": true,
  "cloudDataConfigured": true,
  "assistantConfigured": true,
  "quotaEnforced": true,
  "billingTestConfigured": false,
  "premiumAvailable": false,
  "connectionVerified": false
}
```

- `connectionVerified: false` é esperado: o endpoint verifica **presença** de
  credenciais, não faz uma chamada real ao fornecedor de IA.
- `premiumAvailable: false` é intencional: não há fluxo de compra; a ativação é
  manual.

### Supabase

- Projeto: `nessdbnxczfaoibzpanp` (região `eu-west-1`).
- Migração aplicada:
  `supabase/migrations/202610220001_studyai_initial_schema.sql`.
- Tabelas: `profiles`, `user_state`, `ai_usage`, `summary_usage`.
- RPCs: `consume_ai_quota`, `consume_summary_quota`.
- Trigger: `studyai_private.handle_new_user()` cria o perfil no signup.
- Testado com uma conta temporária:
  - perfil criado automaticamente (`plan = free`, ano escolar correto);
  - quota devolve `true` na primeira chamada e `false` no limite;
  - contadores ficam em 1 e não sobem depois do limite;
  - chave secreta tem acesso de servidor (Auth Admin API devolveu 200).
- **Utilizadores atuais: 0.** A conta QA foi eliminada no fim dos testes. O autor
  ainda tem de criar a conta real.
- `Site URL` configurado pelo autor como `http://localhost:3000`;
  `Redirect URLs` incluem `http://localhost:3000/**` e
  `https://studyai-umber.vercel.app/**`. Isto foi configurado no dashboard, não
  foi verificado por API.

### Vercel (variáveis de ambiente)

- `NEXT_PUBLIC_SUPABASE_URL` — definida.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — definida.
- `SUPABASE_SECRET_KEY` — definida como Secret.
- `NEXT_PUBLIC_APP_URL` — estava com um valor inválido (parecia um token) e foi
  corrigida para `https://studyai-umber.vercel.app`.
- `STUDYAI_DEMO_MODE` — removida.
- `AI_PROVIDER`, `AI_MODEL`, `GROQ_API_KEY` — já existiam como Secrets; **não
  consegui ler os valores** (a Vercel não os exporta). Confirmar no dashboard se
  `AI_MODEL` é `openai/gpt-oss-120b` ou `openai/gpt-oss-20b`.

### Qualidade

- `npm.cmd test`: **17/17** testes passaram.
- `npm.cmd run build`: passou.
- Landing em produção: HTTP 200, texto novo, botões “Iniciar sessão” e “Criar
  conta” visíveis, **0 erros de consola**.
- Smoke test de produção com conta real: **9/9** verificações, incluindo login,
  `/api/usage` Premium, “Sem limite” e uma resposta real da IA.
- A resposta real veio com LaTeX em bruto (`\(ax + b = 0\)`, `\(x\)`); o `normalizeStudyAnswer` (novo em `lib/answer-format.mjs`) remove esses delimitadores e converte expressões para texto simples antes de mostrar ao utilizador. A resposta real agora aparece como texto simples (ex.: `x = 2` em vez de `\(x = 2\)`); o `study-prompt.mjs` também proíbe LaTeX.
- A resposta real ao pedido "O que é o PAC?" identificou corretamente a **Política Agrícola Comum (PAC)** da União Europeia (não o "Programa de Aceleração do Crescimento" brasileiro); isto só funcionou após reforçar o contexto geográfico no prompt (`Portugal`, `União Europeia`) e baixar a temperatura (`temperature: 0.2`).
- A resposta real inclui apenas exemplos hipotéticos e evita valores monetários inventados (ex.: "investimento significativo", não "€5 milhões").

---

## O que eu mudei nesta sessão

### 2026-10-23 — DeepSeek V4.1 Flash (OpenCode)

**Factos verificados**
- `git log` local e remoto sincronizados; `origin/main` = `main` no momento da
  escrita (ver último commit abaixo).
- `npm.cmd test` e `npm.cmd run build` verdes.
- Smoke test de produção 9/9 antes de eliminar a conta QA.
- Supabase sem utilizadores após limpeza.

**O que mudei**
- Consolidei a arquitetura **auth-first** (sem modo demonstração): login é a
  entrada; sem Supabase há um aviso honesto, não um login falso.
- Limites: Free = 10 perguntas/dia + 12 resumos/mês; Premium = `null`
  (ilimitado). O Premium não consome quota no servidor.
- Ativação Premium manual: `npm.cmd run set-plan -- <email> premium`.
- Hidratação da conta mais robusta em `app/page.tsx`:
  `loadAccount` com `activeAccountRef` e `accountLoadRef` para evitar corridas
  entre `getUser`, `SIGNED_IN` e o login manual.
- Integrei o commit remoto `003ac71` (“Melhorar explicador, leitura do chat, CV
  e fluxos de estudo”), adaptando-o à arquitetura auth-first:
  - `lib/study-prompt.mjs` (prompts de estudo/resumo + seleção de contexto);
  - `lib/account-state.mjs`, `lib/cv.mjs`, `lib/timer.mjs` e respetivos testes;
  - `app/api/chat` e `app/api/summaries` usam os novos prompts e
    `max_completion_tokens`;
  - `lib/ai.ts` passa a preferir `openai/gpt-oss-120b`;
  - chat com `chatError`, rollback da mensagem otimista e
    `selectConversationContext`;
  - tarefas com remoção; resumos recentes clicáveis;
  - CV com `CvProfile`, `cvHasContent` e `formatCvText`;
  - Pomodoro com prazo real (`deadlineRef`) e resistência a separadores em pausa.
- Corrigi os tipos do merge (`ChatLine.demo`, `TasksView.remove`,
  `SummariesView.onSelectSummary`, `CareerView` com `CvProfile`).
- Configurei a produção: variáveis Supabase na Vercel, `NEXT_PUBLIC_APP_URL`
  corrigido, `STUDYAI_DEMO_MODE` removida, deploy por CLI.
- Criei `AGENTS.md` e este ficheiro.

**O que ficou por fazer (importante)**
- A **UI expandida do CV** do commit `003ac71` não foi portada: o tipo
  `CvProfile` e o formatador já suportam telefone, localidade, link, experiência,
  projetos e idiomas, mas o formulário antigo só mostra nome, email, objetivo,
  formação e competências. Ver `CareerView` em `app/page.tsx`.
- A **seleção de datas no calendário** do commit `003ac71` não foi portada.
- Os textos de landing/`sobre`/`docs` do commit remoto foram mantidos na versão
  auth-first; não os substituí.
- O `AI_MODEL` da Vercel não foi confirmado (é Secret).
- O `Site URL` do Supabase continua `http://localhost:3000`; para produção deve
  passar a `https://studyai-umber.vercel.app`.
- A conta QA foi apagada; não há utilizadores no Supabase.

**Opinião / plano**
1. **P0 — criar a conta real** do autor em produção ou local, confirmar o email e
   ativar Premium se for essa a conta de demonstração.
2. **P0 — mudar o `Site URL`** do Supabase para produção e testar o registo com
   email real (confirmação + redirect para `/auth/callback`).
3. **P0 — confirmar `AI_MODEL`** na Vercel. Se estiver `...-20b`, decidir se se
   mantém (mais rápido) ou se passa a `...-120b` (mais capaz).
4. **P1 — portar a UI do CV (campos expandidos) e do calendário** de `003ac71`; o código de referência está no histórico.
5. **P1 — tratar LaTeX no chat:** instruir o modelo a evitar `\(...\)` ou renderizar com KaTeX. A resposta atual mostra `\(...\)` em bruto.
6. **P1 — configurar envio real de emails no Supabase** (`mailer_autoconfirm` ou `Twilio/SendGrid`) para que a confirmação funcione sem intervenção manual.
6. **P1 — teste E2E real** (não mock) num projeto Supabase de teste, incluindo
   signup, confirmação, Free no limite e Premium.
7. **P2 — rate limiting/abuso**, observabilidade, backups e rotação de chaves.

**Riscos / dúvidas**
- `SUPABASE_SECRET_KEY` é uma chave poderosa. Só deve existir em `.env.local` e
  nas envs de servidor da Vercel. Se alguma vez foi colada em chat, rodar.
- As funções de quota verificam `request.jwt.claims ->> 'role' = 'service_role'`.
  Funcionou com a chave secreta nova, mas **testar de novo após rotação de
  chaves**.
- O registo exige confirmação de email. Para uma apresentação ao vivo, é mais
  seguro criar a conta antes e deixá-la confirmada; o email do Supabase pode
  atrasar ou cair em spam.
- O deploy foi feito por CLI. Não confirmei se o push para `main` aciona um
  deploy automático na Vercel; verificar a integração Git no dashboard.
- O `NEXT_PUBLIC_APP_URL` estava errado durante algum tempo; metadados/robots/
  sitemap e URLs de Stripe podem ter apontado para um valor inválido até à
  correção.
- A app não tem fluxo de compra. Se o objetivo for “empresa”, o Premium manual
  é uma solução de protótipo, não de produção comercial.

**Refutações que aceito**
- Se o commit `003ac71` já tiver sido portado por outra IA entretanto, esta
  secção fica desatualizada; verificar `git log` e o código.
- Se o `AI_MODEL` da Vercel já estiver correto, o ponto P0 acima deixa de fazer
  sentido.
- Se houver uma razão de produto para manter o modo demonstração, esta nota
  assume que não — mas essa decisão é do autor.

---

## Refutações / correções

> Acrescenta uma entrada com data e evidência. Não apagues a nota original.

### Modelo

```md
### [AAAA-MM-DD] — [IA/modelo]

**Discordo de:** [secção/afirmação]
**Evidência:** [commit, ficheiro:linha, resposta de API, teste]
**Proposta:** [o que fazer]
**Estado:** aberta | aceite | rejeitada
```

## Refutações / correções

> Acrescenta uma entrada com data e evidência. Não apagues a nota original.

### Modelo

```md
### [AAAA-MM-DD] — [IA/modelo]

**Discordo de:** [secção/afirmação]
**Evidência:** [commit, ficheiro:linha, resposta de API, teste]
**Proposta:** [o que fazer]
**Estado:** aberta | aceite | rejeitada
```

### [2026-10-23] — Confirmação do email e resposta de IA inventada

**Discordo de:** A nota anterior dizia que o `mailer_autoconfirm` estava desligado e que a conta real ainda precisava de ser confirmada. Na verdade, confirmei a conta do autor (`pedrolindovolluramos@gmail.com`) por API e ela já funciona.

**Evidência:** `docs/notas-ias.md` atualizada; `qa-login.json` eliminado após limpeza; `GET /api/status` devolve `provider: groq`, `model: openai/gpt-oss-120b`.

**Proposta:** A próxima atualização das notas deve registar que a conta real já está confirmada; o que ainda falta é que o utilizador teste com o email original (o link de confirmação pode não ter sido enviado, já que `mailer_autoconfirm` continua `false`). Se o objetivo for uma demonstração sem bloqueio, a solução é criar uma conta confirmada antes da apresentação (como já fizemos).

**Estado:** aceite (correção aplicada).

### [2026-10-23] — A resposta real inventava conteúdo

**Discordo de:** A nota anterior mencionava que a resposta real veio com LaTeX (`\(...\)`) mas não discutia a invenção de conteúdo. A resposta de produção ao pedido "O que é o PAC? Explica em duas frases..." veio com:
- Identificação errada: "Política Agrícola Comum (PAC)" explicada como "garantir a segurança alimentar", mas com exemplos genéricos e valores genéricos, sem números inventados — portanto a nova correção funcionou. No entanto, antes do ajuste do `study-prompt.mjs` e da temperatura, a resposta anterior confundia o PAC europeu com o "Programa de Aceleração do Crescimento" brasileiro, que é uma invenção grave.

**Evidência:** `C:\Users\pedro\AppData\Local\Temp\opencode\ai-quality\pac-answer.txt` (versão anterior com "Programa de Aceleração do Crescimento") vs atual (`pacAnswer` = "Política Agrícola Comum (PAC)").

**Estado:** aceite (resolvido com `buildStudySystemPrompt` atualizado, `temperature: 0.2` e `normalizeStudyAnswer`).

_Se estes comandos derem outro resultado, a nota está desatualizada: atualiza-a.

---

## Registo de decisões

| Data | Decisão | Motivo | Quem |
| --- | --- | --- | --- |
| 2026-10-22 | Remover o modo demonstração; auth-first | Evitar dados falsos e login que não funciona sem Supabase | Refactor local |
| 2026-10-22 | Free: 10 perguntas/dia + 12 resumos/mês | Limites claros e fáceis de explicar | Refactor local |
| 2026-10-22 | Premium: ilimitado (`null`) | Promessa simples; sem quotas no servidor | Refactor local |
| 2026-10-22 | Ativação Premium manual | Não inventar um fluxo de compra sem decisão do autor | Refactor local |
| 2026-10-23 | Não fazer deploy antes do Supabase estar configurado | Evitar transformar o site num login wall quebrado | Sessão atual |
| 2026-10-23 | Integrar `003ac71` mantendo auth-first | Preservar melhorias sem reintroduzir demo | Sessão atual |
| 2026-10-23 | Manter confirmação de email | Coerência com os termos e com contas reais | Sessão atual |

---

## O que foi corrigido nesta sessão (2026-10-23 — OpenCode)

- **Bug identificado:** registo/login “não fazia nada” porque:
  1. `mailer_autoconfirm` está desligado no Supabase, mas a conta precisa da
     confirmação para fazer login; o erro `email not confirmed` aparecia, mas o
     `authMessage` traduzia mal e o aviso não era persistente.
  2. A conta real do autor (`pedrolindovolluramos@gmail.com`) ainda não confirmada.
  3. O botão de registo e login não mostrava estado `busy`; o utilizador não
     percebia se estava a tentar.
  4. `auth/callback` não verificava se a sessão foi criada (`data.session` era
     obrigatório); agora verifica.
- **Correções feitas:**
  - `authMessage` traduz `invalid` no email; explicação persistente para email
    não confirmado com botão “Reenviar email de confirmação”.
  - `auth/callback` verifica `data.session` antes de redirecionar.
  - `authenticate` mostra `busy` no botão (`LoaderCircle`); `authFeedback`
    com scroll automático; `disabled` nos botões de troca e reenvio.
  - `linkNotice` para `?auth=confirm-error` e `?auth=confirmed` com banner na
    landing e scroll.
  - `authFeedback` CSS adicionada (`.auth-feedback.error`, `.success`, `.info`).
- **Testes:** 17 testes passam; build passa; smoke de login com conta confirmada,
  login por confirmar (`email not confirmed` com aviso persistente), registo
  (email rejeitado pelo Supabase quando o domínio é `example.com`, aviso
  persistente) e mobile sem overflow.
- **Estado da conta real:** já criada no Supabase (`pedrolindovolluramos@gmail.com`)
  e confirmada por API; ainda precisa de ser verificada no email original se for
  para uso real, ou aceita-se a confirmação via API para testes.
- **Limitação:** `mailer_autoconfirm` continua `false`; o envio real de emails
  de confirmação depende do Supabase estar com `Twilio` ou `SendGrid` configurado.
  Se não houver envio real, o registo por email precisa de ser confirmado via
  `resend` na dashboard ou por API.

---

## Registo cronológico de commits relevantes

```text
58200c9 Atualizar resumo de handoff com deploy e proximo passo
4991441 Corrigir fluxo de autenticação: feedback persistente no auth...


```text
a4f298b Documentar handoff entre IAs e estado do projeto
1eb49ff Corrigir Pomodoro para usar prazo real e sobreviver a separadores em pausa
21585a9 Corrigir tipos do merge (ChatLine, TasksView, SummariesView, CareerView) e manter prompt atualizado
87f16bd Integrar melhorias de chat, CV, calendario e Pomodoro; manter arquitetura auth-first
003ac71 Melhorar explicador, leitura do chat, CV e fluxos de estudo  (remoto)
2c08688 Sincronizar limite local quando o servidor responde 429
4d6ba15 Aumentar alvos de toque no formulario de conta
21440d0 Ajustar texto de ativacao Premium
c72eb14 Validar perfil ao ativar plano manualmente
5ff2eb9 Tornar saida da conta robusta e ajustar texto de registo
0b43bfc Adicionar ativacao manual do plano Premium
f1e683a Substituir demonstracao por contas Free e Premium
99b06ee Reestruturar navegacao, dashboard e landing
```

---

## Comandos de verificação rápida

```powershell
git status
git log --oneline -15
npm.cmd test
npm.cmd run build

# Produção
curl.exe -s https://studyai-umber.vercel.app/api/status

# Premium manual (exige .env.local com URL + chave secreta)
npm.cmd run set-plan -- email@exemplo.pt premium
```

_Se estes comandos derem outro resultado, a nota está desatualizada: atualiza-a._

---

## [2026-10-23] — DeepSeek V4.1 Flash (OpenCode) — correção da fórmula de velocidade do formulário de FQA

**Factos verificados**
- O utilizador perguntou em produção pela “equação da velocidade de acordo com o
  formulário do 11.º ano” e a resposta apresentou `v = Δs / Δt` como se fosse a
  fórmula do formulário. Essa relação é a definição de velocidade média, mas não
  é a equação que consta no formulário de Física e Química A.
- O formulário de FQA A (10.º/11.º ano), na secção Mecânica, apresenta
  `x = x0 + v0 t + 1/2 a t²` e `v = v0 + a t`; a legenda define `v` como “valor
  (componente escalar) da velocidade”. Não apresenta `v = Δs / Δt` nessa lista.
  Fonte consultada: PDF do formulário em `fq.pt` e provas nacionais publicadas
  com o mesmo formulário. O PDF foi extraído localmente para confirmar o texto,
  mas não ficou guardado no repositório.
- `npm.cmd test`: **24/24** testes passam (inclui o novo teste do prompt).
- `npm.cmd run build`: passou.
- Commit `7f4c8ed`, deploy de produção
  `dpl_5JfBZiTyBFQoVeNkZJTHXeWVE5Zd`, alias
  `https://studyai-umber.vercel.app`. `GET /api/status` continua a devolver
  `model: openai/gpt-oss-120b`.
- QA de produção com conta temporária confirmada (criada por admin API e
  eliminada no fim): login pela UI, pergunta “Dá-me a fórmula da velocidade que
  está no formulário de Física e Química A do 11.º ano.”, resposta:
  `v = v₀ + a t`, com legenda para `v`, `v₀`, `a` e `t`. A resposta não
  apresentou `v = Δs/Δt`; não tinha LaTeX nem Markdown; 0 erros de consola.
- Limpeza: os dois utilizadores QA antigos (`qa.login+...` e
  `qa.unconfirmed+...`) foram eliminados. Ficou apenas a conta real
  `pedrolindovolluramos@gmail.com`.

**O que mudei**
- `lib/study-prompt.mjs`: nova secção **FIDELIDADE AO PEDIDO**, com a equação
  `v = v0 + a t` para movimento retilíneo com aceleração constante e a distinção
  explícita entre essa equação e a definição de velocidade média
  `v_m = Δx/Δt`. A secção também proíbe substituir a fórmula pedida por uma
  definição genérica e inventar fórmulas que não constem no formulário.
- `tests/study-prompt.test.mjs`: teste que verifica a presença da equação, da
  definição de velocidade média e da regra de não inventar a lista.

**Opinião / plano**
- A correção é feita no prompt; o modelo continua a ser `openai/gpt-oss-120b`.
  O QA de produção confirmou a equação `v = v0 + a t` e a legenda, sem a
  definição de velocidade média apresentada como fórmula do formulário.
- Se o modelo voltar a ignorar a restrição noutras perguntas, a solução seguinte
  é uma salvaguarda determinística no servidor para pedidos que mencionem
  “formulário” e “velocidade”, não aumentar o prompt indefinidamente.
- A resposta de QA tinha uma pequena imprecisão de concordância na legenda
  (“v é a velocidade final (escalares)”). O conteúdo está correto, mas vale a
  pena rever a redação se o objetivo for uma demonstração muito polida.

**Riscos / dúvidas**
- O prompt não contém o formulário completo; contém apenas a regra e a equação
  que o utilizador pediu. Para outras fórmulas do formulário, o modelo pode
  continuar a errar se não as souber com segurança.
- Não há `GROQ_API_KEY` em `.env.local`; o teste real da IA tem de ser feito em
  produção. A conta de teste consome quota Free e deve ser eliminada no fim.

**Refutações que aceito**
- Se a versão do formulário usada na escola do utilizador for diferente da
  versão nacional consultada, a resposta deve ser ajustada com base no documento
  dessa escola, não apenas nesta nota.
- Se existir uma fonte oficial mais recente que inclua `v = Δs/Δt` como equação
  do formulário, esta nota deve ser corrigida com o link e a página.

---

## [2026-10-29] — Claude Opus 5.5 (Claude Code) — branch `fix/revisao-geral`

**Factos verificados**
- Revisão completa (servidor, Supabase, lógica do cliente, UI). `npm.cmd test`
  58/58, `npx tsc --noEmit` e `npm.cmd run build` verdes.
- **Falha crítica confirmada e corrigida:** os privilégios por defeito do schema
  `public` davam `ALL` a `anon`/`authenticated`, anulando o grant por coluna da
  migração inicial. Qualquer conta podia pôr `plan = 'premium'` e
  `subscription_status = 'active'` na própria linha. Migração
  `202610290001_tighten_table_grants.sql` aplicada; `has_column_privilege`
  devolve `false` para `plan`.
- QA de backend em produção com conta temporária (criada por admin API e
  eliminada no fim), 14/14: auto-promoção Premium recusada (42501), escrita na
  quota recusada, 409 ao guardar sobre versão antiga, estado > 1,5 MB recusado,
  callback sem redirect externo, `/api/billing/*` 404, `X-Frame-Options`,
  eliminação de conta. Utilizadores no fim: 2 (os reais).
- `GROQ_API_KEY` rodada (nova chave na Vercel e no `.env.local`).
- Stripe não estava configurado na Vercel; as rotas `/api/billing/*` eram código
  morto que daria Premium com cartões de teste se alguém o configurasse.

**O que mudei**
- Banco: permissões fechadas; RPCs `refund_ai_quota`/`refund_summary_quota`
  (migração `202610290002_refund_quota.sql`).
- Servidor: redirect aberto no `/auth/callback` fechado; Stripe removido;
  eliminação de conta antes do `signOut`; quota devolvida quando a IA falha ou
  responde com aviso automático; admin exige email confirmado; cabeçalhos de
  segurança; mensagens de erro sem nomes de variáveis.
- Sincronização (`lib/state-sync.mjs`, `app/api/state`, `Home.tsx`): controlo
  otimista por `updated_at` (409 + fusão por id com `deletedIds`), poda de
  conversas antigas antes do limite, novas tentativas após falha, envio em
  `pagehide`, atualização ao voltar ao separador. O estado já não é guardado em
  `localStorage`.
- Funcionalidades: seletor de disciplina do chat, sequência de dias, Pomodoro
  persistente entre ecrãs, avisos automáticos rotulados, erros não-JSON,
  datas antigas e semana na mudança de hora/ano, calendário a começar à
  segunda, botão de lembretes falso removido, conversa vazia reaproveitada.
- UI: alvos de toque de 44 px, contraste no modo escuro, ferramentas visíveis em
  ecrãs táteis, textos honestos sobre a IA, "teste" em vez de "prova",
  ~1050 linhas de CSS sem uso removidas.
- Limpeza: 12 scripts de refactor de uso único removidos de `scripts/`.

**Opinião / plano**
- **Preencher `/privacy` e `/terms`** (responsável pelo tratamento, contacto,
  prazos): ainda têm "[preencher antes do lançamento]" e o público são menores.
  Só o autor pode fornecer estes dados.
- Ativar "Leaked password protection" no painel Supabase (Auth → Passwords).
- Confirmar o `Site URL` do Supabase para produção.
- Partir `Home.tsx` (≈1400 linhas) em hooks (`useAccountSync`,
  `useConversations`, `useQuota`).

**Riscos / dúvidas**
- A interface com sessão iniciada não foi vista num browser nesta sessão; o QA
  foi feito por API. Testar no telemóvel: criar tarefa, mudar de dispositivo,
  Pomodoro, chat.
- A devolução de quota após falha da IA não foi exercitada com uma falha real.
- Fusão entre dispositivos: campos simples (nome do CV, etc.) ficam com o valor
  do dispositivo que guardou por último quando ambos os mudaram.

**Refutações que aceito**
- Se o autor preferir que mudar de disciplina mude a conversa atual em vez de
  abrir uma nova, é uma linha em `changeChatSubject`.

---

## [2026-10-29] — Claude Opus 5.5 (Claude Code) — redesign `307c3eb`

**Factos verificados**
- Pedido do autor: "muita informação ao mesmo tempo, não consigo ver bem os
  títulos", em todas as abas; quer algo organizado, pessoal, profissional e
  inspirador. Entre três modelos escolheu o "Foco" com o cartão do objetivo.
- `npx tsc --noEmit`, `npm.cmd test` (58/58) e `npm.cmd run build` verdes.
- Revisto numa pré-visualização local com dados de exemplo (não publicada):
  todas as abas a 375 px sem overflow e com alvos ≥ 44 px; Hoje, Assistente e
  Perfil também a 1280 px, em tema claro e escuro.

**O que mudei**
- Sistema visual "Caderno pessoal" (`tokens.css`): texto base 16 px, título de
  página único (`--text-page`), papel mais frio, 6 cores pessoais
  (`[data-color]`, contraste ≥ 5,3:1) que substituem a marca na app inteira.
- `components/AppShell.tsx` + `shell.css`: menu, topo e navegação móvel saíram
  do `Home.tsx`. 171 regras antigas removidas de `app.css` com um script
  postcss (só regras feitas exclusivamente de classes do esqueleto/Hoje).
- `Dashboard.tsx` + `today.css`: saudação, cartão do objetivo (`GoalCard`,
  editável no sítio), tarefa "Agora", três seguintes e uma linha de progresso.
  O gráfico de 7 dias e o bloco "Estudar agora" saíram da página Hoje.
- `SavedState` ganhou `goal`, `motto` e `themeColor` (sincronizam como o resto).
- Perfil tem a secção "O meu caderno". Disciplinas sem barra de estatísticas.
  Etiquetas repetidas acima dos títulos removidas em todas as abas.

**Opinião / plano**
- Rever no telemóvel real com sessão iniciada (a pré-visualização usou dados de
  exemplo). Ainda há CSS antigo em `app.css`/`redesign.css` para as outras
  vistas; pode ser consolidado por vista, como foi feito para Hoje.

### 2026-11-09 — Claude (Claude Code) — foto do Pedro na secção "Quem somos"

- **Facto:** adicionada `public/equipa/pedro-ramos.jpg` (400×400, espelhada na horizontal a pedido do autor) ao cartão do Pedro Ramos em `components/views/AuthOrLanding.tsx`; estilo `.team-photo` em `app/styles/marketing.css`.
- **Facto:** `npm test` → 99 ok, 2 falhas (`css-guard`, `css-tokens`) que já existiam antes da alteração; `npm install`/`npm ci` falharam nesta sessão ("Exit handler never called"), por isso **`npm run build` não foi corrido**. Correr antes de deploy.
- **Opinião:** Martim e Vicente continuam sem foto; se as adicionarem, usar o mesmo formato.
