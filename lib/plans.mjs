export const PLANS = {
  free: {
    questionsPerDay: 10,
    summariesPerMonth: 12,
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
