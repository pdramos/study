import test from "node:test";
import assert from "node:assert/strict";
import { canUseFeature, getPlanLimits } from "../lib/plans.mjs";

test("plano gratuito tem limites e Premium não tem limite de IA", () => {
  assert.equal(getPlanLimits("free").questionsPerDay, 10);
  assert.equal(getPlanLimits("free").summariesPerMonth, 12);
  assert.equal(getPlanLimits("free").unlimited, false);
  assert.equal(getPlanLimits("premium").questionsPerDay, null);
  assert.equal(getPlanLimits("premium").summariesPerMonth, null);
  assert.equal(getPlanLimits("premium").unlimited, true);
  assert.equal(canUseFeature("free", "voice"), false);
  assert.equal(canUseFeature("premium", "voice"), true);
});

test("planos desconhecidos usam limites gratuitos por segurança", () => {
  assert.deepEqual(getPlanLimits("unknown"), getPlanLimits("free"));
});

test("guest sessions get smaller limits than the Free plan", () => {
  const guest = getPlanLimits("guest");
  const free = getPlanLimits("free");
  assert.equal(guest.questionsPerDay, 5);
  assert.equal(guest.summariesPerMonth, 3);
  assert.ok(guest.questionsPerDay < free.questionsPerDay);
  assert.ok(guest.summariesPerMonth < free.summariesPerMonth);
  assert.equal(guest.unlimited, false);
});
