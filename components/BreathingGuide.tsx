"use client";

import { useEffect, useState } from "react";
import { Wind } from "lucide-react";
import { breathingPhaseAt } from "@/lib/a11y-prefs.mjs";

/** Pausa guiada de respiração (4-4-6) para os intervalos do Pomodoro: bem-estar e menos stress. */
export default function BreathingGuide() {
  const [active, setActive] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [active]);

  const phase = breathingPhaseAt(elapsed);

  if (!active) {
    return (
      <button type="button" className="secondary breathing-start" onClick={() => { setElapsed(0); setActive(true); }}>
        <Wind size={16} aria-hidden="true" /> Respirar 1 minuto
      </button>
    );
  }

  return (
    <div className="breathing" role="group" aria-label="Exercício de respiração guiada">
      <div className={`breathing-orb is-${phase.id}`} aria-hidden="true" />
      <p className="breathing-label" role="status" aria-live="polite">
        {phase.label}
      </p>
      <p className="breathing-count" aria-hidden="true">{phase.remaining}</p>
      <button type="button" className="secondary" onClick={() => setActive(false)}>
        Terminar
      </button>
    </div>
  );
}
