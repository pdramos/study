<!-- Lista de melhorias do ciclo autónomo. Gerada em 2026-11-04 por uma varredura com 6 revisores (79 achados). Cada rodada marca o item feito no docs/loop-log.md. -->

# Backlog StudyAI: ciclo autónomo de design e qualidade

## Visão

O StudyAI deve parecer um caderno pessoal e calmo, não um painel de controlo. Cada ecrã mostra uma coisa de cada vez, com o mesmo esqueleto que a página Hoje já tem: título grande, uma frase, uma ação principal, e o resto só quando faz falta. A leitura vem antes da densidade: nenhum texto abaixo de 13 px, controlos com contraste de pelo menos 3:1, alvos de 44 px, e nada a sair do ecrã entre 320 e 414 px, nos dois temas. Todas as abas falam a mesma língua, sem jargão técnico e sem fingir: "tarefa" é tudo o que tem prazo, "teste" é um tipo de tarefa, e os avisos da app nunca se confundem com respostas da IA. Depois de arrumar a casa, o produto cresce em direção a estudar melhor (Foco ligado a uma tarefa, plano de revisão, "Testa-me"), não em direção a ter mais funcionalidades.

**Convenções para todas as rodadas**
- A partir do item 1, o `next dev` usa `.next-dev`. Até lá, reinicia o dev (`npm.cmd run dev -- -p 3300`) depois de cada `npm.cmd run build`. Nas verificações no browser, abre um separador próprio e passa sempre o `tabId`.
- Quando uma rodada redesenha uma aba, os estilos dessa aba passam para `app/styles/views/<aba>.css`. As regras dessa aba em `app.css`/`redesign.css` que deixam de servir são apagadas, e o novo CSS só usa tokens (nenhum `font-size` em px abaixo de 13).
- Depois dos itens 3 e 6, usa sempre `PageHeader` e `TaskForm`.
- Qualquer mudança em `Task`, `SavedState` ou `profiles` usa só campos opcionais e passa pelos testes de `lib/state-sync.mjs` antes de publicar.
- Não cries contas. Quando um fluxo de registo não se puder testar de ponta a ponta, regista no `docs/loop-log.md` que fica por confirmar pelo autor.
- `.vercelignore` está por versionar (`git status`). Revê o conteúdo e decide se entra no próximo commit.

---

## Backlog

### 1. Página Hoje sem a "pílula" antiga e verificação fiável
- **Porquê:** é o bug mais grave e já está em produção. A regra antiga `.today` (pílula de data) em `app/styles/app.css:22-40` e `:1418-1420` aplica-se ao contentor da página Hoje e causa quatro problemas: overflow horizontal (scrollWidth de 474 px a 375 px), uma elipse branca de 760×871 a 1280 px, texto cortado por `nowrap` herdado e a seta do botão principal invisível (azul sobre azul). Três revisores confirmaram. Ao mesmo tempo, a pré-visualização em :3300 parte-se depois de cada build, porque o build e o dev partilham `.next`.
- **O que fazer:**
  1. Apagar `.today`, `.today svg` e `.today { align-self }` de `app.css`. Mantêm-se `.calendar-day.today` e `.spark .bar.today`.
  2. Renomear o contentor para `.today-page` em `Dashboard.tsx` e `today.css`, incluindo `.today .section-head`.
  3. Acrescentar a `tests/` um teste que falhe se aparecer uma regra `.today {` isolada ou se `.today-page` existir fora de `today.css`.
  4. Em `next.config.ts`, exportar uma função por fase, com `distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next'`, e acrescentar `.next-dev` a `.gitignore` e `.vercelignore`.
- **Ficheiros:** `app/styles/app.css`, `app/styles/today.css`, `components/views/Dashboard.tsx`, `next.config.ts`, `.gitignore`, `.vercelignore`, `tests/`
- **Feito quando:**
  - `document.documentElement.scrollWidth === clientWidth` a 320, 375 e 414 px, com dados de exemplo e com `&empty=1`.
  - A elipse desapareceu a 1280 px nos dois temas.
  - Um objetivo de 80 caracteres quebra linha.
  - A seta de "Começar a estudar" e o lápis do objetivo são visíveis.
  - Depois de correr `npm.cmd run build` com o dev ligado, `/dev-preview` continua a carregar CSS e JS.
- **Esforço:** S

### 2. Assistente: a caixa de escrita sempre à vista
- **Porquê:** é o centro do produto. A 375×812 o histórico abre expandido e a caixa de texto fica em y≈1014, por baixo da barra inferior. A 1280 px a barra superior aparece ao meio. O título encolhe para 23 px. Os avisos automáticos só se distinguem das respostas da IA com hover, o que contraria a regra 8 do AGENTS. Há também textos técnicos ("IA configurada · …") e plurais errados ("1 perguntas").
- **O que fazer:**
  - `.main-chat > .topbar, .main-chat > .view-head { align-self: stretch }`.
  - Retirar o override de 1.45rem do H1.
  - A ≤900 px: histórico fechado por omissão, trocado por um botão "Conversas (N)" que abre uma gaveta com o padrão do `mobile-drawer`. "Nova conversa" passa a um ícone + de 44 px no cabeçalho do chat. O `.chat-shell` ocupa o espaço restante com flex: apagar os `calc(100dvh - …)` em conflito (`app.css:610`, `redesign.css:1071`). O compositor fica sticky acima da `mobile-nav`, com `env(safe-area-inset-bottom)`.
  - Linha de estado: um ponto verde com "Pronto para ajudar".
  - Seletor de disciplina com 44 px.
  - Por baixo do compositor: "Restam 7 perguntas hoje" / "Resta 1 pergunta hoje" / "Sem limite".
  - Plural certo no histórico ("1 pergunta").
  - Placeholder "Escreve a tua pergunta…". A dica do teclado aparece só a ≥900 px, como texto de ajuda.
  - Bolha `.is-notice` com estilo próprio (borda tracejada, fundo `--accent-soft`, ícone Info) e a etiqueta "Aviso automático" sempre visível. O autor ("Tu"/"Assistente") também fica sempre visível.
  - Copiar com `aria-label` que inclui o número e o autor da mensagem, e alvo de pelo menos 32 px no computador e 44 px no telemóvel.
  - `role="log"` só à volta da lista de mensagens, sem o ecrã de boas-vindas.
