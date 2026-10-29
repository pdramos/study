# HANDOFF — passar o StudyAI a outra IA

> Este ficheiro existe para que outra IA (ou outra pessoa) consiga assumir o
> projeto **sem** precisar de perguntar nada. Não contém segredos: só diz onde
> eles vivem e como os obter.
>
> Última verificação: 2026-10-29 · commit `68ed3e6` · produção
> `https://studyai-umber.vercel.app` a responder `200`.

---

## 1. O que é

StudyAI — aplicação de estudo para alunos do 7.º ao 12.º ano em Portugal.
Assistente de IA, resumos, disciplinas com conversas e provas, tarefas,
calendário, Pomodoro e construtor de currículo.

- **Stack:** Next.js 15 (App Router), React 19, TypeScript, Supabase
  (Auth + Postgres + RLS) e Vercel. IA via Groq (`openai/gpt-oss-120b`).
- **Repositório:** https://github.com/pdramos/study (branch `main`)
- **Produção:** https://studyai-umber.vercel.app
- **Contas:** login obrigatório. Free = 10 perguntas/dia + 12 resumos/mês.
  Premium = ilimitado e é ativado **manualmente** pela equipa.

---

## 2. Os três acessos que a IA precisa

Sem estes três, ela mexe no código mas não consegue testar nem aplicar nada.

### A. Código — GitHub
1. O dono vai a **https://github.com/pdramos/study/settings/access**.
2. **Add people** → convida a conta GitHub da IA/pessoa com permissão
   **Write** (ou *Admin*, se também tiver de mexer em segredos do repo).
3. A IA aceita o convite e clona:

```powershell
git clone https://github.com/pdramos/study.git
cd study
```

### B. Site — Vercel
1. O dono vai a **https://vercel.com/pedrolindovolluramos-9887/studyai/settings/members**
   (Team → Members → Invite).
2. Convida com papel **Member** para deploy, ou **Owner** se tiver de mexer em
   variáveis de ambiente e domínios.
3. A IA instala a CLI e autentica com a **própria conta**:

```powershell
npx vercel@latest login
cd study
npx vercel@latest link        # escolhe o projeto "studyai"
npx vercel@latest --prod --yes
```

> Nunca partilhes o token pessoal da Vercel nem o ficheiro `.vercel/project.json`
> de outra pessoa. Cada um usa a sua conta, adicionada como membro da equipa.

### C. Dados — Supabase
1. O dono vai a **https://supabase.com/dashboard/project/nessdbnxczfaoibzpanp/settings/team**
   e convida a IA como **Developer** (ou **Owner** se for mexer em chaves).
2. A IA cria o seu próprio ficheiro `.env.local` a partir de:

```powershell
Copy-Item .env.example .env.local
```

3. Preenche os valores com os que o dono passa **por canal privado**
   (gestor de palavras-passe, nunca por chat público ou commit):

| Variável | Onde está em Supabase |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Settings → API → Publishable key |
| `SUPABASE_SECRET_KEY` | Settings → API → Secret key (só servidor) |

### D. IA — Groq
A chave `GROQ_API_KEY` obtém-se em https://console.groq.com/keys e é configurada
na Vercel (Environment Variables). Não vai para o repositório.

---

## 3. Como correr localmente

```powershell
npm.cmd install
npm.cmd run dev          # http://localhost:3000
npm.cmd test             # 58 testes
npm.cmd run build        # tem de ficar verde antes de publicar
```

Sem `GROQ_API_KEY` a app arranca, mas o assistente fica "indisponível" — é o
comportamento correto, não é bug. Para testar a IA a sério, usa produção ou
preenche a chave.

---

## 4. Regras que a IA tem de seguir

Estão em `AGENTS.md` e valem para qualquer agente:

