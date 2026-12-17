// Preferências de acessibilidade (Ryze Hacks 2026 — faixa "Accessible Education").
// Ficam no dispositivo (localStorage) e aplicam-se como atributos data-* no <html>.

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

/** Aceita qualquer valor guardado e devolve sempre preferências válidas. */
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

/** Atributos data-* a pôr no <html>. */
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

/** Tira a formatação (Markdown simples) para a leitura em voz alta soar natural. */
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

/** Parte um texto longo em blocos para o speechSynthesis (que corta frases muito longas). */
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

/** Escolhe a melhor voz: pt-PT, depois qualquer pt, senão nenhuma (usa a predefinida). */
export function pickVoice(voices) {
  const list = Array.from(voices ?? [])
  const lang = (v) => String(v.lang || '').toLowerCase().replace('_', '-')
  return (
    list.find((v) => lang(v) === 'pt-pt') ||
    list.find((v) => lang(v).startsWith('pt')) ||
    null
  )
}

/** Fases do exercício de respiração (segundos). Inspirar 4, segurar 4, expirar 6. */
export const BREATHING_PHASES = [
  { id: 'in', label: 'Inspira', seconds: 4 },
  { id: 'hold', label: 'Segura', seconds: 4 },
  { id: 'out', label: 'Expira', seconds: 6 },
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

/** Pedido para o assistente reexplicar de forma mais simples. */
export const SIMPLIFY_PROMPT =
  'Explica a tua última resposta de forma mais simples: frases curtas, palavras do dia a dia, um exemplo concreto e, no fim, uma pergunta para eu confirmar que percebi.'
