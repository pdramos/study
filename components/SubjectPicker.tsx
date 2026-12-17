"use client";

import { useId, useState } from "react";
import { Plus } from "lucide-react";
import { MAX_SUBJECTS, cleanSubjectName, subjectSuggestions, toggleSubject } from "@/lib/subject-catalog.mjs";

/**
 * Escolher disciplinas com toques: as do ano escolar aparecem como chips e
 * uma disciplina que falte escreve-se em "Outra". Com `name`, também envia a
 * lista num campo escondido (formulários sem estado, como o registo).
 */
export default function SubjectPicker({
  value,
  onChange,
  year,
  name,
  legend = "Subjects",
}: {
  value: string[];
  onChange: (subjects: string[]) => void;
  year: string;
  name?: string;
  legend?: string;
}) {
  const id = useId();
  const [other, setOther] = useState("");
  const suggestions = subjectSuggestions(year);
  const lower = (text: string) => text.toLocaleLowerCase("en-US");
  // As já escolhidas que não estão nas sugestões deste ano continuam à vista.
  const extra = value.filter((subject) => !suggestions.some((item) => lower(item) === lower(subject)));
  const options = [...suggestions, ...extra];
  const full = value.length >= MAX_SUBJECTS;

  function addOther() {
    const clean = cleanSubjectName(other);
    if (!clean) return;
    if (!value.some((subject) => lower(subject) === lower(clean))) onChange(toggleSubject(value, clean));
    setOther("");
  }

  return (
    <fieldset className="choice-row subject-picker">
      <legend>
        {legend}{" "}
        <span className="subject-picker-count">
          ({value.length} of {MAX_SUBJECTS})
        </span>
      </legend>
      {name && <input type="hidden" name={name} value={value.join(",")} />}
      {options.length > 0 && (
        <div>
          {options.map((subject) => {
            const checked = value.some((item) => lower(item) === lower(subject));
            return (
              <label key={subject} className="choice-chip">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && full}
                  onChange={() => onChange(toggleSubject(value, subject))}
                />
                <span>{subject}</span>
              </label>
            );
          })}
        </div>
      )}
      <div className="subject-picker-other">
        <label htmlFor={`${id}-other`} className="sr-only">
          Another subject
        </label>
        <input
          id={`${id}-other`}
          className="input"
          value={other}
          maxLength={50}
          disabled={full}
          placeholder={suggestions.length ? "Another subject…" : "Type a subject…"}
          onChange={(event) => setOther(event.target.value)}
          onKeyDown={(event) => {
            // Enter acrescenta a disciplina em vez de enviar o formulário.
            if (event.key === "Enter") {
              event.preventDefault();
              addOther();
            }
          }}
        />
        <button type="button" className="secondary" onClick={addOther} disabled={full || !cleanSubjectName(other)}>
          <Plus size={18} /> Add
        </button>
      </div>
      {full && <p className="field-hint">You have reached the maximum of {MAX_SUBJECTS} subjects.</p>}
    </fieldset>
  );
}
