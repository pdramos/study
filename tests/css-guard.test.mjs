import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'

// Guarda contra colisões de classes entre os estilos antigos e os novos: uma
// regra antiga ".today" (pílula de data) partiu a página Hoje em produção.
const require = createRequire(import.meta.url)
const postcss = require('postcss')
const stylesDir = new URL('../app/styles/', import.meta.url)
const sheets = readdirSync(stylesDir)
  .filter((name) => name.endsWith('.css'))
  .map((name) => ({ name, root: postcss.parse(readFileSync(new URL(name, stylesDir), 'utf8')) }))

function rulesUsing(className) {
  const pattern = new RegExp(`\\.${className}(?![\\w-])`)
  const found = []
  for (const { name, root } of sheets) {
    root.walkRules((rule) => {
      if (rule.selectors.some((selector) => pattern.test(selector))) found.push(`${name}: ${rule.selector}`)
    })
  }
  return found
}

test('nenhuma folha de estilos define a classe solta .today', () => {
  const loose = rulesUsing('today').filter((entry) => {
    const selector = entry.split(': ')[1]
    // ".calendar-day.today" e ".spark .bar.today" são compostos e não colidem.
    return selector.split(',').some((part) => /(^|\s|>)\.today(?![\w-])/.test(part.trim()))
  })
  assert.deepEqual(loose, [])
})

test('os estilos da página Hoje vivem só em today.css', () => {
  const outside = rulesUsing('today-page').filter((entry) => !entry.startsWith('today.css'))
  assert.deepEqual(outside, [])
})
