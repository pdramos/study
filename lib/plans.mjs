export const PLANS = {
  free: {
    questionsPerDay: 10,
    summariesPerMonth: 12,
    premium: false,
    unlimited: false,
  },
  // Anonymous guest sessions: smaller limits so one visitor cannot burn the
  // shared AI budget. Creating a free account unlocks the full Free plan.
  guest: {
    questionsPerDay: 5,
    summariesPerMonth: 3,
    premium: false,
    unlimited: false,
  },
  premium: {
    questionsPerDay: null,
    summariesPerMonth: null,
    premium: true,
    unlimited: true,
  },
};

export function getPlanLimits(plan = "free") {
  return PLANS[plan] ?? PLANS.free;
}

export function canUseFeature(plan, feature) {
  if (
    feature === "voice" ||
    feature === "advanced_exam" ||
    feature === "proactive"
  ) {
    return plan === "premium";
  }
  return true;
}
