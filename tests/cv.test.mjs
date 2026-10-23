import test from 'node:test'
import assert from 'node:assert/strict'
import { formatCvText, cvHasContent } from '../lib/cv.mjs'

test('exporta apenas informações escritas pelo estudante e ignora secções vazias', () => {
  const text = formatCvText({
    name: '  Ana Martins  ', email: 'ana@example.pt', phone: '', location: 'Porto',
    objective: ' Estágio de verão ', education: '11.º ano, Ciências',
    experience: '', projects: 'Clube de ciência\nVoluntariado',
    skills: 'Excel, comunicação', languages: '', link: '',
  })
  assert.match(text, /^Ana Martins\nPorto · ana@example\.pt/m)
  assert.match(text, /PERFIL\nEstágio de verão/)
  assert.match(text, /PROJETOS E ATIVIDADES\n• Clube de ciência\n• Voluntariado/)
  assert.doesNotMatch(text, /EXPERIÊNCIA|IDIOMAS|Preenche|Adiciona/)
})

test('não permite apresentar um CV vazio como completo', () => {
  const empty = { name: 'Ana', email: '', objective: '', education: '', experience: '', projects: '', skills: '', languages: '' }
  assert.equal(cvHasContent(empty), false)
  assert.equal(cvHasContent({ ...empty, objective: 'Procuro um estágio' }), false)
  assert.equal(cvHasContent({ ...empty, education: '11.º ano' }), true)
  assert.doesNotMatch(formatCvText(empty), /FORMAÇÃO|EXPERIÊNCIA|COMPETÊNCIAS/)
})
