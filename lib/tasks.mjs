// Modelo das tarefas: tudo o que tem prazo é uma tarefa; "teste", "exame" e
// "trabalho" são tipos. A disciplina é opcional (texto vazio = sem disciplina).

export const TASK_KINDS = [
  { id: 'tarefa', label: 'Tarefa' },
  { id: 'teste', label: 'Teste' },
  { id: 'trabalho', label: 'Trabalho' },
  { id: 'exame', label: 'Exame' },
]

// Valores que versões antigas gravavam quando o aluno não escolhia disciplina.
const NO_SUBJECT = new Set(['geral', 'evento'])

// Palavras inteiras (com acentos): "testemunho" ou "provavelmente" não contam.
const word = (pattern) => new RegExp(`(?<!\\p{L})(?:${pattern})(?!\\p{L})`, 'iu')
const EXAM = word('exames?')
const TEST = word('testes?|minitestes?|provas?|questão-aula|questões-aula|fichas? de avaliação')
const WORK = word('trabalhos?')
// "Estudar para o teste", "Assinar o teste"... são tarefas, não o teste.
const PREPARATION = /^\s*(estudar|rever|revisão|preparar|treinar|assinar|corrigir|ler|levar|entregar|pedir)\b/iu

function inferKind(title) {
  const text = String(title || '')
  if (PREPARATION.test(text)) return undefined
  if (EXAM.test(text)) return 'exame'
  if (TEST.test(text)) return 'teste'
  if (WORK.test(text)) return 'trabalho'
  return undefined
}

/**
 * Tipo a mostrar. O tipo escolhido pelo aluno ganha sempre; para tarefas
 * antigas (sem tipo) é deduzido só para apresentar, nunca gravado.
 * As tarefas antigas com disciplina vinham do formulário do Calendário
 * ("teste, trabalho ou evento"), por isso contam como teste se o título não
 * disser outra coisa.
 */
export function effectiveKind(task) {
  if (!task) return 'tarefa'
  if (task.kind) return task.kind
  return inferKind(task.title) || (task.subject ? 'teste' : 'tarefa')
}

export function kindLabel(kind) {
  return TASK_KINDS.find((item) => item.id === kind)?.label || 'Tarefa'
}

/** Testes e exames são avaliações: contam como "próximo teste". */
export function isAssessment(task) {
  const kind = effectiveKind(task)
  return kind === 'teste' || kind === 'exame'
}

/** Normaliza a disciplina de uma tarefa antiga sem mudar mais nada. */
export function normalizeTask(task) {
  if (!task || typeof task !== 'object') return task
  const subject = String(task.subject || '').trim()
  if (!NO_SUBJECT.has(subject.toLowerCase())) return task
  return { ...task, subject: '' }
}

/** Aplica normalizeTask à lista de tarefas de um estado guardado. */
export function normalizeTasks(state) {
  if (!state || !Array.isArray(state.tasks)) return state
  const tasks = state.tasks.map(normalizeTask)
  return tasks.some((task, i) => task !== state.tasks[i]) ? { ...state, tasks } : state
}
