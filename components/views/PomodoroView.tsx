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

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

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
        ? `${formatMinutes(credited)} logged. Take a 5-minute break.`
        : timer.mode === "focus"
          ? "Session ended. Only sessions of 10 minutes or more count."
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
        title="Focus"
        desc="One thing at a time. Pick a duration, press Start and put your phone aside."
      />

      <div className="focus-layout">
        <section className={`panel focus-timer is-${timer.mode}`} aria-label="Timer">
          {pending.length > 0 && (
            <label className="focus-task">
              <span>What will you focus on?</span>
              <select
                className="select"
                value={task ? timer.taskId : ""}
                onChange={(event) => timer.selectTask(event.target.value)}
                disabled={locked}
                aria-describedby={locked ? "focus-locked" : undefined}
              >
                <option value="">No task selected</option>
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
            aria-label="Session length"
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
              End the session to change the task or length.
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
              <span aria-hidden="true">{timer.mode === "focus" ? "Focus" : "Break"}</span>
              <strong
                role="timer"
                aria-label={`${timer.mode === "focus" ? "Focus" : "Break"}: ${minutesLeft} minutes and ${secondsLeft} seconds remaining`}
              >
                {clock}
              </strong>
              <small>
                {timer.mode === "break" ? "Stand up and drink some water." : task ? task.title : "Start whenever you are ready."}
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
                ? "Pause"
                : timer.started
                  ? "Resume"
                  : timer.mode === "break"
                    ? "Start break"
                    : "Start"}
            </button>
            {timer.started && (
              <button className="secondary" onClick={stop}>
                <Square size={16} /> Stop
              </button>
            )}
          </div>

          {timer.mode === "break" && <BreathingGuide />}

          <p className="focus-tip">
            {timer.mode === "break"
              ? "A short break helps you remember what you studied."
              : "Jot down any distractions on paper. Deal with them during your break."}
          </p>
          {message && (
            <p className="focus-done" role="status">
              {message}
            </p>
          )}
        </section>

        <section className="panel focus-stats" aria-labelledby="focus-stats-title">
          <h2 id="focus-stats-title" className="panel-heading">
            Your focus
          </h2>
          <dl className="focus-numbers">
            <div>
              <dt>Today</dt>
              <dd>{formatMinutes(minutesByDay[today] || 0)}</dd>
            </div>
            <div>
              <dt>Last 7 days</dt>
              <dd>{formatMinutes(weekMinutes)}</dd>
            </div>
            <div>
              <dt>Day streak</dt>
              <dd>{streak}</dd>
            </div>
          </dl>
          <ul className="focus-week" role="list" aria-label="Study minutes over the last 7 days">
            {week.map((day) => (
              <li key={day.key} className={day.isToday ? "is-today" : ""}>
                <span className="focus-bar" aria-hidden="true">
                  <i style={{ height: `${Math.max(4, (day.minutes / maxMinutes) * 100)}%` }} />
                </span>
                <span className="focus-day">
                  <span aria-hidden="true">{day.label.slice(0, 3)}</span>
                  <span className="sr-only">
                    {day.label}
                    {day.isToday ? " (today)" : ""}: {formatMinutes(day.minutes)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {weekMinutes === 0 && (
            <p className="focus-empty">Do a 25-minute session to start your streak.</p>
          )}
        </section>
      </div>
    </>
  );
}