- **Ficheiros:** `components/views/ChatView.tsx`, `app/styles/app.css`, `app/styles/redesign.css`, `app/styles/shell.css`
- **Feito quando:**
  - A 375×667 o campo de escrita aparece sem scroll.
  - A 1280 px a barra superior fica à direita, como nas outras abas.
  - O título tem o mesmo tamanho das outras abas.
  - Um aviso automático distingue-se de uma resposta sem passar o rato.
  - Não há "1 perguntas" em lado nenhum.
  - Sem overflow entre 320 e 414 px, nos dois temas.
- **Esforço:** M

### 3. Cabeçalho comum e largura única em todas as abas
- **Porquê:** cada aba parece de um produto diferente: ações diferentes, '+' escrito à mão, chips em sítios diferentes, larguras entre 760 e 926 px. O dono pediu "título grande, uma frase, ação principal". Há também saltos de h1 para h3.
- **O que fazer:**
  - Criar `components/PageHeader.tsx` (`title`, `desc`, `action` com ícone, `meta` opcional), estilizado em `shell.css`.
  - Apagar os `.view-head` duplicados em `app.css`/`redesign.css`.
  - Ações por aba: Assistente "Nova conversa"; Disciplinas "Editar disciplinas"; Resumos "Criar resumo" (foca o textarea); Calendário "Novo evento" (ícone Plus); Tarefas "Nova tarefa" (foca o campo); Pomodoro "Começar sessão"; Currículo "Criar rascunho"; Perfil sem ação.
  - No telemóvel, o botão fica por baixo da frase, com largura total e 48 px de altura.
  - Uma só largura de contentor, `--page-max`. A Hoje mantém `--focus-max` dentro do mesmo contentor, para todos os títulos começarem no mesmo x. O GoalCard no Perfil ocupa a largura da grelha.
  - Os títulos de painel logo abaixo do h1 passam a `<h2>`, mantendo o aspeto atual.
- **Ficheiros:** `components/PageHeader.tsx`, `components/views/*.tsx`, `app/styles/shell.css`, `app/styles/app.css`, `app/styles/redesign.css`
- **Feito quando:**
  - As 10 abas usam `PageHeader`.
  - A 1280 px todos os títulos começam no mesmo x e as margens direitas alinham, incluindo no Perfil.
  - Não há nenhum '+' em texto.
  - A árvore de títulos não salta níveis.
  - A 320 px os botões do cabeçalho não saem do ecrã.
- **Esforço:** M

### 4. Funções na Europa, ao lado da base de dados
- **Porquê:** as funções correm em iad1 (EUA) e o Supabase está em eu-west-1. Cada chamada (estado, uso, chat, resumos) atravessa o Atlântico várias vezes, com 250-290 ms de TTFB a quente. `/api/status` não guarda nada em cache.
- **O que fazer:**
  - Confirmar a região do Supabase (URL do projeto ou `docs/notas-ias.md`).
  - Criar `vercel.json` com `{ "regions": ["dub1"] }`.
  - Em `app/api/status/route.ts`, usar `Cache-Control: public, s-maxage=300, stale-while-revalidate=86400`, depois de confirmar que a resposta não depende do utilizador.
  - Medir o TTFB de `/api/status` e `/api/usage` antes e depois, e registar no log.
- **Ficheiros:** `vercel.json`, `app/api/status/route.ts`
- **Feito quando:**
  - `X-Vercel-Id` mostra `::dub1::`.
  - O TTFB a quente desce de forma mensurável (registado).
  - Login, estado, chat e resumos funcionam em produção depois do deploy.
- **Esforço:** S

