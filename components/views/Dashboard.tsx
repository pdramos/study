"use client";

import { ArrowRight, Check, Plus } from "lucide-react";
import type { SavedState, ThemeColor, View } from "@/lib/app-types";
import GoalCard from "@/components/GoalCard";
import TaskMeta from "@/components/TaskMeta";
import {
  addDaysToKey,
  dayKey,
  daysBetweenKeys,
  dueClass,
  dueLabel,
  orderedTasks,
  taskDateKey,
} from "@/lib/date-utils";

/**
 * "Hoje": uma coisa de cada vez. Primeiro o objetivo pessoal, depois a tarefa
 * para agora, as próximas três e uma linha de progresso. O resto vive nas
 * outras abas.
 */
export default function Dashboard({
  state,
  go,
  startStudy,
  toggleTask,
  assistantReady,
  onSaveGoal,
}: {
  state: SavedState;
  go: (view: View) => void;
  startStudy: (subject?: string) => void;
  toggleTask: (id: string) => void;
  assistantReady: boolean;
  onSaveGoal: (goal: string, motto: string, color: ThemeColor) => void;
}) {
  const todayKey = dayKey(new Date());
  const pending = orderedTasks(state.tasks.filter((task) => !task.done));
  const [priority, ...rest] = pending;
  const upcoming = rest.slice(0, 3);
  const weeklyMinutes = Object.entries(state.studyLog)
    .filter(([date]) => date >= addDaysToKey(todayKey, -6))
    .reduce((total, [, minutes]) => total + minutes, 0);
  const todayLong = new Intl.DateTimeFormat("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Lisbon",
  }).format(new Date());
  const firstName = (state.name || "").split(" ")[0] || "Estudante";

  const priorityKey = priority ? taskDateKey(priority) : null;
  const daysLeft = priorityKey ? daysBetweenKeys(todayKey, priorityKey) : null;
  const priorityWhen =
    daysLeft === null
      ? "Sem prazo"
      : daysLeft < 0
        ? `Atrasada ${-daysLeft} ${daysLeft === -1 ? "dia" : "dias"}`
        : daysLeft === 0
          ? "É para hoje"
          : daysLeft === 1
            ? "É para amanhã"
            : `Faltam ${daysLeft} dias`;

  return (
    <div className="today-page">
      <header className="today-head">
        <p className="today-date">{todayLong.charAt(0).toUpperCase() + todayLong.slice(1)}</p>
        <h1 className="view-title" tabIndex={-1}>
          Olá, {firstName}.
        </h1>
      </header>

      <GoalCard
        goal={state.goal}
        motto={state.motto}
        color={state.themeColor}
        onSave={onSaveGoal}
      />

      <section className="focus" aria-labelledby="focus-title">
        <p className="focus-label">Agora</p>
        {priority ? (
          <>
            <h2 id="focus-title" className="focus-title">
              {priority.title}
            </h2>
            <p className="focus-meta">
              <TaskMeta task={priority} />
              <span className={`focus-when${daysLeft !== null && daysLeft <= 1 ? " is-urgent" : ""}`}>
                {priorityWhen}
              </span>
            </p>
            <div className="focus-actions">
              {assistantReady ? (
                <button className="primary" onClick={() => startStudy(priority.subject || "Geral")}>
                  Começar a estudar <ArrowRight size={16} />
                </button>
              ) : (
                <button className="primary" onClick={() => go("tasks")}>
                  Abrir tarefas
                </button>
              )}
              <button className="secondary" onClick={() => toggleTask(priority.id)}>
                <Check size={16} /> Marcar como feita
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="focus-title" className="focus-title">
              Não tens nada pendente.
            </h2>
            <p className="focus-meta">
              <span>Escreve o próximo passo e ele aparece aqui.</span>
            </p>
            <div className="focus-actions">
              <button className="primary" onClick={() => go("tasks")}>
                <Plus size={16} /> Criar tarefa
              </button>
            </div>
          </>
        )}
      </section>

      {upcoming.length > 0 && (
        <section aria-labelledby="next-title">
          <div className="section-head">
            <h2 id="next-title">A seguir</h2>
            <button className="sub-link" onClick={() => go("tasks")}>
              Ver todas
            </button>
          </div>
          <ul className="next-list">
            {upcoming.map((task) => (
              <li key={task.id}>
                <button
                  className="next-check"
                  onClick={() => toggleTask(task.id)}
                  aria-label={`Marcar como feita: ${task.title}`}
                >
                  <Check size={14} />
                </button>
                <div className="next-main">
                  <strong>{task.title}</strong>
                  <TaskMeta task={task} />
                </div>
                <span className={dueClass(task, "next-due")}>{dueLabel(task)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <button className="today-progress" onClick={() => go("pomodoro")}>
        <span>
          Esta semana estudaste <strong>{formatMinutes(weeklyMinutes)}</strong>
          {state.streak > 0 && (
            <>
              {" "}e vais em <strong>{state.streak} {state.streak === 1 ? "dia" : "dias"} seguidos</strong>
            </>
          )}
          .
        </span>
        <span className="today-progress-link">Ver progresso</span>
      </button>
    </div>
  );
}

function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${minutes / 60} h`;
}
