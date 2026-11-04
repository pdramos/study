// Cor de cada disciplina. A cor vem da posição da disciplina na lista do
// Perfil (state.subjects), por isso é a mesma em todas as abas e não muda ao
// ordenar, procurar ou marcar um teste. Uma disciplina que já não está na
// lista (por exemplo, numa tarefa antiga) recebe uma cor fixa pelo nome.

/** Quantos tons existem em tokens.css (--subj-0 … --subj-7). */
export const SUBJECT_TONES = 8

function normalize(value) {
  return String(value || '')
    .trim()
    .toLocaleLowerCase('pt-PT')
}

/**
 * Tom (0 … SUBJECT_TONES-1) da disciplina, ou null para "sem disciplina" e
 * "Geral", que não têm cor própria.
 */
export function subjectTone(subject, subjects = []) {
  const name = normalize(subject)
  if (!name || name === 'geral') return null
  const index = (Array.isArray(subjects) ? subjects : []).findIndex((item) => normalize(item) === name)
  if (index >= 0) return index % SUBJECT_TONES
  // Fora da lista: um número estável a partir do nome.
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return hash % SUBJECT_TONES
}
