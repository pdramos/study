"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Plus } from "lucide-react";
import type { TaskKind } from "@/lib/app-types";
import { TASK_KINDS } from "@/lib/tasks.mjs";
import { addDaysToKey, dayKey } from "@/lib/date-utils";

export type NewTask = {
  title: string;
  subject: string;
  kind: TaskKind;
  date?: string;
};

type DueChoice = "none" | "today" | "tomorrow" | "pick";

/**
 * Formulário único para criar tarefas, testes e trabalhos (usado em Tarefas e
 * no Calendário). Tipo, disciplina e prazo escolhem-se com toques; as opções
 * só aparecem quando o aluno começa a escrever.
 */
export default function TaskForm({
  subjects,
  onSubmit,
  defaults,
  requireDate = false,
  submitLabel = "Adicionar",
  titleLabel = "O que tens de fazer?",
  autoFocus = false,
  startExpanded = false,
  onCancel,
  onTitleChange,
}: {
  subjects: string[];
  onSubmit: (task: NewTask) => void;
  defaults?: Partial<NewTask>;
  requireDate?: boolean;
  submitLabel?: string;
  titleLabel?: string;
  autoFocus?: boolean;
  /** Mostra logo todas as opções (ao editar uma tarefa existente). */
  startExpanded?: boolean;
  onCancel?: () => void;
  /** Acompanha o título escrito (para não se perder ao trocar de vista). */
  onTitleChange?: (title: string) => void;
}) {
  const id = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const initialKind = defaults?.kind || "tarefa";
  const initialSubject = defaults?.subject || "";
  const [title, setTitle] = useState(defaults?.title || "");
  const [kind, setKind] = useState<TaskKind>(initialKind);
  const [subject, setSubject] = useState(initialSubject);
  const [due, setDue] = useState<DueChoice>(() => {
    // Uma data já escolhida (ex.: "+" num dia do Calendário) acende o chip certo.
    if (defaults?.date) {
      const now = dayKey(new Date());
      if (defaults.date === now) return "today";
      if (defaults.date === addDaysToKey(now, 1)) return "tomorrow";
      return "pick";
    }
    return requireDate ? "pick" : "none";
  });
  const [date, setDate] = useState(defaults?.date || "");
  const [titleError, setTitleError] = useState("");
  const [dateError, setDateError] = useState("");
  const [touched, setTouched] = useState(false);
  // O aluno ainda não mexeu no prazo: um "Hoje"/"Amanhã" vindo de defaults.date
  // continua a ser essa data, mesmo que passe a meia-noite com o formulário aberto.
  const [dueTouched, setDueTouched] = useState(false);
  const expanded = requireDate || startExpanded || touched || title.trim().length > 0;

  useEffect(() => {
    if (autoFocus) titleRef.current?.focus();
  }, [autoFocus]);

  const today = dayKey(new Date());
  // Enquanto o aluno não mexe no prazo, vale a data recebida, e o chip aceso
  // acompanha o dia de hoje (depois da meia-noite "Hoje" passa a "Escolher data").
  const pristineDate = !dueTouched && defaults?.date ? defaults.date : null;
  const shownDue: DueChoice = pristineDate
    ? pristineDate === today
      ? "today"
      : pristineDate === addDaysToKey(today, 1)
        ? "tomorrow"
        : "pick"
    : due;
  const resolvedDate = pristineDate
    ? pristineDate
    : due === "today"
        ? today
        : due === "tomorrow"
          ? addDaysToKey(today, 1)
          : due === "pick"
            ? date
            : "";

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      setTitleError("Escreve o que tens de fazer.");
      titleRef.current?.focus();
      return;
    }
    if ((requireDate || shownDue === "pick") && !resolvedDate) {
      setDateError("Escolhe a data.");
      dateRef.current?.focus();
      return;
    }
    onSubmit({ title: title.trim(), subject, kind, date: resolvedDate || undefined });
    // Recomeça do zero: o tipo e a disciplina da tarefa anterior não passam,
    // escondidos, para a seguinte.
    setTitle("");
    onTitleChange?.("");
    setKind(initialKind);
    setSubject(initialSubject);
    setTitleError("");
    setDateError("");
    setTouched(false);
    if (!requireDate) {
      setDue("none");
      setDate("");
    }
    titleRef.current?.focus();
  }

  const dueOptions: [DueChoice, string][] = [
    ...(requireDate ? [] : ([["none", "Sem prazo"]] as [DueChoice, string][])),
    ["today", "Hoje"],
    ["tomorrow", "Amanhã"],
    ["pick", "Escolher data"],
  ];

  return (
    <form className="task-form" onSubmit={submit} noValidate>
      <label htmlFor={`${id}-title`} className="task-form-label">
        {titleLabel}
      </label>
      <input
        ref={titleRef}
        id={`${id}-title`}
        className="input task-form-input"
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
          onTitleChange?.(event.target.value);
          if (event.target.value) {
            setTouched(true);
            setTitleError("");
          }
        }}
        placeholder={kind === "teste" || kind === "exame" ? "Ex.: Teste de Matemática" : "Ex.: Fazer a ficha 3"}
        maxLength={140}
        aria-invalid={Boolean(titleError)}
        aria-describedby={titleError ? `${id}-title-error` : undefined}
      />
      {titleError && (
        <p className="task-form-error" id={`${id}-title-error`} role="alert">
          {titleError}
        </p>
      )}

      {expanded && (
        <>
          <fieldset className="choice-row">
            <legend>Tipo</legend>
            <div>
              {TASK_KINDS.map((option) => (
                <label key={option.id} className="choice-chip">
                  <input
                    type="radio"
                    name={`${id}-kind`}
                    checked={kind === option.id}
                    onChange={() => setKind(option.id as TaskKind)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {subjects.length > 0 && (
            <fieldset className="choice-row">
              <legend>Disciplina</legend>
              <div>
                <label className="choice-chip">
                  <input type="radio" name={`${id}-subject`} checked={subject === ""} onChange={() => setSubject("")} />
                  <span>Nenhuma</span>
                </label>
                {subjects.map((name) => (
                  <label key={name} className="choice-chip">
                    <input type="radio" name={`${id}-subject`} checked={subject === name} onChange={() => setSubject(name)} />
                    <span>{name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className="choice-row">
            <legend>{requireDate ? "Data" : "Prazo"}</legend>
            <div>
              {dueOptions.map(([value, label]) => (
                <label key={value} className="choice-chip">
                  <input
                    type="radio"
                    name={`${id}-due`}
                    checked={shownDue === value}
                    onChange={() => {
                      setDue(value);
                      setDueTouched(true);
                      setDateError("");
                    }}
                  />
                  <span>{label}</span>
                </label>
              ))}
              {shownDue === "pick" && (
                <input
                  ref={dateRef}
                  className="input task-form-date"
                  type="date"
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    setDue("pick");
                    setDueTouched(true);
                    if (event.target.value) setDateError("");
                  }}
                  aria-label={requireDate ? "Data (obrigatória)" : "Data"}
                  aria-required={requireDate || undefined}
                  aria-invalid={Boolean(dateError)}
                  aria-describedby={dateError ? `${id}-date-error` : undefined}
                />
              )}
            </div>
          </fieldset>
          {dateError && (
            <p className="task-form-error" id={`${id}-date-error`} role="alert">
              {dateError}
            </p>
          )}
        </>
      )}

      <div className="task-form-actions">
        <button className="primary task-form-submit" type="submit">
          {!onCancel && <Plus size={18} />} {submitLabel}
        </button>
        {onCancel && (
          <button className="secondary" type="button" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
