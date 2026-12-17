"use client";

import { ShieldCheck, Sparkles, Zap } from "lucide-react";
import { freeLimits } from "@/lib/app-types";
import PageHeader from "@/components/PageHeader";


export default function PremiumView({ plan }: { plan: "free" | "premium" }) {
  const isPremium = plan === "premium";
  return (
    <>
      <PageHeader
        title="Premium"
        desc="Free has limits on AI usage. Premium removes them."
        meta={<span className="plan-chip">{isPremium ? "Premium" : "Free"} plan</span>}
      />
      <div className="premium-hero">
        <div className="premium-kicker">
          <Sparkles size={13} /> StudyAI Premium
        </div>
        <h2>
          {isPremium
            ? "No limit on questions and summaries."
            : "No limits when you need them."}
        </h2>
        <p>
          {isPremium
            ? "Your account already has unlimited AI questions and summaries. Other usage limits do not apply."
            : "Premium is for people who use AI every day. In this version, activation is handled by the StudyAI team."}
        </p>
        <span className="safe-pill">
          <ShieldCheck size={12} />{" "}
          {isPremium ? "Premium active" : "Activation managed by the team"}
        </span>
      </div>
      <div className="premium-plan-grid">
        <section className={`panel${!isPremium ? " is-current" : ""}`}>
          <div className="premium-plan-head">
            <h3>Free</h3>
            {!isPremium && <span className="plan-badge">Current plan</span>}
          </div>
          <ul>
            <li>{Number(freeLimits.questionsPerDay)} AI questions per day</li>
            <li>{Number(freeLimits.summariesPerMonth)} summaries per month</li>
            <li>Planner, focus and CV with no limits</li>
          </ul>
        </section>
        <section className={`panel${isPremium ? " is-current" : ""}`}>
          <div className="premium-plan-head">
            <h3>Premium</h3>
            {isPremium && <span className="plan-badge">Current plan</span>}
          </div>
          <ul>
            <li>Unlimited AI questions</li>
            <li>Unlimited summaries</li>
            <li>Everything included in Free</li>
          </ul>
        </section>
      </div>
      <p className="legal-note">
        Automatic subscription is not active yet and no charges are made on
        this site. Premium activation is handled by the StudyAI team. If your
        account has already been activated, reload the page to update your plan.
      </p>
    </>
  );
}

