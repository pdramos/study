export function secondsUntil(deadline, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}

/** Minutos que contam quando uma sessão de foco é terminada antes do fim. */
export const MIN_PARTIAL_MINUTES = 10

export function creditedMinutes(totalSeconds, secondsLeft) {
  const elapsed = Math.floor(Math.max(0, totalSeconds - secondsLeft) / 60)
  return elapsed >= MIN_PARTIAL_MINUTES ? elapsed : 0
}
