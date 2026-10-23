const trim = (value) => String(value || '').trim()

export function cvHasContent(profile = {}) {
  return Boolean(trim(profile.name) && [profile.education, profile.experience, profile.projects, profile.skills, profile.languages].some(v => trim(v)))
}

function lines(value) {
  return trim(value).split(/\n|;/).map(line => line.trim().replace(/^[•*-]\s*/, '')).filter(Boolean)
}

export function formatCvText(profile = {}) {
  const name = trim(profile.name)
  const contact = [profile.location, profile.phone, profile.email, profile.link].map(trim).filter(Boolean).join(' · ')
  const sections = [
    ['PERFIL', trim(profile.objective)],
    ['FORMAÇÃO', lines(profile.education).map(line => `• ${line}`).join('\n')],
    ['EXPERIÊNCIA', lines(profile.experience).map(line => `• ${line}`).join('\n')],
    ['PROJETOS E ATIVIDADES', lines(profile.projects).map(line => `• ${line}`).join('\n')],
    ['COMPETÊNCIAS', lines(profile.skills).map(line => `• ${line}`).join('\n')],
    ['IDIOMAS', lines(profile.languages).map(line => `• ${line}`).join('\n')],
  ].filter(([, value]) => value)
  return [name, contact, ...sections.map(([title, body]) => `${title}\n${body}`)].filter(Boolean).join('\n\n').replace(/^([^\n]+)\n\n([^\n]+)\n\n/, '$1\n$2\n\n')
}
