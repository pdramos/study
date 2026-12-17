"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Accessibility, RotateCcw, X } from "lucide-react";
import {
  A11Y_STORAGE_KEY,
  DEFAULT_A11Y,
  a11yAttributes,
  isDefaultA11y,
  parseStoredA11y,
} from "@/lib/a11y-prefs.mjs";

type Prefs = typeof DEFAULT_A11Y;

const GROUPS: {
  key: keyof Prefs;
  label: string;
  hint: string;
  options: [string, string][];
}[] = [
  {
    key: "size",
    label: "Tamanho do texto",
    hint: "Aumenta todo o texto da aplicação.",
    options: [["normal", "Normal"], ["large", "Grande"], ["xlarge", "Muito grande"]],
  },
  {
    key: "font",
    label: "Tipo de letra",
    hint: "Atkinson Hyperlegible: letras desenhadas para se distinguirem bem, útil na dislexia e baixa visão.",
    options: [["default", "Predefinido"], ["readable", "Muito legível"]],
  },
  {
    key: "spacing",
    label: "Espaçamento das linhas",
    hint: "Mais espaço entre linhas e letras.",
    options: [["normal", "Normal"], ["relaxed", "Amplo"]],
  },
  {
    key: "contrast",
    label: "Contraste",
    hint: "Texto e bordas mais fortes.",
    options: [["normal", "Normal"], ["high", "Alto"]],
  },
  {
    key: "motion",
    label: "Animações",
    hint: "Reduz movimento e transições.",
    options: [["normal", "Normais"], ["reduced", "Reduzidas"]],
  },
];

function applyToDocument(prefs: Prefs) {
  const root = document.documentElement;
  for (const [name, value] of Object.entries(a11yAttributes(prefs))) {
    root.setAttribute(name, value as string);
  }
}

export default function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>({ ...DEFAULT_A11Y });
  const panelId = useId();
  const openerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stored: Prefs;
    try {
      stored = parseStoredA11y(window.localStorage.getItem(A11Y_STORAGE_KEY)) as Prefs;
    } catch {
      stored = { ...DEFAULT_A11Y };
    }
    // Respeita a preferência do sistema quando o estudante ainda não escolheu nada.
    if (isDefaultA11y(stored) && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      stored = { ...stored, motion: "reduced" };
    }
    setPrefs(stored);
    applyToDocument(stored);
  }, []);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>("input, button")?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        openerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function update(next: Prefs) {
    setPrefs(next);
    applyToDocument(next);
    try {
      window.localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }

  return (
    <div className="a11y-root">
      <button
        ref={openerRef}
        type="button"
        className="a11y-fab"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Acessibilidade: ajustar texto, contraste e animações"
      >
        <Accessibility size={22} aria-hidden="true" />
        <span className="a11y-fab-label">Acessibilidade</span>
      </button>
      {open && (
        <div ref={panelRef} id={panelId} className="a11y-panel" role="dialog" aria-label="Opções de acessibilidade">
          <div className="a11y-panel-head">
            <h2>Acessibilidade</h2>
            <button type="button" className="a11y-close" onClick={() => { setOpen(false); openerRef.current?.focus(); }} aria-label="Fechar">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <p className="a11y-note">As escolhas ficam guardadas neste dispositivo.</p>
          {GROUPS.map((group) => (
            <fieldset key={group.key} className="a11y-group">
              <legend>{group.label}</legend>
              <div className="a11y-options">
                {group.options.map(([value, label]) => (
                  <label key={value} className={prefs[group.key] === value ? "is-on" : ""}>
                    <input
                      type="radio"
                      name={`a11y-${group.key}`}
                      value={value}
                      checked={prefs[group.key] === value}
                      onChange={() => update({ ...prefs, [group.key]: value })}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <small>{group.hint}</small>
            </fieldset>
          ))}
          <button type="button" className="secondary a11y-reset" onClick={() => update({ ...DEFAULT_A11Y })} disabled={isDefaultA11y(prefs)}>
            <RotateCcw size={16} aria-hidden="true" /> Repor predefinições
          </button>
        </div>
      )}
    </div>
  );
}
