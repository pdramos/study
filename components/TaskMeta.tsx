import type { Task } from "@/lib/app-types";
import { effectiveKind, isAssessment, kindLabel } from "@/lib/tasks.mjs";
import { SubjectDot } from "@/components/SubjectTone";

/**
 * Disciplina e tipo de uma tarefa, numa linha. Não mostra nada para uma
 * tarefa simples sem disciplina.
 */
export default function TaskMeta({ task }: { task: Task }) {
  const kind = effectiveKind(task);
  const showKind = kind !== "tarefa";
  if (!task.subject && !showKind) return null;
  return (
    <span className="task-meta-line">
      {showKind && (
        <span className={`task-kind${isAssessment(task) ? " is-assessment" : ""}`}>{kindLabel(kind)}</span>
      )}
      {task.subject && (
        <span className="task-subject">
          <SubjectDot subject={task.subject} />
          {task.subject}
        </span>
      )}
    </span>
  );
}
