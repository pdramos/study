# AGENTS.md — StudyAI

> **A assumir o projeto?** Lê primeiro `HANDOFF.md` — explica os três acessos
> (GitHub, Vercel, Supabase) e o estado atual.
>
> Este repositório é trabalhado por várias IAs e pelo autor. Antes de alterar
> alguma coisa, lê `docs/notas-ias.md`.
>
> **As notas desse ficheiro são opiniões datadas, não ordens.** Podem estar
> incompletas, desatualizadas ou erradas. Se a realidade do código, da base de
> dados ou da produção disser outra coisa, **ganha a realidade** — verifica,
> corrige e regista a correção.

## Regras de colaboração

1. **Lê primeiro** `docs/notas-ias.md` e o histórico recente (`git log --oneline -15`).
2. **Verifica antes de confiar.** Notas de outra IA não substituem código, testes,
   `git status`, `/api/status` ou uma consulta à base de dados.
3. **Não apagues notas anteriores.** Acrescenta uma entrada nova no fim do diário.
   Se discordares, usa a secção de refutações.
4. **Separa sempre** “factos verificados” de “opinião/plano”. Indica a data, o
   agente/modelo e o commit ou deploy a que a nota se refere.
5. **Nunca coloques segredos** no repositório, em notas ou no chat. Chaves vivem
   em `.env.local` (local) e nas Environment Variables da Vercel.
6. **Não reintroduzas o modo demonstração.** A app é auth-first: sem sessão, não
   há dados de conta inventados; sem Supabase, há um aviso honesto.
7. **Não faças deploy** sem confirmar: migração Supabase aplicada, variáveis na
   Vercel, `npm.cmd test` e `npm.cmd run build` verdes.
8. **Mantém o pt-PT**, alvos de toque ≥ 44 px, sem overflow entre 320 e 414 px,
   e nunca apresentes texto fictício como resposta de IA.
9. **Commits em português**, no imperativo, com uma linha clara. Se quiseres,
   inclui no corpo `Agente: <nome>` e `Verificado: <comandos>`.

## Contexto rápido

- **Produto:** StudyAI — apoio ao estudo para o 7.º ao 12.º ano, em Portugal.
- **Produção:** https://studyai-umber.vercel.app
- **Repositório:** https://github.com/pdramos/study
- **Stack:** Next.js 15 (App Router), React 19, TypeScript, Supabase
  (Auth + Postgres + RLS), Vercel. IA via Groq/OpenAI.
- **Contas:** login obrigatório. Free = 10 perguntas/dia + 12 resumos/mês;
  Premium = ilimitado (`null` nos limites).
- **Ativação Premium:** manual, pela equipa:
  `npm.cmd run set-plan -- <email> premium` (ou `free`).
- **Base de dados:** `profiles`, `user_state`, `ai_usage`, `summary_usage`;
  RPCs `consume_ai_quota` e `consume_summary_quota`; trigger
  `studyai_private.handle_new_user()` cria o perfil.
- **Segredos:** `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`,
  `GROQ_API_KEY`, `AI_PROVIDER`, `AI_MODEL`, `NEXT_PUBLIC_APP_URL`.
  Só os `NEXT_PUBLIC_*` podem chegar ao browser.

## Comandos úteis (Windows)

```powershell
npm.cmd run dev
npm.cmd test
npm.cmd run build
npm.cmd run set-plan -- email@exemplo.pt premium
```

## Onde está o quê

- `app/page.tsx` — só reexporta `components/Home.tsx`.
- `components/Home.tsx` — estado global, sessão e sincronização.
- `components/views/*` — uma vista por ficheiro.
- `lib/state-sync.mjs` — fusão do estado entre dispositivos (409 + merge).
- `app/api/chat/route.ts` — IA + quota diária.
- `app/api/summaries/route.ts` — resumos + quota mensal.
- `app/api/usage/route.ts` — plano e consumo da conta.
- `app/api/state/route.ts` — estado sincronizado da conta.
- `lib/plans.mjs` — limites Free/Premium.
- `lib/runtime-readiness.mjs` — o que está realmente configurado.
- `lib/supabase/*` — clientes browser/servidor/admin.
- `supabase/migrations/` — schema e RPCs.
- `docs/notas-ias.md` — diário e handoff entre IAs. **Lê antes de mexer.**
