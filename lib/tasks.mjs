// Task model: everything with a deadline is a task; "teste" (test), "exame"
// (exam) and "trabalho" (assignment) are kinds. The ids are stored values and
// stay as they are. The subject is optional (empty text = no subject).

export const TASK_KINDS = [
  { id: 'tarefa', label: 'Task' },
  { id: 'teste', label: 'Test' },
  { id: 'trabalho', label: 'Assignment' },
  { id: 'exame', label: 'Exam' },
]

// Values that old versions saved when the student picked no subject.
const NO_SUBJECT = new Set(['geral', 'evento', 'general', 'event'])

// Whole words only (accents included; Portuguese kept for old tasks):
// "testimony" or "protest" do not count.
const word = (pattern) => new RegExp(`(?<!\\p{L})(?:${pattern})(?!\\p{L})`, 'iu')
const EXAM = word('exams?|exames?')
const TEST = word('tests?|quizz?(?:es)?|mini-?tests?|testes?|minitestes?|provas?|questão-aula|questões-aula|fichas? de avaliação')
const WORK = word('assignments?|essays?|projects?|trabalhos?')
// "Study for the test", "Sign the test"... are tasks, not the test itself.
const PREPARATION = /^\s*(study|review|revise|prepare|prep|practi[sc]e|train|sign|correct|read|bring|hand in|submit|ask|estudar|rever|revisão|preparar|treinar|assinar|corrigir|ler|levar|entregar|pedir)\b/iu

function inferKind(title) {
  const text = String(title || '')
  if (PREPARATION.test(text)) return undefined
  if (EXAM.test(text)) return 'exame'
  if (TEST.test(text)) return 'teste'
  if (WORK.test(text)) return 'trabalho'
  return undefined
}

/**
 * Kind to display. The kind the student chose always wins; for old tasks
 * (no kind) it is inferred for display only, never saved.
 * Old tasks with a subject came from the Calendar form ("test, assignment or
 * event"), so they count as a test unless the title says otherwise.
 */
export function effectiveKind(task) {
  if (!task) return 'tarefa'
  if (task.kind) return task.kind
  return inferKind(task.title) || (task.subject ? 'teste' : 'tarefa')
}

export function kindLabel(kind) {
  return TASK_KINDS.find((item) => item.id === kind)?.label || 'Task'
}

/** Tests and exams are assessments: they count as the "next test". */
export function isAssessment(task) {
  const kind = effectiveKind(task)
  return kind === 'teste' || kind === 'exame'
}

/** Normalises the subject of an old task without changing anything else. */
export function normalizeTask(task) {
  if (!task || typeof task !== 'object') return task
  const subject = String(task.subject || '').trim()
  if (!NO_SUBJECT.has(subject.toLowerCase())) return task
  return { ...task, subject: '' }
}

/** Applies normalizeTask to the task list of a saved state. */
export function normalizeTasks(state) {
  if (!state || !Array.isArray(state.tasks)) return state
  const tasks = state.tasks.map(normalizeTask)
  return tasks.some((task, i) => task !== state.tasks[i]) ? { ...state, tasks } : state
}
