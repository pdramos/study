// Accessibility preferences (Ryze Hacks 2026 - "Accessible Education" track).
// They stay on the device (localStorage) and apply as data-* attributes on <html>.

export const A11Y_STORAGE_KEY = 'studyai.a11y.v1'

export const A11Y_OPTIONS = {
  size: ['normal', 'large', 'xlarge'],
  font: ['default', 'readable'],
  spacing: ['normal', 'relaxed'],
  contrast: ['normal', 'high'],
  motion: ['normal', 'reduced'],
}

export const DEFAULT_A11Y = {
  size: 'normal',
  font: 'default',
  spacing: 'normal',
  contrast: 'normal',
  motion: 'normal',
}

/** Accepts any stored value and always returns valid preferences. */
export function sanitizeA11y(input) {
  const source = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const key of Object.keys(DEFAULT_A11Y)) {
    out[key] = A11Y_OPTIONS[key].includes(source[key]) ? source[key] : DEFAULT_A11Y[key]
  }
  return out
}

export function parseStoredA11y(raw) {
  if (!raw) return { ...DEFAULT_A11Y }
  try {
    return sanitizeA11y(JSON.parse(raw))
  } catch {
    return { ...DEFAULT_A11Y }
  }
}

/** data-* attributes to set on <html>. */
export function a11yAttributes(prefs) {
  const p = sanitizeA11y(prefs)
  return {
    'data-a11y-size': p.size,
    'data-a11y-font': p.font,
    'data-a11y-spacing': p.spacing,
    'data-a11y-contrast': p.contrast,
    'data-a11y-motion': p.motion,
  }
}

export function isDefaultA11y(prefs) {
  const p = sanitizeA11y(prefs)
  return Object.keys(DEFAULT_A11Y).every((key) => p[key] === DEFAULT_A11Y[key])
}

/** Strips formatting (simple Markdown) so reading aloud sounds natural. */
export function speakableText(text) {
  return String(text ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*(\d+)\.\s+/gm, '$1. ')
    .replace(/(\*\*|__|\*|_|~~)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Splits long text into chunks for speechSynthesis (which cuts off very long sentences). */
export function speechChunks(text, max = 220) {
  const clean = speakableText(text)
  if (!clean) return []
  const sentences = clean.match(/[^.!?;:]+[.!?;:]*\s*/g) ?? [clean]
  const chunks = []
  let current = ''
  for (const sentence of sentences) {
    if ((current + sentence).length > max && current) {
      chunks.push(current.trim())
      current = ''
    }
    if (sentence.length > max) {
      for (let i = 0; i < sentence.length; i += max) chunks.push(sentence.slice(i, i + max).trim())
    } else {
      current += sentence
    }
  }
  if (current.trim()) chunks.push(current.trim())
  return chunks
}

/**
 * Picks the best voice: an exact match for `preferred` (default en-US), then
 * en-GB, then any English voice, otherwise none (the browser default is used).
 */
export function pickVoice(voices, preferred = 'en-US') {
  const list = Array.from(voices ?? [])
  const lang = (v) => String(v.lang || '').toLowerCase().replace('_', '-')
  return (
    list.find((v) => lang(v) === preferred.toLowerCase()) ||
    list.find((v) => lang(v) === 'en-gb') ||
    list.find((v) => lang(v).startsWith('en')) ||
    null
  )
}

/** Breathing exercise phases (seconds). Breathe in 4, hold 4, breathe out 6. */
export const BREATHING_PHASES = [
  { id: 'in', label: 'Breathe in', seconds: 4 },
  { id: 'hold', label: 'Hold', seconds: 4 },
  { id: 'out', label: 'Breathe out', seconds: 6 },
]

export function breathingPhaseAt(elapsedSeconds) {
  const total = BREATHING_PHASES.reduce((sum, p) => sum + p.seconds, 0)
  let t = ((Math.floor(elapsedSeconds) % total) + total) % total
  for (const phase of BREATHING_PHASES) {
    if (t < phase.seconds) return { ...phase, remaining: phase.seconds - t }
    t -= phase.seconds
  }
  return { ...BREATHING_PHASES[0], remaining: BREATHING_PHASES[0].seconds }
}

/** Request for the assistant to explain again more simply. */
export const SIMPLIFY_PROMPT =
  'Explain that again more simply: short sentences, one concrete example, then one quick check question.'
