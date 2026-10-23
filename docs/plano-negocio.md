# StudyAI — Plano de negócio

> Documento de apoio ao trabalho escolar de criação de empresa.
> Versão de outubro de 2026. Números de mercado: DGEEC/INE 2024/25. Projeções: cenário ilustrativo com pressupostos explícitos.

---

## 1. Sumário executivo

A **StudyAI** é uma plataforma de estudo com inteligência artificial para alunos do **7.º ao 12.º ano** em Portugal. Junta num único espaço o assistente que explica a matéria passo a passo, o gerador de resumos, as tarefas, o calendário, o Pomodoro e um construtor de CV.

**O problema:** o estudante tem ferramentas a mais e orientação a menos. Quando a matéria aperta, não sabe por onde começar.

**A solução:** uma IA que ensina o raciocínio em vez de entregar a resposta, integrada no sítio onde o aluno já organiza o estudo.

**Modelo:** freemium. Plano gratuito com limites diários; Premium a **4,99 €/mês** ou **39,99 €/ano** (preço em validação).

**Estado:** aplicação com modo de demonstração sem registo. As respostas de IA dependem de credenciais válidas no servidor; contas sincronizadas e pagamentos exigem configuração adicional.

---

## 2. Problema

1. **Fragmentação** — caderno, grupo de turma, Google, YouTube, apps de tarefas. Nada conversa entre si.
2. **Falta de método** — o aluno sabe que tem de estudar, mas não sabe *como* decompor a matéria.
3. **Respostas sem aprendizagem** — as ferramentas de IA respondem, mas não ensinam. O aluno copia e não retém.
4. **Custo das explicações** — explicações privadas em Portugal custam tipicamente entre 10 € e 25 €/hora, o que exclui muitas famílias.

**Consequência:** ansiedade, estudo de última hora, resultados abaixo do potencial.

---

## 3. Solução e produto

| Módulo | O que faz | Estado |
|---|---|---|
| Assistente de IA | Procura explicar passo a passo e sinalizar incertezas; requer API configurada | 🔧 Condicional |
| Resumos | Transforma apontamentos em ideia principal + conceitos-chave + perguntas de revisão; requer API | 🔧 Condicional |
| Tarefas e calendário | Organiza prazos e testes num só calendário | ✅ Ativo |
| Pomodoro | Sessões de foco de 25/5 min com estatísticas semanais | ✅ Ativo |
| Construtor de CV | Primeiro currículo a partir de dados reais do aluno | ✅ Ativo |
| Contas e sincronização | Dados entre dispositivos (Supabase) | 🔧 Preparado |
| Premium / pagamentos | Subscrição (Stripe, modo teste) | 🔧 Preparado |
| Flashcards, exames, PDFs, voz | Próximas fases | 📋 Roadmap |

**Diferenciação**
- **Português de Portugal** e contexto do currículo nacional.
- **Pedagogia primeiro:** a IA é instruída a guiar, não a despejar respostas.
- **Privacidade por desenho:** autorização parental, exportação e eliminação de dados.
- **Preço acessível:** 4,99 €/mês contra 10–25 €/hora de explicações.

---

## 4. Mercado

| Nível | Dimensão | Fonte / pressuposto |
|---|---|---|
| **TAM** — alunos do 7.º ao 12.º ano | ≈ 700 000 | DGEEC 2024/25: 386 533 no secundário + 3.º ciclo do básico |
| **SAM** — secundário (foco inicial) | 386 533 | DGEEC, 2024/25 |
| **SOM** — meta a 3 anos | 2 000 pagantes (≈ 0,5% do SAM) | Pressuposto conservador |

**Tendências a favor**
- Digitalização das escolas e generalização do computador portátil.
- Familiaridade dos alunos com IA generativa.
- Aumento do custo das explicações presenciais.

**Tendências contra**
- IA gratuita e generalista (ChatGPT, Gemini) muito acessível.
- Escolas com regras restritivas sobre uso de IA.
- Sensibilidade a preços numa faixa etária sem rendimento próprio.

---

## 5. Concorrência

| Concorrente | Força | Fraqueza que exploramos |
|---|---|---|
| **ChatGPT / Gemini** | Grátis, muito capazes, conhecidos | Não organizam o estudo, não têm tarefas/calendário, não seguem o currículo PT |
| **Photomath** | Resolve exercícios por foto | Responde sem explicar o método; foco estreito em matemática |
| **Khan Academy** | Conteúdo pedagógico de qualidade | Não é personalizado, não acompanha o aluno português, inglês |
| **Studocu** | Apontamentos partilhados | Conteúdo de qualidade irregular, paywall agressivo |
| **Apps de tarefas** (Notion, Todoist) | Organização poderosa | Não ensinam nada |

