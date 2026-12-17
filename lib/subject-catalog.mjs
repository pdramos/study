// Subjects that can be picked with one tap, depending on the school year
// (Portuguese curriculum: lower secondary and the science-humanities tracks of
// upper secondary). Anyone with another subject can always type it in.

const BASIC = [
  'Portuguese',
  'Mathematics',
  'English',
  'French',
  'Spanish',
  'German',
  'History',
  'Geography',
  'Natural Sciences',
  'Physics & Chemistry',
  'Visual Education',
  'ICT',
  'Physical Education',
  'Citizenship & Development',
]

const SECONDARY_10_11 = [
  'Portuguese',
  'Mathematics (A)',
  'English',
  'Philosophy',
  'Physics & Chemistry (A)',
  'Biology & Geology',
  'Economics (A)',
  'Geography (A)',
  'History (A)',
  'Applied Maths for Social Sciences (MACS)',
  'Descriptive Geometry (A)',
  'Drawing (A)',
  'History of Culture & the Arts',
  'Portuguese Literature',
  'French',
  'Spanish',
  'German',
  'Latin (A)',
  'Physical Education',
]

const SECONDARY_12 = [
  'Portuguese',
  'Mathematics (A)',
  'History (A)',
  'Drawing (A)',
  'Biology',
  'Physics',
  'Chemistry',
  'Geology',
  'Psychology (B)',
  'Sociology',
  'Economics (C)',
  'Geography (C)',
  'Law',
  'Philosophy (A)',
  'Computer Applications (B)',
  'English',
  'Physical Education',
]

/**
 * Turns any saved school year into the current format. Old accounts stored
 * "11.º ano" and "Ensino superior"; those become "Grade 11" and "University".
 * Anything unrecognised is returned unchanged.
 */
export function normalizeSchoolYear(value) {
  const text = String(value ?? '').trim()
  const legacy = text.match(/^(\d{1,2})\s*\.?\s*[º°o]\s*ano$/i)
  if (legacy) return `Grade ${Number(legacy[1])}`
  const grade = text.match(/^grade\s*(\d{1,2})$/i)
  if (grade) return `Grade ${Number(grade[1])}`
  if (/^ensino superior$/i.test(text) || /^(university|higher education)$/i.test(text)) return 'University'
  return text
}

/** Suggestions for the school year (empty for university: students type them). */
export function subjectSuggestions(year) {
  const value = normalizeSchoolYear(year)
  if (/^Grade (7|8|9)$/.test(value)) return [...BASIC]
  if (/^Grade (10|11)$/.test(value)) return [...SECONDARY_10_11]
  if (/^Grade 12$/.test(value)) return [...SECONDARY_12]
  return []
}

/** Maximum subjects per account (sign-up already cut the list at 12). */
export const MAX_SUBJECTS = 12

/** Cleans a hand-typed name (no commas: the list travels comma-separated). */
export function cleanSubjectName(value) {
  return String(value || '')
    .replace(/[,\n\r\t]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50)
}

/** Adds or removes a subject, keeping the order (its colour depends on it). */
export function toggleSubject(list, subject) {
  const current = Array.isArray(list) ? list : []
  const key = cleanSubjectName(subject).toLocaleLowerCase('en')
  if (!key) return current
  const index = current.findIndex((item) => item.toLocaleLowerCase('en') === key)
  if (index >= 0) return current.filter((_, i) => i !== index)
  if (current.length >= MAX_SUBJECTS) return current
  return [...current, cleanSubjectName(subject)]
}
