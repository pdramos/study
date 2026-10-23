export function accountStateFromCloud({ empty, cloud, profile, metadata }) {
  const saved = cloud && typeof cloud === 'object' ? cloud : {}
  return {
    ...empty,
    ...saved,
    name: profile?.full_name || metadata?.full_name || 'Estudante',
    year: profile?.school_year || metadata?.school_year || saved.year || empty.year,
    subjects: profile?.subjects?.length ? profile.subjects : saved.subjects || metadata?.subjects || [],
  }
}
