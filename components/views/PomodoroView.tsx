"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Square } from "lucide-react";
import type { Task } from "@/lib/app-types";
import { secondsUntil } from "@/lib/timer.mjs";
import { addDaysToKey, formatMinutes, orderedTasks } from "@/lib/date-utils";
import PageHeader from "@/components/PageHeader";
import BreathingGuide from "@/components/BreathingGuide";
import { useTodayKey } from "@/components/useTodayKey";
import { FOCUS_DURATIONS, type FocusTimer } from "@/components/useFocusTimer";

const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

/**
 * Foco (antigo Pomodoro): escolher no que se vai trabalhar e por quanto
 * tempo, um temporizador grande e os minutos de estudo da semana. O
 * temporizador vive na app (useFocusTimer), por isso continua a contar
 * noutras abas.
 */

export default function PomodoroView({
  timer,
  tasks,
  minutesByDay,
  streak,
}: {
  timer: FocusTimer;
  tasks: Task[];
  minutesByDay: Record<string, number>;
  streak: number;
}) {
  const today = useTodayKey();
  const pending = orderedTasks(tasks.filter((task) => !task.done));
  const task = pending.find((item) => item.id === timer.taskId);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const [message, setMessage] = useState("");

  // O relógio só é redesenhado aqui (a app não volta a renderizar a cada segundo).
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!timer.running) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 500);
    return () => window.clearInterval(id);
  }, [timer.running]);

  const seconds = timer.deadline !== null ? secondsUntil(timer.deadline) : timer.seconds;
  const minutesLeft = Math.floor(seconds / 60);
  const secondsLeft = seconds % 60;
  const clock = `${String(minutesLeft).padStart(2, "0")}:${String(secondsLeft).padStart(2, "0")}`;
  const progress = timer.total > 0 ? Math.min(1, Math.max(0, 1 - seconds / timer.total)) : 0;
  const ringRadius = 92;
  const ringLength = 2 * Math.PI * ringRadius;
  const locked = timer.mode === "focus" && timer.started;

  function stop() {
    const credited = timer.stop();
    setMessage(
      credited > 0
        ? `${formatMinutes(credited)} registados. Faz uma pausa de 5 minutos.`
        : timer.mode === "focus"
          ? "Sessão terminada. Só contam sessões a partir de 10 minutos."
          : "",
    );
    // O botão Terminar desaparece: o foco passa para o botão principal.
    window.requestAnimationFrame(() => primaryRef.current?.focus());
  }

  const week = Array.from({ length: 7 }, (_, index) => {
    const key = addDaysToKey(today, index - 6);
    const date = new Date(`${key}T12:00:00Z`);
    return {
      key,
      label: WEEKDAYS[date.getUTCDay()],
      minutes: minutesByDay[key] || 0,
      isToday: key === today,
    };
  });
  const weekMinutes = week.reduce((sum, day) => sum + day.minutes, 0);
  const maxMinutes = Math.max(60, ...week.map((day) => day.minutes));

  return (
    <>
      <PageHeader
        title="Foco"
        desc="Uma coisa de cada vez. Escolhe o tempo, carrega em Começar e deixa o telemóvel de lado."
      />

      <div className="focus-layout">
        <section className={`panel focus-timer is-${timer.mode}`} aria-label="Temporizador">
          {pending.length > 0 && (
            <label className="focus-task">
              <span>Em que te vais focar?</span>
              <select
                className="select"
                value={task ? timer.taskId : ""}
                onChange={(event) => timer.selectTask(event.target.value)}
                disabled={locked}
                aria-describedby={locked ? "focus-locked" : undefined}
              >
                <option value="">Sem tarefa escolhida</option>
                {pending.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                    {item.subject ? ` (${item.subject})` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div
            className="focus-durations"
            role="group"
            aria-label="Duração da sessão"
            aria-describedby={locked ? "focus-locked" : undefined}
          >
            {FOCUS_DURATIONS.map((minutes) => (
              <button
                key={minutes}
                type="button"
                aria-pressed={timer.mode === "focus" && timer.duration === minutes}
                onClick={() => timer.pickDuration(minutes)}
                disabled={locked}
              >
                {minutes} min
              </button>
            ))}
          </div>
          {locked && (
            <p className="focus-locked" id="focus-locked">
              Termina a sessão para mudar a tarefa ou a duração.
            </p>
          )}

          <div className="focus-ring">
            <svg viewBox="0 0 220 220" aria-hidden="true">
              <circle className="focus-ring-track" cx="110" cy="110" r={ringRadius} />
              <circle
                className="focus-ring-bar"
                cx="110"
                cy="110"
                r={ringRadius}
                strokeDasharray={ringLength}
                strokeDashoffset={ringLength * (1 - progress)}
              />
            </svg>
            <div className="focus-ring-text">
              <span aria-hidden="true">{timer.mode === "focus" ? "Foco" : "Pausa"}</span>
              <strong
                role="timer"
                aria-label={`${timer.mode === "focus" ? "Foco" : "Pausa"}: ${minutesLeft} minutos e ${secondsLeft} segundos restantes`}
              >
                {clock}
              </strong>
              <small>
                {timer.mode === "break" ? "Levanta-te e bebe água." : task ? task.title : "Quando quiseres, começa."}
              </small>
            </div>
          </div>

          <div className="focus-timer-actions">
            <button
              ref={primaryRef}
              className="primary"
              onClick={() => {
                setMessage("");
                if (timer.running) timer.pause();
                else timer.start();
              }}
            >
              {timer.running ? <Pause size={18} /> : <Play size={18} />}
              {timer.running
                ? "Pausar"
                : timer.started
                  ? "Continuar"
                  : timer.mode === "break"
                    ? "Começar pausa"
                    : "Começar"}
            </button>
            {timer.started && (
              <button className="secondary" onClick={stop}>
                <Square size={16} /> Terminar
              </button>
            )}
          </div>

          {timer.mode === "break" && <BreathingGuide />}

          <p className="focus-tip">
            {timer.mode === "break"
              ? "Uma pausa curta ajuda a lembrar o que estudaste."
              : "Escreve num papel as distrações que aparecerem. Tratas delas na pausa."}
          </p>
          {message && (
            <p className="focus-done" role="status">
              {message}
            </p>
          )}
        </section>

        <section className="panel focus-stats" aria-labelledby="focus-stats-title">
          <h2 id="focus-stats-title" className="panel-heading">
            O teu foco
          </h2>
          <dl className="focus-numbers">
            <div>
              <dt>Hoje</dt>
              <dd>{formatMinutes(minutesByDay[today] || 0)}</dd>
            </div>
            <div>
              <dt>Últimos 7 dias</dt>
              <dd>{formatMinutes(weekMinutes)}</dd>
            </div>
            <div>
              <dt>Dias seguidos</dt>
              <dd>{streak}</dd>
            </div>
          </dl>
          <ul className="focus-week" role="list" aria-label="Minutos de estudo nos últimos 7 dias">
            {week.map((day) => (
              <li key={day.key} className={day.isToday ? "is-today" : ""}>
                <span className="focus-bar" aria-hidden="true">
                  <i style={{ height: `${Math.max(4, (day.minutes / maxMinutes) * 100)}%` }} />
                </span>
                <span className="focus-day">
                  <span aria-hidden="true">{day.label.slice(0, 3)}</span>
                  <span className="sr-only">
                    {day.label}
                    {day.isToday ? " (hoje)" : ""}: {formatMinutes(day.minutes)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {weekMinutes === 0 && (
            <p className="focus-empty">Faz uma sessão de 25 minutos para começares a tua sequência.</p>
          )}
        </section>
      </div>
    </>
  );
}