### 5. Legibilidade: piso tipográfico, contraste dos controlos e foco visível
- **Porquê:** há 88 tamanhos fixos abaixo de 13 px, como "PRÓXIMO TESTE" a 10 px e o aviso "A IA pode errar" a 10,5 px. As bordas dos campos e das caixas de verificação têm contraste de 1,63:1. O halo de foco quase não se vê. Os placeholders da capa do caderno ficam abaixo de 4,5:1. O `tokens.css` anula o fallback ajustado do next/font, o que faz os títulos saltar quando a fonte carrega.
- **O que fazer:**
  - Tipografia:
    - Escala: `--text-xs` ≥ 13 px, só para etiquetas; `--text-sm` 14 px para meta; 15-16 px para texto de lista; títulos de cartão em `--text-lg`.
    - Substituir todos os `font-size` literais abaixo de 13 px em `app.css`, `redesign.css` e `marketing.css`, exceto nos `.mock-*` que têm `aria-hidden`.
    - O aviso da IA passa a `--text-sm` com `--ink-2`.
    - Os rótulos do histórico deixam de estar em maiúsculas com `letter-spacing`.
    - O h3 do Pomodoro liga-se ao token.
  - Contraste e foco:
    - Novo token `--control-border` (#7d869a no claro, #737c90 no escuro), aplicado a inputs, `.check`, `.next-check::before`, `.composer`, `.chat-search` e `.subjects-search`.
    - Foco com `outline: 2px solid var(--brand); outline-offset: 1px`.
    - Na capa do caderno: input `#00000026`, placeholder `#ffffffd9`, etiquetas `#ffffffe6`.
  - Alvos: token `--hit-min` aplicado a `.icon-btn`.
  - Fontes: next/font com `--nf-display`/`--nf-ui`, e `tokens.css` passa a usar `var(--nf-display), "Segoe UI", …`.
  - Teste `tests/css-tokens.test.mjs`: falha com `font-size` em px abaixo de 13 fora de `tokens.css` e `.mock-*`.
- **Ficheiros:** `app/styles/tokens.css`, `app/styles/base.css`, `app/styles/app.css`, `app/styles/redesign.css`, `app/styles/marketing.css`, `app/styles/today.css`, `app/layout.tsx`, `tests/`
- **Feito quando:**
  - O teste passa.
  - A família computada inclui "Bricolage Grotesque Fallback".
  - As bordas dos controlos têm pelo menos 3:1 nos dois temas.
  - Os placeholders da capa têm pelo menos 4,5:1 nas 6 cores.
  - Com o texto maior, continua a não haver overflow entre 320 e 414 px em nenhuma aba.
- **Esforço:** M

### 6. Modelo de tarefa: disciplina opcional, tipo e um só formulário
- **Porquê:** `addTask` grava sempre "Geral" e o Calendário grava "Evento". Com isso, as Disciplinas nunca mostram as tarefas criadas em Tarefas, e "Começar a estudar" envia "Evento" como disciplina à API. Tudo é chamado "Teste". Tarefas e Calendário têm formulários diferentes para o mesmo objeto.
- **O que fazer:**
  - `Task.kind?: "teste" | "exame" | "trabalho" | "tarefa"`.
  - `subject` vazio por omissão.
  - Ao ler o estado, normalizar "Geral"/"Evento" para `''`. Só muda o campo, e a fusão por id continua válida.
  - Criar `components/TaskForm.tsx`: título, disciplina em chips (`state.subjects`), tipo, e prazo com "Hoje" / "Amanhã" / "Escolher data". Usá-lo em Tarefas e no Calendário.
  - Expor em Home um `openTaskForm({ subject, kind, due })`.
  - `startStudy` trata `''` como "Geral".
  - Não mostrar etiqueta de disciplina quando ela não existe (Hoje, Tarefas, Calendário).
  - `PROOF_LABEL` só diz "Teste" quando `kind` é teste ou exame. Nos outros casos diz "Próximo prazo".
- **Ficheiros:** `lib/app-types.ts`, `components/Home.tsx`, `components/TaskForm.tsx`, `components/views/TasksView.tsx`, `components/views/CalendarView.tsx`, `components/views/Dashboard.tsx`, `components/views/SubjectsView.tsx`, `lib/state-sync.mjs`, `tests/`
- **Feito quando:**
  - Uma tarefa criada em Tarefas com a disciplina Matemática A aparece no cartão de Matemática A.
  - "Geral" e "Evento" não aparecem em nenhum ecrã.
  - Os testes de fusão passam com tarefas antigas e novas.
  - "Fazer ficha 3" já não aparece como "Teste amanhã".
- **Esforço:** M

### 7. Tarefas: uma lista organizada por "quando"
- **Porquê:** cada linha tem três botões (dois de 32 px, encostados). O resumo aparece duas vezes, uma delas colado ("4 tarefas abertas·0 atrasadas"). Os filtros quebram linha. Uma tarefa feita mostra "Atrasada 1 dia". Não se pode editar uma tarefa.
- **O que fazer:**
  - Secções com `<h2>`: Atrasadas, Hoje, Esta semana, Mais tarde, Sem prazo. As vazias não aparecem.
  - "Concluídas (N)" no fim, fechada por omissão, com "Limpar concluídas".
  - Retirar os filtros e o `head-meta`.
  - Na linha da tarefa: só a caixa de marcar (44 px, `role="checkbox"`, `aria-checked`, rótulo "Tarefa concluída: <título>") e um menu ⋯ de 44 px com "Editar" (abre o `TaskForm` preenchido) e "Eliminar".
  - `dueLabel` mostra "Feita" ou a data neutra quando `task.done`.
  - No telemóvel, o formulário fica recolhido num campo "Nova tarefa…" que se expande ao focar.
- **Ficheiros:** `components/views/TasksView.tsx`, `components/Home.tsx`, `lib/date-utils.ts`, `app/styles/views/tasks.css`, `app/styles/app.css`
- **Feito quando:**
  - Uma tarefa feita nunca diz "Atrasada".
  - Todos os alvos têm pelo menos 44 px.
  - A 320 px cada linha cabe sem botões numa linha à parte.
  - Editar o título e a data de uma tarefa funciona e sincroniza.
  - A 375 px o primeiro ecrã mostra tarefas, não só o formulário.
- **Esforço:** M

### 8. Foco (antigo Pomodoro): números certos e uma tarefa em mente
- **Porquê:** a aba mostra "Hoje 5 sessões · 50 min", porque usa o contador de sempre. Os minutos aparecem em bruto ("125 min"). O modo ativo quase não se distingue (1,08:1). O fim de uma sessão não é anunciado. "Pomodoro" é um termo pouco claro para o 7.º ano. As sessões não estão ligadas a nenhuma tarefa.
- **O que fazer:**
  - Renomear para "Foco" (rótulo e título).
  - Um só bloco "Hoje 2 sessões (50 min) · Semana 2 h 5 min · 3 dias seguidos": sessões = `Math.round(studyLog[dia]/25)`, `formatMinutes` passa para `lib/date-utils.ts` e a sequência vem da mesma fonte que a Hoje.
  - "Em que te vais focar?": seletor de tarefas pendentes, aceitando a tarefa como prop.
  - Durações de 15, 25 e 45 minutos.
  - Sessões interrompidas com 10 minutos ou mais somam os minutos reais. Hoje `Home.tsx:1180-1188` soma sempre 25.
  - Modos com `aria-pressed` e o ativo em `--brand`.
  - `notify('Sessão de foco concluída…')` no fim.
  - Tirar o `aria-label` que não bate com o texto visível.
  - Texto neutro: "Quando quiseres, começa."
  - A dica passa a uma linha por baixo dos botões.
- **Ficheiros:** `components/views/PomodoroView.tsx`, `components/Home.tsx`, `lib/date-utils.ts`, `components/navigation.ts`, `app/styles/views/focus.css`
- **Feito quando:**
  - Com os dados de exemplo, as sessões de hoje batem certo com os minutos.
  - Os minutos da semana aparecem formatados como na Hoje.
  - O leitor de ecrã anuncia o fim da sessão.
  - Escolher uma tarefa e começar funciona sem IA.
- **Esforço:** M

### 9. Hoje: uma ação que serve sempre e primeiros passos para contas novas
- **Porquê:** "Começar a estudar" abre uma conversa antiga sem contexto, o que gasta quota. Sem IA, a ação principal passa a ser só navegação. Numa conta nova, "Não tens nada pendente" soa a missão cumprida e "0 min" desanima.
- **O que fazer:**
  - No cartão "Agora": botão primário "Focar 25 min", que abre o Foco com a tarefa. Botão secundário "Pedir ajuda", só quando `assistantReady`: abre uma conversa nova da disciplina com o rascunho "Ajuda-me a preparar: <título>" preenchido e não enviado, através de um novo prop `initialDraft` no `ChatView`. "Marcar como feita" passa a botão de texto.
  - Sem tarefas, sem mensagens e sem minutos: em vez de "Agora" e da linha de progresso, mostrar "Primeiros passos", com três itens que se marcam sozinhos: escrever o objetivo, marcar o próximo teste (`TaskForm` com tipo Teste) e fazer a primeira pergunta.
  - Com 0 minutos e 0 dias seguidos, a linha de progresso diz "Faz uma sessão de 25 min para começares a tua sequência."
  - "Ver progresso" passa a "Ver o meu foco".
- **Ficheiros:** `components/views/Dashboard.tsx`, `components/GoalCard.tsx`, `components/views/ChatView.tsx`, `components/Home.tsx`, `app/styles/today.css`
- **Feito quando:**
  - Com `&empty=1` aparece a checklist e não aparece "0 min".
  - Com dados, "Focar 25 min" abre o Foco com a tarefa escolhida.
  - "Pedir ajuda" abre uma conversa nova com o rascunho e não gasta quota até o aluno enviar.
- **Esforço:** M

### 10. Disciplinas: cartões como separadores de caderno
- **Porquê:** caixas dentro de caixas, 8 botões de 36 px com 4 disciplinas, a mesma frase "Sem testes marcados…" repetida em cada cartão, e cores que mudam quando se ordena ou procura.
- **O que fazer:**
  - Helper `subjectColor(subject, subjects)` com cor estável pelo índice em `state.subjects`, usada também nos pontos de Hoje, Tarefas e Calendário.
  - Cartão: faixa na cor da disciplina e nome em `<h2>` a 20 px (`aria-labelledby` no `<article>`).
  - Uma linha simples "Próximo teste · Ficha de genética · sex, 13 nov", com âmbar só para hoje ou amanhã. Sem prazo, mostra só o nome.
  - Um botão principal que cobre o cartão (padrão stretched-link, sem botões aninhados), com "Continuar conversa de <disciplina>".
  - Um ícone de calendário de 44×44 com "Marcar teste de <disciplina>", que chama `openTaskForm({ subject, kind: 'teste' })`.
  - Grelha `repeat(auto-fill, minmax(260px, 1fr))`.
  - Procura escondida com menos de 8 disciplinas.
- **Ficheiros:** `components/views/SubjectsView.tsx`, `lib/date-utils.ts` (ou `lib/subjects.ts`), `components/views/Dashboard.tsx`, `components/views/TasksView.tsx`, `app/styles/views/subjects.css`, `app/styles/app.css`, `app/styles/redesign.css`
- **Feito quando:**
  - A 375 px cabem pelo menos 3 cartões no primeiro ecrã.
  - Todos os alvos têm pelo menos 44 px.
  - A cor de cada disciplina é a mesma em todas as abas e não muda ao marcar um teste.
  - "Marcar teste" abre o formulário já com a disciplina.
- **Esforço:** M

### 11. Resumos: primeiro escrever, depois ler
- **Porquê:** antes de existir um resumo há cerca de 150 palavras e 8 caixas no ecrã. A 375 px o botão "Criar resumo" fica abaixo da dobra. O ano repete o perfil. O resultado aparece fora de vista e os erros só passam num toast de 3 segundos.
- **O que fazer:**
  - Uma coluna: disciplina em chips ou num select compacto, e o ano lido do perfil (editável em "Opções").
  - Textarea grande e "Criar resumo" logo por baixo, sticky no telemóvel.
  - O resultado substitui o formulário no telemóvel e faz `scrollIntoView` no computador, respeitando `prefers-reduced-motion`. Ações: "Copiar", ".txt", "Novo resumo".
  - Os 3 passos de estudo só aparecem depois do resumo.
  - Retirar "Continuar a estudar".
  - Erro inline com `role="alert"`.
  - "Guardados (N)" com `aria-expanded` e `aria-controls`.
  - `notify('Resumo pronto.')`.
  - Sem mudar o formato guardado (ver "Fica para depois").
- **Ficheiros:** `components/views/SummariesView.tsx`, `components/Home.tsx`, `app/styles/views/summaries.css`, `app/styles/app.css`, `app/styles/redesign.css`
- **Feito quando:**
  - A 375×667 o botão está sempre visível.
  - Gerar um resumo deixa-o à vista sem scroll manual.
  - Um erro fica visível até nova ação.
  - O primeiro ecrã sem resumo tem um só bloco.
- **Esforço:** M

### 12. Calendário: semana por omissão e dias que se podem tocar
- **Porquê:** os dias são `<div>` com cursor de clique e não fazem nada. O dia de hoje no escuro tem contraste de 1,36:1. O botão diz "Fechar Novo evento". "Próximos prazos" repete a aba Tarefas. Os botões têm 34-36 px. Os prazos só se distinguem por cor.
- **O que fazer:**
  - Vista "Esta semana" por omissão: 7 linhas de segunda a domingo, com os testes em destaque, hoje marcado e um "+" de 44 px que abre o `TaskForm` com a data preenchida. Setas mudam de semana.
  - Controlo "Semana | Mês" de 44 px.
  - No Mês, cada dia é um `<button>` de 44 px com `aria-label="6 de novembro, 2 prazos"` e `aria-current="date"` no dia de hoje. Tocar num dia mostra as tarefas desse dia e o botão "Adicionar neste dia". Pontos na cor da disciplina, no máximo 3, depois "+N".
  - Retirar "Próximos prazos".
  - `.calendar-day.today, .calendar-day.today:not(.muted) { color: var(--accent-ink) }`.
  - Botão "Novo evento" (Plus) / "Fechar" (X) com `aria-expanded`.
  - "Hoje" e setas com 44 px.
  - Mês ou semana com `aria-live="polite"`.
  - "1 tarefa" no singular.
- **Ficheiros:** `components/views/CalendarView.tsx`, `lib/date-utils.ts`, `app/styles/views/calendar.css`, `app/styles/app.css`
- **Feito quando:**
  - O número do dia de hoje tem pelo menos 4,5:1 nos dois temas.
  - Tocar num dia mostra as tarefas desse dia.
  - O botão "+" de cada dia pré-preenche a data.
  - A 320 px a semana cabe sem scroll horizontal.
- **Esforço:** M

### 13. Navegação: de 10 entradas para 7 destinos (Agenda e Foco)
- **Porquê:** 10 itens, com Disciplinas, Resumos, Calendário e Pomodoro escondidos no "Mais" ao nível de Currículo e Premium. Tarefas e Calendário são duas abas para a mesma lista. O vocabulário muda de aba para aba ("evento", "prazo", "teste", "Concluir").
- **O que fazer:**
  - Destinos: Hoje, Assistente, Agenda (alternância "Lista | Semana | Mês" sobre `TasksView` e `CalendarView`), Foco, Disciplinas, Resumos. Perfil pelo avatar, com Plano e Currículo dentro ou num grupo "Mais" só com esses dois.
  - No telemóvel, 5 separadores: Hoje, Assistente, Agenda, Foco, Mais.
  - As vistas antigas (`tasks`, `calendar`, `pomodoro`, `premium`) continuam a abrir o sítio certo, incluindo no `dev-preview`.
  - Glossário em `lib/copy.ts` ("tarefa", "teste" como tipo, "Marcar como feita"), aplicado em todas as vistas.
- **Ficheiros:** `components/navigation.ts`, `components/AppShell.tsx`, `components/Home.tsx`, `components/views/TasksView.tsx`, `components/views/CalendarView.tsx`, `components/views/Dashboard.tsx`, `lib/copy.ts`
- **Feito quando:**
  - A 320 px a barra inferior tem 5 itens de pelo menos 44 px, sem overflow.
  - `?view=calendar` e `?view=tasks` abrem a Agenda.
  - Não aparecem "Concluir tarefa" e "evento" para o mesmo ato.
- **Esforço:** M

### 14. Esqueleto da app: avisos honestos, estado da sincronização e foco
- **Porquê:** quando a IA não está configurada, todas as abas mostram um aviso de programador ("faltam credenciais de IA…"), até Tarefas. O aviso de sincronização pede para esperar "até ver que guardou", mas não há onde ver isso. O toast é montado com o texto já lá dentro e pode não ser lido. A gaveta não prende o foco. Mudar de vista deixa o foco no `<body>` e o título do separador não muda.
- **O que fazer:**
  - Aviso da IA só no Assistente e em Resumos, com o texto "O Assistente está em pausa neste momento. Tarefas, Agenda e Foco continuam a funcionar.".
  - Indicador na topbar ("Guardado" / "A guardar…" / "Sem ligação", `aria-live="polite"`) a partir do `syncStatus`, e texto de erro alinhado com ele.
  - Toast sempre montado com `role="status"`, mudando só o texto.
  - `notify('Mensagem copiada.')`.
  - Gaveta: `inert` em `.main` e `.mobile-nav` enquanto está aberta, foco preso entre o primeiro e o último elemento e devolvido ao botão que a abriu (ou usar `<dialog>` com `showModal()`).
  - Ao mudar de vista, foco no `h1` (`tabIndex={-1}`) e `document.title = "<vista> · StudyAI"`.
  - No GoalCard, o foco volta ao botão Editar depois de Guardar ou Cancelar.
  - `scrollTo` respeita `prefers-reduced-motion`.
- **Ficheiros:** `components/AppShell.tsx`, `components/Home.tsx`, `components/GoalCard.tsx`, `components/views/ChatView.tsx`, `components/views/SummariesView.tsx`, `app/styles/shell.css`, `app/styles/base.css`
- **Feito quando:**
  - Tarefas e Foco não mostram avisos de IA.
  - O indicador muda de estado numa edição real.
  - Com o teclado, o Tab não sai da gaveta.
  - Depois de navegar, o foco está no título da vista nova.
- **Esforço:** M

### 15. Tema escuro sem clarão, a seguir o sistema
- **Porquê:** o tema só é aplicado depois da hidratação, o que dá um clarão branco. Ignora `prefers-color-scheme`. As páginas legais abrem sempre em claro. Falta `color-scheme`, por isso o ícone do campo de data e os scrollbars ficam claros. Na landing, o destaque do h1 tem cerca de 1,35:1 e o mock do objetivo cerca de 2,3:1.
- **O que fazer:**
  - `<script>` inline no `<head>` de `app/layout.tsx`, dentro de try/catch, que lê `studyai_theme` e `studyai_color` e define `dataset.theme` e `dataset.color`. Sem escolha guardada, segue `matchMedia('(prefers-color-scheme: dark)')`.
  - `suppressHydrationWarning` no `<html>`.
  - Home guarda o tema só quando há escolha manual, ouve `change` e guarda também `studyai_color`.
  - `color-scheme` em `tokens.css`.
  - Na landing: `.landing-copy h1 span` em `--accent-ink`; `.mock-goal` com `--cover`/`--cover-band` e o novo token `--on-cover`; o inline `#1e7a52` passa a `.mock-event.is-done i { background: var(--success) }`.
- **Ficheiros:** `app/layout.tsx`, `app/styles/tokens.css`, `app/styles/marketing.css`, `components/Home.tsx`, `components/views/AuthOrLanding.tsx`
- **Feito quando:**
  - Com o sistema em escuro e sem nada guardado, a app e a landing abrem em escuro sem clarão.
  - `/privacy` e `/terms` respeitam o tema.
  - O ícone do campo de data é visível no escuro.
  - O destaque do h1 tem pelo menos 4,5:1.
- **Esforço:** S

### 16. Perfil organizado em secções
- **Porquê:** as disciplinas são um campo de vírgulas que corta o texto. Há dois botões Guardar, e o nome mudado sem guardar perde-se. Não há escolha de tema. As labels não estão associadas aos campos (WCAG 1.3.1/4.1.2). A conta e os dados estão misturados.
- **O que fazer:**
  - Secções com h2: "O meu caderno" (GoalCard com `headingLevel` h3), "Sobre mim", "Aparência", "Conta", e no fim, separado, "Eliminar conta".
  - "Sobre mim": nome, ano, e disciplinas em chips removíveis (X de 44 px) com o campo "Adicionar disciplina" e sugestões por ano e curso de um novo `lib/curriculum.mjs` (3.º ciclo e cursos do secundário).
  - `getSubjectPrompt` passa a ignorar maiúsculas e acentos.
  - "Aparência": Claro / Escuro / Como o sistema (controlo de 44 px, ligado ao item 15) e as 6 cores.
  - "Conta": plano e uso, exportar, terminar sessão.
  - Labels com `htmlFor`/`useId`.
  - Gravar ao sair do campo, com "Guardado" em `aria-live`.
- **Ficheiros:** `components/views/SettingsView.tsx`, `components/GoalCard.tsx`, `lib/curriculum.mjs`, `lib/subject-prompts.mjs`, `components/Home.tsx`, `lib/app-types.ts`, `app/styles/views/settings.css`
- **Feito quando:**
  - Cada campo tem nome acessível.
  - Adicionar e remover uma disciplina reflete-se em Disciplinas e no Assistente depois de recarregar.
  - "matemática a" encontra o prompt de Matemática A.
  - A gravação em `profiles` foi testada sem perder alterações.
- **Esforço:** M

### 17. Currículo: PDF que funciona e campos que contam
- **Porquê:** "Guardar como PDF" imprime uma página em branco, porque a regra de impressão procura `.cv-sheet`, que já não existe. O download e a impressão ignoram as edições do aluno. Faltam projetos, idiomas e localidade. Há labels sem associação, "planeados para a Fase 2" (jargão interno) e exportação ativa com o CV vazio.
- **O que fazer:**
  - Renderizar `<article className="cv-sheet">` com o texto final (nome, secções com h3), visível em impressão. A edição fica num modo "Editar texto".
  - Download e impressão usam `appState.cv` quando existe.
  - Acrescentar telefone, localidade, "Projetos e atividades", "Idiomas" e "Experiência (opcional)" em secções recolhíveis, com labels associadas.
  - Exportação desativada sem rascunho.
  - Retirar "Fase 2", usar "Rascunho" e o ícone `FileText`.
  - Teste em `tests/` que falha quando uma classe usada no CSS de impressão não existe em nenhum `.tsx`.
- **Ficheiros:** `components/views/CareerView.tsx`, `components/Home.tsx`, `lib/cv.mjs`, `app/styles/views/career.css`, `app/styles/app.css`, `tests/`
- **Feito quando:**
  - A pré-visualização de impressão mostra o CV.
  - O `.txt` reflete o texto editado.
  - Os campos novos aparecem no CV.
  - O teste passa.
- **Esforço:** M

### 18. "O teu plano" em vez de Premium
- **Porquê:** dois títulos grandes seguidos, três repetições de "ativado pela equipa", nenhum caminho para pedir, e o aluno Free não vê quanto já usou. O Premium tem três entradas na app.
- **O que fazer:**
  - Passar `questionsUsed`/`summariesUsed` a partir de `aiCount`/`summaryCount`.
  - Duas barras ("Hoje: 3 de 10 perguntas", "Este mês: 2 de 12 resumos") com a hora de reinício confirmada nos RPCs `consume_*_quota`. Escrever só o que for verdade.
  - Comparação Free/Premium numa tabela, com o plano atual destacado.
  - Um parágrafo de 14 px sobre a ativação e um botão "Pedir Premium" que mostra instruções e copia o email da conta. Não inventar contactos: se não houver contacto oficial, dizê-lo.
  - Retirar o cartão-herói.
  - O `plan-note` da barra lateral passa a "Restam N perguntas hoje".
  - `lib/plans.mjs` não muda.
- **Ficheiros:** `components/views/PremiumView.tsx`, `components/Home.tsx`, `components/AppShell.tsx`, `app/styles/app.css`
- **Feito quando:**
  - Uma conta Free vê o uso correto.
  - Uma conta Premium vê "Sem limite".
  - Há um só H1 e um só parágrafo sobre a ativação.
  - Os testes de limites passam.
- **Esforço:** S

### 19. Landing curta e honesta
- **Porquê:**
  - Seis secções com o mesmo molde, "Como funciona" e "Ferramentas" repetidos, e 4 CTAs iguais.
  - A secção Ferramentas está 17 px desalinhada.
  - "Sem cartão" sugere pagamentos futuros e contradiz os Termos.
  - A autoria tem quatro versões ("três estudantes", "um estudante", "produto real") e o placeholder "Equipa StudyAI".
  - A barra de topo é estreita, o logótipo está desalinhado, os alvos têm 20 px em tablet e a barra fixa tapa as âncoras.
- **O que fazer:**
  - Quatro blocos:
    1. Hero com "Projeto escolar · grátis".
    2. "Como é por dentro": três painéis (objetivo na capa com as 6 cores; Agora e A seguir; só a interface do Assistente, sem texto inventado como resposta).
    3. "Honesto contigo": privacidade, "a IA pode errar", projeto escolar.
    4. Planos, com "É grátis. É um projeto escolar." e o CTA final de 48 px.
  - Apagar "Sem cartão" e a nota de rodapé.
  - Retirar os `<br />` e usar `text-wrap: balance`.
  - Criar `lib/project-info.ts` (`TEAM` com os nomes já públicos, sem inventar papéis, e `PROJECT_NOTE`) e usá-lo na landing, no Sobre, na Privacidade e nos Termos. Retirar "produto real".
  - Cabeçalho sticky com largura total e borda, `.landing-nav .brand { padding: 0 }`, 44 px em todas as larguras, `scroll-margin-top`, e Escape fecha o menu e devolve o foco.
- **Ficheiros:** `components/views/AuthOrLanding.tsx`, `app/styles/marketing.css`, `app/styles/shell.css`, `lib/project-info.ts`, `app/sobre/page.tsx`, `app/privacy/page.tsx`, `app/terms/page.tsx`
- **Feito quando:**
  - Há um CTA no hero e outro nos Planos.
  - Não aparece "Sem cartão" nem "subscrição".
  - A autoria é igual nas 4 páginas.
  - Todos os títulos de secção alinham a 1280 px.
  - Os alvos da barra têm pelo menos 44 px a 834 px.
  - Sem overflow a 320 px.
- **Esforço:** L

### 20. Entrar e Criar conta com endereço próprio e menos campos
- **Porquê:** o formulário abre a meio da página, sem gestão de foco. O Voltar do browser sai do site. O ano vem pré-escolhido no 11.º. As disciplinas são texto livre. A regra da palavra-passe só existe no placeholder. No telemóvel o ecrã não tem marca nem h1.
- **O que fazer:**
  - Rotas `app/entrar/page.tsx` e `app/registo/page.tsx`, com metadata própria e um `AuthForm` extraído.
  - Hook `useAuthActions` com `authenticate`/`recoverPassword`/`resendConfirmation`. Depois de `SIGNED_IN`, `router.replace('/')`.
  - CTAs com `<Link>`.
  - Callback para `/entrar?auth=confirmed`, mantendo a validação segura de redirect (commit d28292d).
  - Registo com Nome, Ano (`select required` com "Escolhe o teu ano"), disciplinas opcionais em chips de `lib/curriculum.mjs`, Email e Palavra-passe com a dica visível "Pelo menos 8 caracteres" (`aria-describedby`) e um botão "Mostrar" de 44 px.
  - Caixas de verificação mais curtas, em `.auth-check`. Continuam obrigatórias (`terms` e `guardian`).
  - "Vais receber um email para confirmar a conta." antes do botão.
  - `<Brand />` e `<h1>` no telemóvel, dentro de `<main>`.
- **Ficheiros:** `components/views/AuthOrLanding.tsx`, `components/Home.tsx`, `app/entrar/page.tsx`, `app/registo/page.tsx`, `app/auth/callback`, `app/styles/marketing.css`
- **Feito quando:**
  - `/registo` abre no topo com foco no primeiro campo.
  - O Voltar regressa à landing.
  - Sem ano escolhido, o formulário não se submete.
  - O login com uma sessão existente funciona.
  - O registo de ponta a ponta fica registado no log como "por confirmar pelo autor" se não puder ser testado sem criar contas.
- **Esforço:** M

### 21. Landing renderizada no servidor, com SEO honesto
- **Porquê:** o HTML de `/` só tem um ícone. "Sabe sempre" aparece 0 vezes no curl de produção. A página só aparece depois de 210 KB de JS e de uma ida ao Supabase. As pré-visualizações de WhatsApp e Discord e os crawlers veem uma página vazia. Há quatro slogans diferentes, não há canonical e o robots deixa indexar `/api` e `/admin`.
- **O que fazer:**
  - `app/page.tsx` passa a server component: `createClient()` do servidor e `getUser()`. Sem utilizador, renderiza `<Landing />` (server component em `components/landing/`), com o menu móvel e o banner `?auth=confirmed` como ilhas client. Com utilizador, renderiza `<Home />`.
  - `<main id="conteudo">` e um link "Saltar para o conteúdo".
  - Ecrã de carregamento com `role="status"` e "A abrir o teu caderno…".
  - Metadata: `title.default` e descrição alinhados com o H1, og e twitter iguais, `alternates.canonical`, `viewport.themeColor`.
  - `robots.ts` com `disallow` para `/admin`, `/api/`, `/auth/`, `/reset-password` e `/dev-preview`.
- **Ficheiros:** `app/page.tsx`, `components/landing/Landing.tsx`, `components/views/AuthOrLanding.tsx`, `components/Home.tsx`, `lib/supabase/server.ts`, `app/layout.tsx`, `app/robots.ts`
- **Feito quando:**
  - `curl /` contém o h1 e as secções.
  - Com sessão, a app abre e sincroniza.
  - Login, logout e mudança de dispositivo testados.
  - O og:title e o H1 dizem o mesmo.
  - `robots.txt` bloqueia as rotas privadas.
- **Esforço:** L

### 22. Páginas públicas coerentes e identidade de caderno
- **Porquê:** Sobre, Privacidade e Termos têm um botão Voltar sem estilo e diferente em cada página, a marca sublinhada, nenhum cabeçalho ou rodapé, títulos duplicados com a página inicial e nenhuma data de atualização. O ícone e a imagem de partilha ainda são roxos com uma estrela, e não se parecem com o site.
- **O que fazer:**
  - `PublicHeader`/`PublicFooter` reaproveitados da landing, em `app/(publico)/layout.tsx` ou em cada página.
  - Em `base.css`, `.legal-back` sai do grupo de links e passa a `secondary` com seta. `.legal-page .legal-brand { text-decoration: none }`.
  - "Atualizado a …" com a data do commit f4fc76b (confirmar com `git log`).
  - Sobre: h1 novo e a secção duplicada "O produto hoje" retirada.
  - Metadata `title` e descrição por página, com canonical.
  - Marca de caderno (quadrado `#2440b3` com a faixa do elástico e um traço `#ffc53d`) em `app/icon.svg`, em `Brand.tsx` (SVG inline no lugar do Sparkles) e no ecrã de carregamento.
  - Imagem OG com fundo papel, a frase do H1 com o destaque e a linha "7.º ao 12.º ano · Português de Portugal · Projeto escolar".
- **Ficheiros:** `app/sobre/page.tsx`, `app/privacy/page.tsx`, `app/terms/page.tsx`, `components/PublicHeader.tsx`, `components/PublicFooter.tsx`, `app/styles/base.css`, `app/styles/marketing.css`, `app/icon.svg`, `app/opengraph-image.tsx`, `components/Brand.tsx`
- **Feito quando:**
  - As três páginas têm o mesmo cabeçalho, rodapé e botão Voltar.
  - Cada uma tem o seu `<title>`.
  - `/opengraph-image` mostra a identidade nova.
  - O favicon é a marca de caderno nos dois temas.
- **Esforço:** M

### 23. Assistente: sugestões pessoais que não gastam quota e "Tentar de novo"
- **Porquê:** as sugestões são iguais para todos (Revolução Francesa, Matemática A) e enviam logo, gastando 1 das 10 perguntas. Quando um envio falha, não há botão para repetir e a pergunta perde-se.
- **O que fazer:**
  - Gerar as sugestões a partir de `state.subjects`, do ano e da próxima tarefa, com a lista atual como fallback.
  - Tocar numa sugestão preenche o compositor e põe-lhe o foco, sem enviar.
  - Numa falha, o prompt volta ao rascunho e aparece o botão "Tentar de novo" de 44 px.
  - Por baixo de cada resposta da IA (não nos avisos), três chips de 44 px: "Dá-me só uma pista", "Explica mais simples", "Dá-me um exercício parecido".
- **Ficheiros:** `components/views/ChatView.tsx`, `lib/copy.ts`, `components/Home.tsx`, `app/styles/redesign.css`
- **Feito quando:**
  - Um aluno do 7.º ano sem Matemática A não vê sugestões de Matemática A.
  - Tocar numa sugestão não altera a quota.
  - Depois de um erro simulado, o texto continua no compositor e "Tentar de novo" reenvia.
- **Esforço:** S

### 24. Plano de revisão automático ao marcar um teste
- **Porquê:** os alunos deixam o estudo para a véspera. Marcar um teste hoje só cria um ponto no mês. A repetição espaçada é das técnicas mais eficazes que se conhecem, e o plano pode surgir no momento certo. Depende do item 6.
- **O que fazer:**
  - Função pura `buildRevisionPlan(testDate, today)` em `lib/date-utils.ts`, com testes: D-7 "Rever a matéria e listar dúvidas", D-4 "Fazer exercícios", D-2 "Testa-te", D-1 "Rever erros". Só entram as datas futuras.
  - Ao guardar um teste com 4 ou mais dias de antecedência, perguntar "Queres um plano de revisão?". Se sim, criar as tarefas com a disciplina e `planFor` (id do teste, campo opcional).
  - No "Agora" da Hoje: "Teste de FQ daqui a 3 dias · revisão 2 de 4".
- **Ficheiros:** `lib/app-types.ts`, `lib/date-utils.ts`, `components/TaskForm.tsx`, `components/Home.tsx`, `components/views/Dashboard.tsx`, `tests/`
- **Feito quando:**
  - Os testes de `buildRevisionPlan` passam (incluindo testes marcados para daqui a 2 dias e para daqui a 10 dias).
  - Aceitar o plano cria as tarefas certas.
  - A fusão entre dispositivos mantém `planFor`.
- **Esforço:** M

### 25. Modo "Testa-me" e modo pistas no Assistente
- **Porquê:** o Assistente só responde, não pratica. Testar a memória ensina mais do que reler, e o modo pistas mostra a pais e professores que a app incentiva a tentar antes de ver a solução.
- **O que fazer:**
  - `mode: z.enum(["explicar","pistas","testar"]).optional()` no schema de `/api/chat`, passado a `buildStudySystemPrompt`.
  - Bloco "testar": 5 perguntas numeradas numa mensagem, com dificuldade crescente e ao nível do ano; corrigir cada resposta com o porquê; terminar com "O que deves rever". Nunca apresentar como exame oficial.
  - Interruptor "Quero pistas, não a resposta" no compositor, guardado por conversa.
  - "Testa-me" no cartão da disciplina e no "Agora" quando a tarefa é um teste: pede o tema primeiro e avisa que a ronda conta como 2 perguntas.
  - Conversa marcada como "Teste rápido".
  - A quota continua a passar por `consume_ai_quota`, sem mudanças.
- **Ficheiros:** `app/api/chat/route.ts`, `lib/study-prompt.mjs`, `components/Home.tsx`, `components/views/ChatView.tsx`, `components/views/SubjectsView.tsx`, `components/views/Dashboard.tsx`, `tests/`
- **Feito quando:**
  - Os testes do prompt cobrem os 3 modos.
  - Uma ronda "Testa-me" gasta exatamente 2 perguntas.
  - Sem `mode`, o comportamento é igual ao atual.
  - Os limites Free e Premium não mudam.
- **Esforço:** M

---

**Fica para depois** (achados válidos, mas maiores, mais arriscados ou dependentes do que está acima):
- Arranque com menos pedidos (`getSession`, esqueleto, `/api/bootstrap`).
- Vistas carregadas a pedido com `next/dynamic` e supabase-js fora do browser.
- Sincronização por patch (o flush do pagehide acima de 60 KB perde-se hoje).
- Resumos guardados com disciplina e data (`summaryItems`).
- Notas dos testes e objetivo ligado a uma disciplina.
- Caderno de erros.
- Revisão da semana.
- `focusLog` por disciplina.
- Fecho da divisão do CSS: apagar `app.css`/`redesign.css` restantes e usar `@layer`.