"use client";

import { useState } from "react";
import { Check, Pencil } from "lucide-react";
import type { ThemeColor } from "@/lib/app-types";
import { THEME_COLORS } from "@/lib/app-types";

/**
 * O "caderno" do estudante: o objetivo, a frase e a cor da capa, que também
 * passa a ser a cor da app. Edita-se no próprio cartão.
 */
export default function GoalCard({
  goal,
  motto,
  color,
  onSave,
  headingLevel = 2,
}: {
  goal?: string;
  motto?: string;
  color?: ThemeColor;
  onSave: (goal: string, motto: string, color: ThemeColor) => void;
  /** 3 quando o cartão está dentro de uma secção que já tem um h2. */
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const [editing, setEditing] = useState(false);
  const [draftGoal, setDraftGoal] = useState(goal || "");
  const [draftMotto, setDraftMotto] = useState(motto || "");
  const [draftColor, setDraftColor] = useState<ThemeColor>(color || "blue");

  const open = () => {
    setDraftGoal(goal || "");
    setDraftMotto(motto || "");
    setDraftColor(color || "blue");
    setEditing(true);
  };

  if (editing) {
    return (
      <form
        className="goal-card is-editing"
        data-color={draftColor}
        onSubmit={(event) => {
          event.preventDefault();
          onSave(draftGoal.trim(), draftMotto.trim(), draftColor);
          setEditing(false);
        }}
      >
        <label className="goal-field">
          <span>O meu objetivo</span>
          <input
            value={draftGoal}
            onChange={(event) => setDraftGoal(event.target.value)}
            maxLength={80}
            placeholder="Ex.: Ter 17 a Matemática"
            autoFocus
          />
        </label>
        <label className="goal-field">
          <span>Uma frase que me motiva</span>
          <input
            value={draftMotto}
            onChange={(event) => setDraftMotto(event.target.value)}
            maxLength={100}
            placeholder="Ex.: Um bocadinho todos os dias."
          />
        </label>
        <fieldset className="goal-colors">
          <legend>Cor do caderno</legend>
          <div>
            {THEME_COLORS.map((option) => (
              <label key={option.id} className="goal-swatch" data-color={option.id}>
                <input
                  type="radio"
                  name="goal-color"
                  value={option.id}
                  checked={draftColor === option.id}
                  onChange={() => setDraftColor(option.id)}
                />
                <span aria-hidden="true">{draftColor === option.id && <Check size={16} />}</span>
                <span className="sr-only">{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="goal-actions">
          <button type="submit" className="goal-save">
            Guardar
          </button>
          <button type="button" className="goal-cancel" onClick={() => setEditing(false)}>
            Cancelar
          </button>
        </div>
      </form>
    );
  }

  if (!goal) {
    return (
      <section className="goal-card is-empty" aria-label="O teu objetivo">
        <p className="goal-label">O meu objetivo</p>
        <Heading className="goal-text">O que queres conseguir este ano?</Heading>
        <p className="goal-motto">
          Escreve um objetivo e escolhe a cor do teu caderno. Aparece aqui
          sempre que abres a StudyAI.
        </p>
        <button type="button" className="goal-save" onClick={open}>
          Escrever o meu objetivo
        </button>
      </section>
    );
  }

  return (
    <section className="goal-card" aria-label="O teu objetivo">
      <p className="goal-label">O meu objetivo</p>
      <Heading className="goal-text">{goal}</Heading>
      {motto && <p className="goal-motto">{motto}</p>}
      <button type="button" className="goal-edit" onClick={open} aria-label="Editar objetivo, frase e cor">
        <Pencil size={16} />
      </button>
    </section>
  );
}
