"use client";

import { useState } from "react";
import { Check, Clock3, Plus, X } from "lucide-react";
import type { Task } from "@/lib/app-types";
import { dayKey, daysBetweenKeys, dueClass, dueLabel, orderedTasks, taskDateKey } from "@/lib/date-utils";


export default function TasksView({
  tasks,
  draft,
  setDraft,
  add,
  toggle,
  remove,
}: {
  tasks: Task[];
  draft: string;
  setDraft: (v: string) => void;
  add: (date?: string) => void;
  toggle: (id: string) => void;
  remove: (id: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [dueDate, setDueDate] = useState("");
  const visible = orderedTasks(
    tasks.filter(
      (task) =>
        filter === "all" || (filter === "open" ? !task.done : task.done),
    ),
  );
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Organizar</div>
          <h1 className="view-title">Tarefas</h1>
          <p className="view-desc">
            Divide o teu trabalho em passos pequenos. O prazo é opcional.
          </p>
        </div>
      </div>
      <div className="head-meta" aria-label="Resumo das tarefas">
        <strong>{tasks.filter((t) => !t.done).length}</strong>{" "}
        {tasks.filter((t) => !t.done).length === 1 ? "tarefa aberta" : "tarefas abertas"}
        <span className="dot">·</span>
        <strong>
          {
            tasks.filter(
              (t) => !t.done && taskDateKey(t) && daysBetweenKeys(dayKey(new Date()), taskDateKey(t) as string) < 0,
            ).length
          }
        </strong>{" "}
        atrasadas
        <span className="dot">·</span>
        <strong>
          {
            tasks.filter(
              (t) => !t.done && taskDateKey(t) === dayKey(new Date()),
            ).length
          }
        </strong>{" "}
        hoje
      </div>
      <section className="panel">
        <form
          className="task-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            add(dueDate || undefined);
            setDueDate("");
          }}
        >
          <input
            className="input task-title-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="O que precisas de fazer?"
            aria-label="Nova tarefa"
          />
          <label className="task-due-field">
            <span>Prazo (opcional)</span>
            <input
              className="input"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-label="Prazo da tarefa, opcional"
            />
          </label>
          <button className="primary">
            <Plus size={15} /> Adicionar
          </button>
        </form>
        <div className="task-filter">
          <button
            className={filter === "all" ? "selected" : ""}
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            Todas <span>{tasks.length}</span>
          </button>
          <button
            className={filter === "open" ? "selected" : ""}
            aria-pressed={filter === "open"}
            onClick={() => setFilter("open")}
          >
            Pendentes <span>{tasks.filter((t) => !t.done).length}</span>
          </button>
          <button
            className={filter === "done" ? "selected" : ""}
            aria-pressed={filter === "done"}
            onClick={() => setFilter("done")}
          >
            Concluídas <span>{tasks.filter((t) => t.done).length}</span>
          </button>
        </div>
        {visible.length ? (
          visible.map((task) => (
            <div className="task-full" key={task.id}>
              <button
                className="check-hit"
                onClick={() => toggle(task.id)}
                aria-label={
                  task.done ? "Marcar como pendente" : "Concluir tarefa"
                }
                aria-pressed={task.done}
              >
                <span className={"check " + (task.done ? "done" : "")}>
                  {task.done && <Check />}
                </span>
              </button>
              <div className="task-content">
                <strong
                  style={{
                    textDecoration: task.done ? "line-through" : "none",
                    opacity: task.done ? 0.55 : 1,
                  }}
                >
                  {task.title}
                </strong>
                <small>{task.subject}</small>
              </div>
              <span className={dueClass(task, "task-date")}>
                <Clock3 />
                {dueLabel(task)}
              </span>
              {task.done && (
                <button
                  className="task-delete"
                  onClick={() => remove(task.id)}
                  aria-label={`Eliminar tarefa: ${task.title}`}
                  title="Eliminar tarefa"
                >
                  <X size={14} />
                </button>
              )}
              {!task.done && (
                <>
                  <button
                    className="task-quick-done"
                    onClick={() => toggle(task.id)}
                    aria-label={`Concluir tarefa: ${task.title}`}
                    title="Concluir"
                  >
                    <Check size={14} />
                  </button>
                  <button
                    className="task-delete"
                    onClick={() => remove(task.id)}
                    aria-label={`Eliminar tarefa: ${task.title}`}
                    title="Eliminar tarefa"
                  >
                    <X size={14} />
                  </button>
                </>
              )}
            </div>
          ))
        ) : (
          <div className="empty">
            {filter === "done"
              ? "Ainda não concluíste tarefas nesta lista."
              : "Ainda não tens tarefas pendentes. Adiciona o primeiro passo acima."}
          </div>
        )}
      </section>
    </>
  );
}
