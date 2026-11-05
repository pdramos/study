// Disciplinas que se podem escolher com um toque, conforme o ano escolar
// (currículo português: 3.º ciclo e cursos científico-humanísticos do
// secundário). Quem tiver outra disciplina pode sempre escrevê-la.

const BASICO = [
  'Português',
  'Matemática',
  'Inglês',
  'Francês',
  'Espanhol',
  'Alemão',
  'História',
  'Geografia',
  'Ciências Naturais',
  'Físico-Química',
  'Educação Visual',
  'TIC',
  'Educação Física',
  'Cidadania e Desenvolvimento',
]

const SECUNDARIO_10_11 = [
  'Português',
  'Matemática A',
  'Inglês',
  'Filosofia',
  'Física e Química A',
  'Biologia e Geologia',
  'Economia A',
  'Geografia A',
  'História A',
  'MACS',
  'Geometria Descritiva A',
  'Desenho A',
  'História da Cultura e das Artes',
  'Literatura Portuguesa',
  'Francês',
  'Espanhol',
  'Alemão',
  'Latim A',
  'Educação Física',
]

const SECUNDARIO_12 = [
  'Português',
  'Matemática A',
  'História A',
  'Desenho A',
  'Biologia',
  'Física',
  'Química',
  'Geologia',
  'Psicologia B',
  'Sociologia',
  'Economia C',
  'Geografia C',
  'Direito',
  'Filosofia A',
  'Aplicações Informáticas B',
  'Inglês',
  'Educação Física',
]

/** Sugestões para o ano escolar (vazio no ensino superior: escreve-se). */
export function subjectSuggestions(year) {
  const value = String(year || '')
  if (/^(7|8|9)\.º/.test(value)) return [...BASICO]
  if (/^(10|11)\.º/.test(value)) return [...SECUNDARIO_10_11]
  if (/^12\.º/.test(value)) return [...SECUNDARIO_12]
  return []
}

/** Máximo de disciplinas por conta (o registo já cortava em 12). */
export const MAX_SUBJECTS = 12

/** Limpa um nome escrito à mão (sem vírgulas: a lista viaja separada por vírgulas). */
export function cleanSubjectName(value) {
  return String(value || '')
    .replace(/[,\n\r\t]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50)
}

/** Liga ou desliga uma disciplina, mantendo a ordem (a cor depende dela). */
export function toggleSubject(list, subject) {
  const current = Array.isArray(list) ? list : []
  const key = cleanSubjectName(subject).toLocaleLowerCase('pt-PT')
  if (!key) return current
  const index = current.findIndex((item) => item.toLocaleLowerCase('pt-PT') === key)
  if (index >= 0) return current.filter((_, i) => i !== index)
  if (current.length >= MAX_SUBJECTS) return current
  return [...current, cleanSubjectName(subject)]
}