**Posicionamento:** *"O único espaço de estudo português que organiza o dia e explica a matéria — com privacidade pensada para menores."*

---

## 6. Modelo de negócio

**Freemium.**

| Plano | Preço | Limites | Objetivo |
|---|---|---|---|
| Free | 0 € | 10 perguntas/dia · 12 resumos/mês | Aquisição e hábito |
| Premium | 4,99 €/mês ou 39,99 €/ano | 100 perguntas/dia · 30 resumos/mês · acesso antecipado | Receita |

**Pressupostos de conversão:** 2% no ano 1, 3% no ano 2, 4% no ano 3 (benchmark típico de freemium educativo: 1–5%).

**Custos variáveis por utilizador**
- Inferência de IA: menos de **1 cêntimo por pergunta** com os modelos atuais de nível gratuito/baixo custo.
- Alojamento: 0 € no plano gratuito da Vercel; 20 €/mês quando houver volume.
- Base de dados: 0 € no plano gratuito do Supabase; 25 $/mês ao crescer.
- Domínio: ≈ 12 €/ano.

**Margem bruta estimada:** > 90% (custos variáveis quase só IA).

---

## 7. Projeções (cenário base, ilustrativo)

| | Ano 1 | Ano 2 | Ano 3 |
|---|---|---|---|
| Registos | 3 000 | 15 000 | 50 000 |
| Taxa de conversão | 2% | 3% | 4% |
| **Pagantes** | **60** | **450** | **2 000** |
| Receita anual (ARPU ≈ 40 €) | 2 400 € | 18 000 € | 80 000 € |
| Custos (IA + infra + domínio) | 700 € | 5 000 € | 20 000 € |
| **Resultado** | **1 700 €** | **13 000 €** | **60 000 €** |

**Cenário pessimista:** metade dos registos e conversão de 1,5% → ano 3 com ~375 pagantes.
**Cenário otimista:** parcerias com escolas e conversão de 6% → ano 3 com ~3 000 pagantes.

> As projeções são um exercício de planeamento, não uma previsão. O objetivo do ano 1 é **validar retenção**, não receita.

---

## 8. Go-to-market

1. **Lançamento orgânico (0–3 meses)** — TikTok e Instagram com explicações curtas de matéria real; o produto como demonstração.
2. **Embaixadores (3–9 meses)** — 1 aluno por escola com acesso Premium gratuito e link de convite.
3. **Professores e direções (9–18 meses)** — licenças de turma; o professor vê relatórios agregados, não dados individuais.
4. **Famílias (contínuo)** — conteúdo sobre método de estudo e gestão de tempo; parcerias com associações de pais.

**Canais:** orgânico social, SEO ("explicações de matemática 11.º ano"), recomendações escola-a-escola.

---

## 9. Riscos e mitigação

| Risco | Impacto | Mitigação |
|---|---|---|
| **RGPD e menores** | Alto — bloqueia lançamento | Consentimento parental, minimização de dados, revisão jurídica antes de escalar |
| **Custo de IA** | Médio | Limites por plano, modelos gratuitos/baratos, cache de respostas frequentes |
| **Concorrência gratuita** | Alto | Foco no currículo PT e na organização integrada, não só na resposta |
| **Qualidade das explicações** | Alto | Instruções pedagógicas, aviso para confirmar com materiais, feedback do aluno |
| **Dependência de fornecedor** | Médio | Camada de abstração (`lib/ai.ts`) permite trocar Groq ↔ OpenAI |
| **Baixa conversão** | Médio | Testar preço, plano anual, limites do Free |

---

## 10. Roadmap

**Agora** — demo sem registo, landing, página Sobre e SEO; ativar e validar a IA no alojamento.
**3 meses** — Supabase em produção, contas reais, quotas por conta, painel de utilização.
**6 meses** — Flashcards, quizzes e simuladores de exames nacionais.
**12 meses** — Leitura de PDF/fotos de apontamentos, voz, planos de estudo gerados por IA.
**18 meses** — Licenças para escolas e relatórios para professores.

---

## 11. Equipa

| Nome | Papel |
|---|---|
| Pedro Ramos | Produto e desenvolvimento |
| Martim | Equipa StudyAI |
| Vicente | Equipa StudyAI |

> Completar com as funções reais de cada elemento antes da apresentação.

---

## 12. Métricas que importam

- **North star:** sessões de estudo concluídas por semana.
- Ativação: % de registos que criam a primeira tarefa em 24 h.
- Retenção D7 e D30.
- Perguntas por utilizador ativo/semana.
- Conversão Free → Premium.
- Custo de IA por utilizador ativo.
