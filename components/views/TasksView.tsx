"use client";

import { useState } from "react";
import { Check, Clock3, X } from "lucide-react";
import type { Task } from "@/lib/app-types";
import { dueClass, dueLabel, orderedTasks } from "@/lib/date-utils";
import PageHeader from "@/components/PageHeader";
import TaskForm, { type NewTask } from "@/components/TaskForm";
import TaskMeta from "@/components/TaskMeta";


export default function TasksView({
  tasks,
  subjects,
  onCreate,
  toggle,
  remove,
}: {
  tasks: Task[];
  subjects: string[];
  onCreate: (task: NewTask) => void;
  toggle: (id: string) => void;
  remove: (id: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const visible = orderedTasks(
    tasks.filter(
      (task) =>
        filter === "all" || (filter === "open" ? !task.done : task.done),
    ),
  );
  return (
    <>
      <PageHeader
        title="Tarefas"
        desc="Divide o teu trabalho em passos pequenos. O prazo é opcional."
      />
      <section className="panel">
        <TaskForm subjects={subjects} onSubmit={onCreate} />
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
                <TaskMeta task={task} />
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
