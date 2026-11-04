# Registo do ciclo autónomo

Uma linha por rodada: data, o que mudou, commit e ideias para a seguir. A lista
de melhorias priorizada está em `docs/loop-backlog.md`.

| Data | Rodada | O que mudou | Commit | Próximas ideias |
| --- | --- | --- | --- | --- |
| 2026-11-04 | 1 | Varredura com 6 revisores (79 achados → backlog de 25 itens em docs/loop-backlog.md). Corrigida a página Hoje: a regra antiga `.today` causava overflow a 375 px (474 px), uma elipse por trás do conteúdo e a seta invisível. Teste de guarda de CSS; dev em `.next-dev`; `.vercelignore` para a pré-visualização local. | 25c593f | Item 2: Assistente com a caixa de escrita sempre à vista no telemóvel; depois item 3 (cabeçalho comum). |
| 2026-11-04 | 2 | Assistente reorganizado (backlog item 2 + parte do 23): no telemóvel a caixa de escrita fica sempre acima da barra e as conversas abrem numa gaveta com foco preso; no computador a topbar volta à direita e o chat ocupa a altura do ecrã. Avisos automáticos com estilo próprio, sugestões que preenchem sem gastar perguntas, "Tentar de novo", plurais e textos. CSS do chat em `app/styles/views/chat.css` (~900 linhas antigas fora). Revisão independente: 15 achados confirmados, todos corrigidos antes de publicar. | 2ca6586 | Item 3: cabeçalho comum (`PageHeader`) e largura única em todas as abas. Depois item 5 (piso tipográfico). |
| 2026-11-04 | 3 | Cabeçalho comum (`PageHeader`) nas 10 abas: títulos no mesmo x e tamanho, ação principal à direita (por baixo no telemóvel), chips de estado numa linha própria. Árvore de títulos sem saltos, título do separador e foco seguem a aba. Alvos de 44 px em controlos antigos de Disciplinas, Tarefas e Currículo. | 9255052 | Item 5: piso tipográfico (nada < 13 px), contraste das bordas dos controlos e teste de CSS. Depois item 6 (tarefa com disciplina e tipo). |
