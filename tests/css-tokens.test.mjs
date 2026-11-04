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
