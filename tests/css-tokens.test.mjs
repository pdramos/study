import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'

// Piso de legibilidade: nenhum texto abaixo de 13 px fora dos tokens e dos
// elementos decorativos (.mock-*, com aria-hidden) da pré-visualização da landing.
const require = createRequire(import.meta.url)
const postcss = require('postcss')

const stylesDir = new URL('../app/styles/', import.meta.url)
function sheets(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return sheets(new URL(`${entry.name}/`, dir), `${prefix}${entry.name}/`)
    return entry.name.endsWith('.css') ? [{ name: `${prefix}${entry.name}`, url: new URL(entry.name, dir) }] : []
  })
}

function pixels(value) {
  const match = String(value).trim().match(/^([\d.]+)(px|rem)$/)
  if (!match) return null
  return match[2] === 'px' ? Number(match[1]) : Number(match[1]) * 16
}

test('nenhum font-size fixo abaixo de 13 px', () => {
  const tooSmall = []
  for (const { name, url } of sheets(stylesDir)) {
    if (name === 'tokens.css') continue
    postcss.parse(readFileSync(url, 'utf8')).walkDecls('font-size', (decl) => {
      const selector = decl.parent?.selector || ''
      if (/\.mock-/.test(selector)) return
      const size = pixels(decl.value)
      if (size !== null && size < 13) tooSmall.push(`${name}: ${selector} → ${decl.value}`)
    })
  }
  assert.deepEqual(tooSmall, [])
})

test('o token mais pequeno de texto tem pelo menos 13 px', () => {
  const tokens = readFileSync(new URL('tokens.css', stylesDir), 'utf8')
  const xs = tokens.match(/--text-xs:\s*([\d.]+)rem/)
  assert.ok(xs, 'falta --text-xs')
  assert.ok(Number(xs[1]) * 16 >= 13)
})

// Cores das disciplinas: legíveis sobre --surface (≥ 4,5:1) e diferentes das
// cores de estado, nos dois temas.
function themeBlock(css, selector) {
  const start = css.indexOf(`${selector} {`)
  assert.ok(start >= 0, `falta o bloco ${selector}`)
  return css.slice(start, css.indexOf('}', start))
}

function tokenValues(block) {
  return Object.fromEntries([...block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2].toLowerCase()]))
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

test('as cores das disciplinas são legíveis e não imitam avisos', () => {
  const css = readFileSync(new URL('tokens.css', stylesDir), 'utf8')
  for (const selector of [':root', '[data-theme="dark"]']) {
    const tokens = tokenValues(themeBlock(css, selector))
    const subjects = Object.keys(tokens).filter((name) => /^subj-\d$/.test(name))
    assert.equal(subjects.length, 8, `${selector}: faltam cores de disciplina`)
    for (const name of subjects) {
      const ratio = contrast(tokens[name], tokens.surface)
      assert.ok(ratio >= 4.5, `${selector} --${name}: contraste ${ratio.toFixed(2)}`)
      for (const status of ['danger', 'success', 'warning']) {
        assert.notEqual(tokens[name], tokens[status], `${selector} --${name} igual a --${status}`)
      }
    }
  }
})
