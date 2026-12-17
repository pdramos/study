// Colour of each subject. The colour comes from the subject's position in the
// Profile list (state.subjects), so it is the same in every tab and does not
// change when sorting, searching or marking a test. A subject that is no
// longer in the list (for example, on an old task) gets a fixed colour from
// its name.

/** How many tones exist in tokens.css (--subj-0 … --subj-7). */
export const SUBJECT_TONES = 8

function normalize(value) {
  return String(value || '')
    .trim()
    .toLocaleLowerCase('en')
}

/**
 * Tone (0 … SUBJECT_TONES-1) of the subject, or null for "no subject" and
 * "General" (also the legacy "Geral"), which have no colour of their own.
 */
export function subjectTone(subject, subjects = []) {
  const name = normalize(subject)
  if (!name || name === 'general' || name === 'geral') return null
  const index = (Array.isArray(subjects) ? subjects : []).findIndex((item) => normalize(item) === name)
  if (index >= 0) return index % SUBJECT_TONES
  // Not in the list: a stable number derived from the name.
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return hash % SUBJECT_TONES
}
