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
    label: "Text size",
    hint: "Makes all text in the app larger.",
    options: [["normal", "Normal"], ["large", "Large"], ["xlarge", "Extra large"]],
  },
  {
    key: "font",
    label: "Font",
    hint: "Atkinson Hyperlegible: letters designed to be easy to tell apart, helpful for dyslexia and low vision.",
    options: [["default", "Default"], ["readable", "Highly readable"]],
  },
  {
    key: "spacing",
    label: "Line spacing",
    hint: "More space between lines and letters.",
    options: [["normal", "Normal"], ["relaxed", "Wide"]],
  },
  {
    key: "contrast",
    label: "Contrast",
    hint: "Stronger text and borders.",
    options: [["normal", "Normal"], ["high", "High"]],
  },
  {
    key: "motion",
    label: "Animations",
    hint: "Reduces motion and transitions.",
    options: [["normal", "Normal"], ["reduced", "Reduced"]],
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
        aria-label="Accessibility: adjust text, contrast and animations"
      >
        <Accessibility size={22} aria-hidden="true" />
        <span className="a11y-fab-label">Accessibility</span>
      </button>
      {open && (
        <div ref={panelRef} id={panelId} className="a11y-panel" role="dialog" aria-label="Accessibility options">
          <div className="a11y-panel-head">
            <h2>Accessibility</h2>
            <button type="button" className="a11y-close" onClick={() => { setOpen(false); openerRef.current?.focus(); }} aria-label="Close">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <p className="a11y-note">Your choices are saved on this device.</p>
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
            <RotateCcw size={16} aria-hidden="true" /> Reset to defaults
          </button>
        </div>
      )}
    </div>
  );
}