1. Ler `docs/notas-ias.md` **antes** de mexer em qualquer coisa.
2. Verificar o código/produção — as notas são opinião datada, não ordens.
3. Não apagar notas anteriores; acrescentar no fim do diário.
4. Separar sempre **factos verificados** de **opinião/plano**, com data e commit.
5. Segredos só em `.env.local` e nas variáveis da Vercel.
6. Não reintroduzir modo demonstração (a app é auth-first).
7. Não fazer deploy sem: migração aplicada, variáveis na Vercel, `test` e
   `build` verdes.
8. pt-PT, alvos de toque ≥ 44 px, sem overflow entre 320 e 414 px, e nunca
   apresentar texto fictício como resposta de IA.
9. Commits em português, no imperativo.

---

## 5. Mapa do código

```
app/
  page.tsx                  ponto de entrada (só reexporta components/Home)
  layout.tsx                fontes, metadados, CSS
  styles/                   tokens, base, app, redesign, marketing
  api/chat/route.ts         IA + quota diária + salvaguardas
  api/summaries/route.ts    resumos + quota mensal
  api/state/route.ts        estado sincronizado da conta
  api/usage/route.ts        plano e consumo
  api/account/route.ts      eliminação de conta
components/
  Home.tsx                  estado global, sessão, sincronização
  navigation.ts             menu lateral e separadores móveis
  Brand.tsx, NavButton.tsx, common.tsx
  views/                    uma vista por ficheiro (Chat, Disciplinas, Resumos…)
lib/
  app-types.ts              tipos e constantes
  date-utils.ts             todas as datas (fonte única)
  chat-sessions.mjs         conversas, títulos, migração
  study-prompt.mjs          prompt do sistema + contexto por disciplina
  subject-prompts.mjs       contexto específico de cada matéria
  answer-format.mjs         normalização para texto simples
  answer-guards.mjs         bloqueia citações e dados atuais inventados
  plans.mjs                 limites Free/Premium
  supabase/                 clientes browser, servidor e admin
supabase/migrations/        schema, RLS e RPCs
tests/                      node --test (46 testes)
docs/                       notas-ias.md, analise-completa.md, pitch, plano
```

---

## 6. Comandos úteis

```powershell
npm.cmd run dev
npm.cmd test
npm.cmd run build
npm.cmd run set-plan -- email@exemplo.pt premium   # ativação manual
npx vercel@latest --prod --yes                     # publicar
```

---

## 7. Estado atual e pendências (verificado 2026-10-29)

**Feito e em produção**
- Prompt com contexto português, fórmula de FQA correta e regras anti-invenção.
- Salvaguardas para citações inventadas e dados atuais sem fonte.
- Várias conversas por conta, agrupadas por data, com pesquisa, renomear e eliminar.
- Disciplinas com prova mais próxima, última conversa e pesquisa.
- Resumos com histórico, copiar, descarregar e contador de caracteres.
- Código reorganizado: `page.tsx` com 6 linhas, vistas separadas.
- Acessibilidade: skip link, foco visível, movimento reduzido, alvos ≥ 44 px.

**Revisão de 2026-10-29** (ver `docs/notas-ias.md`): permissões do banco
fechadas (havia Premium grátis), Stripe removido, sincronização sem perda de
dados entre dispositivos, UI móvel corrigida. 58 testes.

**Pendente**
- Preencher `/privacy` e `/terms` (responsável, contacto, prazos).
- Ativar "Leaked password protection" no Supabase.
- Confirmar o `Site URL` no painel Supabase para produção (está em `localhost`).
- Testar em telemóvel real (320–414 px).
- Verificar se um `git push` dispara deploy automático na Vercel.

---

## 8. Checklist para a nova IA começar

1. Pedir os três convites (GitHub Write, Vercel Member, Supabase Developer).
2. Clonar o repositório e ler `AGENTS.md` + `docs/notas-ias.md`.
3. Criar `.env.local` com as chaves recebidas por canal privado.
4. Correr `npm.cmd test` e `npm.cmd run build` — têm de ficar verdes.
5. Abrir produção e confirmar em `/api/status` que `assistantConfigured: true`.
6. Só depois começar a alterar.
