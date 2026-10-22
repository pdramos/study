# StudyAI — apresentação do projeto

## A ideia

**StudyAI — A tua IA para estudar, organizar e construir o teu futuro.**

A StudyAI é uma plataforma digital de apoio ao estudo para alunos do 7.º ao 12.º ano. Reúne num só espaço o assistente que explica a matéria passo a passo, o gerador de resumos, as tarefas, o calendário, o Pomodoro e um construtor de CV.

## O problema

Os estudantes usam várias ferramentas para organizar tarefas, rever apontamentos e esclarecer dúvidas. Quando a matéria parece difícil ou os prazos se acumulam, é difícil perceber por onde começar e manter uma rotina de estudo.

## A proposta de valor

A StudyAI ajuda o estudante a transformar dúvidas em passos de aprendizagem, tarefas em planos claros e objetivos em progresso visível. A plataforma privilegia explicações e raciocínio, para apoiar a aprendizagem em vez de apresentar apenas respostas finais.

## Para quem

O primeiro público são estudantes portugueses do 7.º ao 12.º ano e respetivas famílias. A arquitetura pode evoluir para ensino superior e licenças para escolas.

## O produto

- Assistente de IA que explica passo a passo, em português europeu.
- Gerador de resumos a partir dos apontamentos do aluno.
- Calendário, tarefas e sessões Pomodoro com estatísticas.
- Construtor de CV editável, a partir de dados introduzidos pelo estudante.
- Modo de demonstração com dados de exemplo, sem necessidade de conta.
- Contas, sincronização e plano Premium preparados no código.

## Modelo de negócio

Freemium. O plano Free tem limites diários; o Premium (4,99 €/mês ou 39,99 €/ano) está em validação e ainda não aceita pagamentos. O preço foi pensado para ficar abaixo do custo típico das explicações privadas.

## Diferenciação

A StudyAI foi pensada para o contexto escolar português e desenhada para apoiar a aprendizagem passo a passo. A integração entre estudo e organização — tarefas, calendário e Pomodoro no mesmo espaço do assistente — distingue-a das ferramentas generalistas. A privacidade para menores faz parte do produto desde o início.

## Estado do produto

A aplicação está publicada e funcional. O assistente de IA funciona quando existe chave do fornecedor configurada no servidor; sem chave, a aplicação mantém o modo de demonstração e nunca simula respostas. As contas online, a sincronização e os pagamentos estão implementados no código e dependem de configuração.

## Próximos passos

1. Ativar Supabase em produção para contas e sincronização.
2. Testar a experiência com um pequeno grupo de estudantes e famílias.
3. Medir utilidade, qualidade das explicações, custos e limites.
4. Implementar consentimento apropriado para menores e políticas finais.
5. Desenvolver análise de ficheiros, flashcards e simuladores de exames.
