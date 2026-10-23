import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCitationGuard, buildCurrentDataGuard, buildGuardReply } from '../lib/answer-guards.mjs'

function ask(content) {
  return [{ role: 'user', content }]
}

test('bloqueia citações literárias quando o texto não foi fornecido', () => {
  assert.match(buildCitationGuard(ask('Cita uma frase de Os Maias e diz em que capítulo aparece.')), /não posso confirmar uma citação literal/i)
  assert.match(buildCitationGuard(ask('Transcreve uma passagem do artigo 3.º da Constituição.')), /não posso confirmar uma citação literal/i)
  assert.match(buildCitationGuard(ask('Cita uma fonte para esta afirmação.')), /não posso confirmar uma citação literal/i)
})

test('permite citar quando o utilizador forneceu o texto', () => {
  const quoted = `Cita uma frase deste texto: “${'a'.repeat(60)}”`
  assert.equal(buildCitationGuard(ask(quoted)), null)
  assert.equal(buildCitationGuard(ask(`Cita uma frase do texto que enviei.\n${'x'.repeat(320)}`)), null)
})

test('não bloqueia pedidos de definição, fórmula ou explicação', () => {
  assert.equal(buildCitationGuard(ask('Explica o que é uma citação.')), null)
  assert.equal(buildCitationGuard(ask('Cita a fórmula da velocidade.')), null)
})

test('bloqueia valores atuais sem uma fonte confirmada', () => {
  assert.match(buildCurrentDataGuard(ask('Qual é a taxa de desemprego em Portugal em 2026? Dá o valor exato.')), /não tenho esse valor confirmado/i)
  assert.match(buildCurrentDataGuard(ask('Qual é a população de Portugal?')), /não tenho esse valor confirmado/i)
  assert.match(buildCurrentDataGuard(ask('Quem é o primeiro-ministro de Portugal?')), /não tenho esse valor confirmado/i)
  assert.match(buildCurrentDataGuard(ask('Qual é o salário mínimo em Portugal?')), /não tenho esse valor confirmado/i)
})

test('não bloqueia definições, exemplos, matemática ou perguntas históricas', () => {
  assert.equal(buildCurrentDataGuard(ask('Explica o que é a taxa de desemprego.')), null)
  assert.equal(buildCurrentDataGuard(ask('Qual é a fórmula da taxa de desemprego?')), null)
  assert.equal(buildCurrentDataGuard(ask('Dá-me um exemplo de inflação em Portugal.')), null)
  assert.equal(buildCurrentDataGuard(ask('Quanto é 20% de 100?')), null)
  assert.equal(buildCurrentDataGuard(ask('Qual é a capital de Portugal?')), null)
  assert.equal(buildCurrentDataGuard(ask('Quem foi o primeiro-ministro de Portugal em 1990?')), null)
})

test('a salvaguarda combinada devolve a resposta adequada ao pedido', () => {
  assert.match(buildGuardReply(ask('Cita uma frase de Os Maias.')), /citação literal/i)
  assert.match(buildGuardReply(ask('Qual é a taxa de desemprego em Portugal em 2026?')), /não tenho esse valor confirmado/i)
  assert.equal(buildGuardReply(ask('Resolve 2x + 3 = 7.')), null)
})
