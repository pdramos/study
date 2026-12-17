import { normalizeSchoolYear } from './subject-catalog.mjs'

export function accountStateFromCloud({ empty, cloud, profile, metadata }) {
  const saved = cloud && typeof cloud === 'object' ? cloud : {}
  return {
    ...empty,
    ...saved,
    name: profile?.full_name || metadata?.full_name || 'Student',
    year: normalizeSchoolYear(profile?.school_year || metadata?.school_year || saved.year || empty.year),
    subjects: profile?.subjects?.length ? profile.subjects : saved.subjects || metadata?.subjects || [],
  }
}
