"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clock3, Plus, X } from "lucide-react";
import type { SavedState } from "@/lib/app-types";
import { dayKey, dueClass, dueLabel, orderedTasks, taskDateKey } from "@/lib/date-utils";
import PageHeader from "@/components/PageHeader";
import TaskForm, { type NewTask } from "@/components/TaskForm";
import TaskMeta from "@/components/TaskMeta";


export default function CalendarView({
  state,
  onCreate,
}: {
  state: SavedState;
  onCreate: (task: NewTask) => void;
}) {
  const [offset, setOffset] = useState(0);
  const [form, setForm] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  // Chave do dia atual; atualiza ao voltar à página (ex.: depois da meia-noite).
  const [todayKey, setTodayKey] = useState(() => dayKey(new Date()));
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") setTodayKey(dayKey(new Date()));
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const days = useMemo(() => {
    const now = new Date();
    const month = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    // A semana começa à segunda-feira (Portugal).
    const first = (month.getDay() + 6) % 7;
    const count = new Date(
      month.getFullYear(),
      month.getMonth() + 1,
      0,
    ).getDate();
    const entries = Array.from({ length: first }, (_, i) => ({
      n: 0,
      key: `p${i}`,
    })).concat(
      Array.from({ length: count }, (_, i) => ({ n: i + 1, key: `d${i}` })),
    );
    while (entries.length % 7)
      entries.push({ n: 0, key: `f${entries.length}` });
    return { month, entries };
    // todayKey força o recálculo quando muda o dia.
  }, [offset, todayKey]);
  const monthPrefix = `${days.month.getFullYear()}-${String(
    days.month.getMonth() + 1,
  ).padStart(2, "0")}`;
  return (
    <>
      <PageHeader
        title="Calendário"
        desc="Um olhar tranquilo à tua semana e ao que aí vem."
        action={
          <button
            ref={toggleRef}
            className={form ? "secondary" : "primary"}
            onClick={() => setForm(!form)}
            aria-expanded={form}
          >
            {form ? <X size={18} /> : <Plus size={18} />}
            {form ? "Fechar" : "Marcar teste ou prazo"}
          </button>
        }
      />
      {form && (
        <section className="panel event-form" aria-label="Marcar teste ou prazo">
          <TaskForm
            subjects={state.subjects}
            requireDate
            defaults={{ kind: "teste" }}
            submitLabel="Guardar"
            titleLabel="Nome do teste ou prazo"
            autoFocus
            onSubmit={(task) => {
              onCreate(task);
              setForm(false);
              window.requestAnimationFrame(() => toggleRef.current?.focus());
            }}
          />
        </section>
      )}
      <section className="panel calendar-panel">
        <div className="calendar-controls">
          <button
            type="button"
            className="icon-btn"
            aria-label="Mês anterior"
            onClick={() => setOffset((o) => o - 1)}
          >
            <ChevronLeft />
          </button>
          <strong>
            {days.month.toLocaleDateString("pt-PT", {
              month: "long",
              year: "numeric",
            })}
          </strong>
          <button
            type="button"
            className="icon-btn"
            aria-label="Mês seguinte"
            onClick={() => setOffset((o) => o + 1)}
          >
            <ChevronRight />
          </button>
          <button className="secondary" onClick={() => setOffset(0)}>
            Hoje
          </button>
        </div>
        <div className="calendar-grid weekdays">
          {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="calendar-grid">
          {days.entries.map((day) => (
            <div
              className={`calendar-day ${!day.n ? "muted" : ""} ${day.n > 0 && `${monthPrefix}-${String(day.n).padStart(2, "0")}` === todayKey ? "today" : ""}`}
              key={day.key}
            >
              {day.n || ""}
              {day.n > 0 &&
                state.tasks.some(
                  (t) =>
                    !t.done &&
                    taskDateKey(t) ===
                      `${monthPrefix}-${String(day.n).padStart(2, "0")}`,
                ) && <i className="event-dot" />}
            </div>
          ))}
        </div>
      </section>
      <div className="section-head">
        <h2>Próximos prazos</h2>
        <span className="subtle">
          {state.tasks.filter((task) => !task.done).length === 1
            ? "1 tarefa"
            : `${state.tasks.filter((task) => !task.done).length} tarefas`}
        </span>
      </div>
      <section className="panel">
        {state.tasks.filter((task) => !task.done).length ? (
          orderedTasks(state.tasks.filter((task) => !task.done)).map((task) => (
            <div key={task.id} className="task-full calendar-task">
              <div className="agenda-line" />
              <div className="task-content">
                <strong>{task.title}</strong>
                <TaskMeta task={task} />
              </div>
              <span className={dueClass(task, "task-date")}>
                <Clock3 />
                {dueLabel(task)}
              </span>
            </div>
          ))
        ) : (
          <div className="empty">
            Ainda não há prazos. Marca o próximo teste para começares.
          </div>
        )}
      </section>
    </>
  );
}
