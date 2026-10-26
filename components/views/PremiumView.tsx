"use client";

import { ShieldCheck, Sparkles, Zap } from "lucide-react";
import { freeLimits } from "@/lib/app-types";


export default function PremiumView({ plan }: { plan: "free" | "premium" }) {
  const isPremium = plan === "premium";
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Conta · plano</div>
          <h1 className="view-title">Premium</h1>
          <p className="view-desc">
            O Free tem limites de utilização da IA. O Premium remove esses
            limites.
          </p>
        </div>
        <span className="plan-chip">
          Plano {isPremium ? "Premium" : "Free"}
        </span>
      </div>
      <div className="premium-hero">
        <div className="premium-kicker">
          <Sparkles size={13} /> StudyAI Premium
        </div>
        <h2>
          {isPremium
            ? "Sem limite de perguntas e resumos."
            : "Sem limite quando precisares."}
        </h2>
        <p>
          {isPremium
            ? "A tua conta já tem perguntas à IA e resumos ilimitados. Os restantes limites de utilização não se aplicam."
            : "O Premium destina-se a quem usa a IA todos os dias. Nesta versão, a ativação é feita pela equipa StudyAI."}
        </p>
        <span className="safe-pill">
          <ShieldCheck size={12} />{" "}
          {isPremium ? "Premium ativo" : "Ativação gerida pela equipa"}
        </span>
      </div>
      <div className="premium-plan-grid">
        <section className={`panel${!isPremium ? " is-current" : ""}`}>
          <div className="premium-plan-head">
            <h3>Free</h3>
            {!isPremium && <span className="plan-badge">Plano atual</span>}
          </div>
          <ul>
            <li>{Number(freeLimits.questionsPerDay)} perguntas à IA por dia</li>
            <li>{Number(freeLimits.summariesPerMonth)} resumos por mês</li>
            <li>Tarefas, calendário, Pomodoro e currículo sem limite</li>
          </ul>
        </section>
        <section className={`panel${isPremium ? " is-current" : ""}`}>
          <div className="premium-plan-head">
            <h3>Premium</h3>
            {isPremium && <span className="plan-badge">Plano atual</span>}
          </div>
          <ul>
            <li>Perguntas à IA sem limite</li>
            <li>Resumos sem limite</li>
            <li>Tudo o que está incluído no Free</li>
          </ul>
        </section>
      </div>
      <p className="legal-note">
        A subscrição automática ainda não está ativa e não são feitas cobranças
        neste site. A ativação Premium é feita pela equipa StudyAI. Se a tua
        conta já foi ativada, recarrega a página para atualizar o plano.
      </p>
    </>
  );
}
