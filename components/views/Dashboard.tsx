"use client";

import { ArrowRight, BookOpen, Check, ChevronRight, Clock3, FileText, Sparkles } from "lucide-react";
import type { SavedState, View } from "@/lib/app-types";
import { subjectColors } from "@/lib/app-types";
import {
  addDaysToKey,
  dayKey,
  daysBetweenKeys,
  dueClass,
  dueLabel,
  formatDueDisplay,
  formatFullDate,
  orderedTasks,
  taskDateKey,
} from "@/lib/date-utils";

export default function Dashboard({
  state,
  go,
  startStudy,
  toggleTask,
  assistantReady,
}: {
  state: SavedState;
  go: (view: View) => void;
  startStudy: (subject?: string) => void;
  toggleTask: (id: string) => void;
  assistantReady: boolean;
}) {
  const pending = orderedTasks(state.tasks.filter((task) => !task.done));
  const priority = pending[0];
  const done = state.tasks.filter((task) => task.done).length;
  const weeklyMinutes = Object.entries(state.studyLog)
    .filter(([date]) => date >= addDaysToKey(dayKey(new Date()), -6))
    .reduce((total, [, minutes]) => total + minutes, 0);
  const timeLabel =
    weeklyMinutes >= 60
      ? `${Math.floor(weeklyMinutes / 60)}h ${String(weeklyMinutes % 60).padStart(2, "0")}m`
      : `${weeklyMinutes} min`;
  const todayKey = dayKey(new Date());
  const todayLong = new Intl.DateTimeFormat("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Lisbon",
  }).format(new Date());
  const todayTasks = pending.filter(
    (task) => taskDateKey(task) === todayKey,
  ).length;
  const openCount = pending.length;
  const priorityKey = priority ? taskDateKey(priority) : null;
  const priorityDifference = priorityKey
    ? daysBetweenKeys(todayKey, priorityKey)
    : null;
  const prioritySubject = priority?.subject || "Geral";
  const priorityColor =
    subjectColors[
      Math.max(
        0,
        state.subjects.findIndex((subject) => subject === prioritySubject),
      ) % subjectColors.length
    ];
  const priorityLabel =
    priorityDifference === null
      ? "Próxima prioridade"
      : priorityDifference < 0
        ? "Prioridade atrasada"
        : priorityDifference === 0
          ? "Prioridade de hoje"
          : "Próxima prioridade";
  const priorityWhy =
    priorityDifference === null
      ? "Sem prazo definido. Escolhe um momento para começar."
      : priorityDifference < 0
        ? "Está atrasada. Começa por aqui."
        : "É o prazo mais próximo. Começa por aqui.";

  return (
    <>
      <header className="page-head">
        <div className="eyebrow">Início · {todayLong}</div>
        <div className="page-head-row">
          <div>
            <h1 className="view-title">Hoje, {state.name}.</h1>
            <p className="view-desc">
              O teu plano de estudo, por ordem de prioridade.
            </p>
          </div>
          <div className="head-meta" aria-label="Resumo das tarefas">
            <strong>{openCount}</strong>{" "}
            {openCount === 1 ? "tarefa aberta" : "tarefas abertas"}
            <span className="dot">·</span>
            <strong>{todayTasks}</strong>{" "}
            {todayTasks === 1 ? "entrega hoje" : "entregas hoje"}
          </div>
        </div>
      </header>

      {priority ? (
        <section className="priority" aria-labelledby="priority-title">
          <div className="priority-main">
            <div className="priority-kicker">
              <span className="marker" />
              {priorityLabel}
              <span className="due-pill">{dueLabel(priority)}</span>
            </div>
            {priorityKey && (
              <p className="priority-date">{formatFullDate(priorityKey)}</p>
            )}
            <h2 id="priority-title">{priority.title}</h2>
            <p className="priority-meta">
              <span
                className="subject-dot"
                style={{ background: priorityColor }}
              />
              <span>{priority.subject}</span>
              <span className="meta-sep">·</span>
              <span className="with-icon">
                <Sparkles size={13} />
                {assistantReady
                  ? "Abre o assistente da disciplina"
                  : "Consulta a tarefa para continuares"}
              </span>
            </p>
            <p className="priority-why">{priorityWhy}</p>
          </div>
          <div className="priority-actions">
            <button
              className="primary"
              onClick={() =>
                assistantReady ? startStudy(priority.subject) : go("tasks")
              }
            >
              {assistantReady ? "Estudar agora" : "Abrir tarefa"}
              <ArrowRight size={15} />
            </button>
            <button className="text-btn" onClick={() => go("tasks")}>
              Ver tarefa
            </button>
          </div>
        </section>
      ) : (
        <section className="priority priority-empty">
          <div className="priority-main">
            <div className="priority-kicker">
              <span className="marker" />
              Tudo em dia
            </div>
            <h2>Não tens tarefas abertas.</h2>
            <p className="priority-meta">
              Cria o próximo passo para dares início ao teu plano.
            </p>
          </div>
          <div className="priority-actions">
            <button className="primary" onClick={() => go("tasks")}>
              Criar tarefa <ArrowRight size={15} />
            </button>
          </div>
        </section>
      )}

      <section className="quick-section" aria-labelledby="quick-title">
        <div className="section-head">
          <h2 id="quick-title">Estudar agora</h2>
        </div>
        <div className="quick-grid">
          <button className="quick-card" onClick={() => go("chat")} aria-label="Abrir o assistente de estudo">
            <span className="quick-icon">
              <Sparkles />
            </span>
            <span className="quick-copy">
              <strong>Assistente</strong>
              <small>Explicações passo a passo</small>
            </span>
            <ChevronRight className="quick-arrow" />
          </button>
          <button className="quick-card" onClick={() => go("summaries")} aria-label="Abrir os resumos">
            <span className="quick-icon green">
              <FileText />
            </span>
            <span className="quick-copy">
              <strong>Resumos</strong>
              <small>Criar a partir de apontamentos</small>
            </span>
            <ChevronRight className="quick-arrow" />
          </button>
          <button className="quick-card" onClick={() => go("subjects")} aria-label="Abrir as disciplinas">
            <span className="quick-icon yellow">
              <BookOpen />
            </span>
            <span className="quick-copy">
              <strong>Disciplinas</strong>
              <small>
                {state.subjects.length
                  ? `${state.subjects.length} disciplinas`
                  : "Organiza as tuas matérias"}
              </small>
            </span>
            <ChevronRight className="quick-arrow" />
          </button>
        </div>
      </section>

      <div className="dash-grid">
        <section className="tasks-panel panel" aria-labelledby="next-title">
          <div className="section-head">
            <div>
              <h2 id="next-title">A seguir</h2>
              <p className="panel-title-note">Por ordem de prazo.</p>
            </div>
            <button className="sub-link" onClick={() => go("tasks")}>
              Ver todas as tarefas <ArrowRight />
            </button>
          </div>
          {pending.length ? (
            <ul className="task-list">
              {pending.slice(0, 3).map((task) => {
                return (
                  <li className="task-row" key={task.id}>
                    <button
                      className="task-check"
                      onClick={() => toggleTask(task.id)}
                      aria-label={`Concluir: ${task.title}`}
                    >
                      <span className="box">
                        <Check />
                      </span>
                    </button>
                    <div className="task-main">
                      <strong>{task.title}</strong>
                      <div className="task-meta">
                        <span className="task-subject">{task.subject}</span>
                        <span className="dot">·</span>
                        <span className={dueClass(task, "due")}>
                          <Clock3 />
                          {dueLabel(task)}
                        </span>
                      </div>
                    </div>
                    <button
                      className="task-arrow"
                      onClick={() => go("tasks")}
                      aria-label={`Abrir tarefas: ${task.title}`}
                    >
                      <ChevronRight />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty">
              Ainda não tens tarefas abertas. Cria o primeiro passo.
            </div>
          )}
        </section>

        <aside
          className="progress-panel panel"
          aria-labelledby="progress-title"
        >
          <div className="section-head">
            <h2 id="progress-title">O teu progresso</h2>
            <button className="sub-link" onClick={() => go("pomodoro")}>
              Estatísticas <ArrowRight />
            </button>
          </div>
          <div className="metrics">
            <div className="metric">
              <strong>{timeLabel}</strong>
              <span>esta semana</span>
            </div>
            <div className="metric">
              <strong>
                {done}/{state.tasks.length}
              </strong>
              <span>tarefas feitas</span>
            </div>
            <div className="metric">
              <strong>
                {state.streak} {state.streak === 1 ? "dia" : "dias"}
              </strong>
              <span>sequência</span>
            </div>
          </div>
          <div className="chart-head">
            <span>Últimos 7 dias</span>
            <span>minutos</span>
          </div>
          <StudyBars log={state.studyLog} />
        </aside>
      </div>
    </>
  );
}

function StudyBars({ log }: { log: Record<string, number> }) {
  const today = dayKey(new Date());
  const days = [6, 5, 4, 3, 2, 1, 0].map((offset) => {
    // Contar por dias de calendário (e não 24 h) evita saltar ou repetir um
    // dia na semana da mudança de hora.
    const key = addDaysToKey(today, -offset);
    const date = new Date(`${key}T12:00:00Z`);
    return {
      key,
      label: new Intl.DateTimeFormat("pt-PT", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }).format(date),
      minutes: log[key] || 0,
    };
  });
  const max = Math.max(60, ...days.map((day) => day.minutes));
  const values = days.map((day) => day.minutes).join(", ");
  return (
    <>
      <svg
        className="spark"
        viewBox="0 0 260 76"
        role="img"
        aria-label={`Tempo de estudo nos últimos sete dias: ${values} minutos.`}
      >
        <line className="spark-axis" x1="0" y1="70" x2="260" y2="70" />
        {days.map((day, index) => {
          const height = Math.max(2, (day.minutes / max) * 62);
          return (
            <rect
              className={`bar${index === days.length - 1 ? " today" : ""}`}
              key={day.key}
              x={8 + index * 34}
              y={70 - height}
              width="20"
              height={height}
              rx="3"
            >
              <title>
                {day.label}: {day.minutes} min
              </title>
            </rect>
          );
        })}
      </svg>
      <div className="chart-range">
        <span>{days[0].label}</span>
        <span>{days[days.length - 1].label}</span>
      </div>
    </>
  );
}
