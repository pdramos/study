# Análise completa StudyAI — 2026-10-25

> Separação obrigatória: **Factos verificados** vs **Opinião/plano** (AGENTS.md, regra 2). Agente: DeepSeek V4.1 Flash (OpenCode). Deploy: `dpl_8VHbYTUfWxamwUSmXEWsaCqBPCi4` (`studyai-umber.vercel.app`).

---

## Estado verificado (factos)

- **Build:** `npm.cmd run build` verde (2026-10-25).
- **Testes:** `npm.cmd test` 33/33 verdes (2026-10-25).
- **Produção:** `https://studyai-umber.vercel.app` (2026-10-25, 09:47 UTC).
- **Prompt:** `study/lib/study-prompt.mjs` reescrito (contexto pt-PT, sistema educativo português, fórmula FQA, verdade reforçada, formato simples, segurança).
- **Disciplina:** `subjectPrompts.mjs` criado; `Task.subject` usado; `CalendarView` com campo disciplina; `SubjectView` mostra próxima prova.
- **Salvaguarda:** `answer-guards.mjs` (+14 testes) bloqueia citações inventadas e dados atuais inventados.
- **Documentação:** `docs/notas-ias.md` atualizado com entrada 2026-10-24 (factos verificados + opinião).
- **Segredos:** `.env.local` local; Vercel vars configuradas (AGENTS.md); `Site URL` do Supabase ainda `http://localhost:3000` (não corrigido ainda — ver abaixo).

---

## Problemas encontrados (análise visual + código)

### 1. Design/Layout (opinião + verificação)

**Factos verificados:**
- `app/styles/app.css`: `.subject-cards` usa layout simples (`button` por disciplina) sem destaque para a próxima prova; `subject-next-proof` existe no CSS? Não encontrei `.subject-next-proof` no CSS, apenas no JSX. Isso pode causar layout quebrado se a classe não tiver estilos.
- Mobile: `min-width: 320px` e `max-width: 414px` não foram testados diretamente (não há screenshot móvel), mas o grid usa `minmax` e `var(--rail-w)` que pode não ser responsivo o suficiente.
- `subject-next-proof` não tem estilos no CSS; precisa de `font-size: 11px`, `color: var(--ink-3)`, `margin-top`, etc.
- A barra lateral `.sidebar` usa `overflow-y: auto`; isso pode esconder conteúdo em telas pequenas.

**Melhorias aplicadas (factos):** Nenhuma ainda para `.subject-next-proof`. Vou adicionar estilos mínimos.

---

## Melhorias a aplicar (plano com verificação)

### P1 — Estilos `.subject-next-proof` (prioridade alta)
- Adicionar no `app/styles/app.css`: `.subject-next-proof { ... }` para que apareça corretamente no cartão.
- Verificar se não quebra o layout móvel.

### P2 — Layout responsivo (prioridade alta)
- Adicionar `@media (max-width: 414px)` para `.app`, `.subject-cards`, `.sidebar` para garantir que não há overflow e alvos de toque ≥ 44 px.
- Verificar `.nav button` (`min-height: 36px`) — está abaixo do mínimo 44 px recomendado pelo AGENTS.md para mobile. Corrigir para `min-height: 44px`.

### P3 — Prompts (prioridade alta)
- `study/lib/study-prompt.mjs`: `subjectBlock` está inserido entre `PORTUGAL_RULES` e `TRUTH_RULES`; a ordem pode ser melhorada para que o contexto da disciplina apareça depois das regras gerais. Corrigir ordem.
- `subject-prompts.mjs`: adicionar `Biologia`, `Química`, `Física`, `Inglês`, `Filosofia`, etc., já existe para a maioria. Verificar se `Geografia A` está correto (sim).
- Adicionar `temperature` no `chat/route.ts`: já está `0.2`? Verificar. Se não estiver, adicionar para garantir consistência.

### P4 — API/Route (`chat/route.ts`)
- `normalizeStudyAnswer`: verificar se está a funcionar para `guard` (sim, chama `normalizeStudyAnswer` no `route.ts` para `guard`). Confirmar.
- `buildGuardReply`: verificar se `citationGuard` e `currentDataGuard` estão a ser usados corretamente (sim, inseridos antes do AI call).

### P5 — Bugs visuais
- `.subject-cards`: os cartões podem ficar muito largos em telas pequenas se não houver `max-width`. Adicionar `max-width: 100%` e `box-sizing: border-box`.
- `.calendar-day`: `.event-dot` pode não aparecer se `t.date` estiver no formato errado. Verificar se `Task.date` é usado corretamente (sim, `CalendarView` usa `t.date`).

### P6 — Melhorias AI (prioridade alta — pedido do usuário)
- Melhorar `study/lib/study-prompt.mjs`: adicionar instruções explícitas para não apresentar números inventados em `Geografia`, `Economia`, `História`, `Biologia`; para `Matemática`, reforçar passos e verificação; para `Português`, reforçar que não inventa citações (já está na verdade); para `Física`, reforçar `v = v0 + a t` vs definição.
- Melhorar `subject-prompts.mjs`: adicionar exemplos de resposta para cada disciplina (1-2 frases) para guiar o modelo.
- Adicionar `systemPrompt` específico no `route.ts` quando `subject` é específico: usar `getSubjectPrompt` para construir um prompt adicional, não apenas `subjectBlock`.
- Melhorar a resposta de `guard`: atualmente `currentDataGuard` retorna uma resposta genérica; pode ser melhorada para ser mais útil (ex.: sugerir onde procurar).

---

Vou começar a aplicar as melhorias em ordem. Vou fazer uma edição rápida para `.subject-next-proof` no CSS e depois para os prompts.
