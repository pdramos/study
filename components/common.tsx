"use client";

import { CalendarDays } from "lucide-react";
import type { Task } from "@/lib/app-types";
import { dueLabel, taskDueTone } from "@/lib/date-utils";

/** Prazo de uma tarefa, com cor consoante o estado (atrasada, hoje, amanhã). */
export function TaskDate({ task }: { task: Task }) {
  const tone = task.done ? "" : taskDueTone(task);
  return (
    <span className={`task-date${tone ? ` is-${tone}` : ""}`}>
      <CalendarDays />
      {dueLabel(task)}
    </span>
  );
}

/** Botão de ação em ícone, com alvo de toque adequado. */
export function IconAction({
  label,
  onClick,
  tone = "muted",
  children,
}: {
  label: string;
  onClick: () => void;
  tone?: "muted" | "danger" | "success";
  children: React.ReactNode;
}) {
  const className =
    tone === "danger"
      ? "task-delete"
      : tone === "success"
        ? "task-quick-done"
        : "task-tool";
  return (
    <button
      type="button"
      className={className}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}
