"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Lightbulb } from "lucide-react";
import { secondsUntil } from "@/lib/timer.mjs";
import { dayKey } from "@/lib/date-utils";


const TIMER_KEY = "studyai_pomodoro";

export default function PomodoroView({
  onComplete,
  sessions,
  studyLog,
  streak,
  weeklyMinutes,
}: {
  onComplete: () => void;
  sessions: number;
  studyLog: Record<string, number>;
  streak: number;
  weeklyMinutes: number;
}) {
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(25 * 60);
  const [total, setTotal] = useState(25 * 60);
  const [kind, setKind] = useState<"focus" | "break">("focus");
  const deadlineRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  const restoredRef = useRef(false);
  // A vista é desmontada ao navegar; o temporizador fica em sessionStorage
  // para uma sessão em curso não se perder ao mudar de ecrã.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(TIMER_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.kind === "focus" || saved.kind === "break") setKind(saved.kind);
        if (Number.isFinite(saved.total)) setTotal(saved.total);
        if (Number.isFinite(saved.deadline)) {
          deadlineRef.current = saved.deadline;
          setSeconds(secondsUntil(saved.deadline));
          setRunning(true);
        } else if (Number.isFinite(saved.seconds)) {
          setSeconds(saved.seconds);
        }
      }
    } catch {}
    restoredRef.current = true;
  }, []);
  useEffect(() => {
    if (!restoredRef.current) return;
    try {
      sessionStorage.setItem(
        TIMER_KEY,
        JSON.stringify({
          kind,
          total,
          seconds,
          deadline: running ? deadlineRef.current : null,
        }),
      );
    } catch {}
  }, [kind, total, running, seconds]);
  useEffect(() => {
    if (!running || deadlineRef.current === null) return;
    const tick = () => {
      if (deadlineRef.current === null) return;
      const left = secondsUntil(deadlineRef.current);
      setSeconds(left);
      if (left === 0 && !finishedRef.current) {
        finishedRef.current = true;
        deadlineRef.current = null;
        setRunning(false);
        if (kind === "focus") completeRef.current();
        setKind(kind === "focus" ? "break" : "focus");
        const nextSeconds = kind === "focus" ? 5 * 60 : 25 * 60;
        setSeconds(nextSeconds);
        setTotal(nextSeconds);
      }
    };
    tick();
    const timer = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [running, kind]);
  const changeKind = (next: "focus" | "break") => {
    deadlineRef.current = null;
    finishedRef.current = false;
    setRunning(false);
    setKind(next);
    const nextSeconds = next === "focus" ? 25 * 60 : 5 * 60;
    setSeconds(nextSeconds);
    setTotal(nextSeconds);
  };
  const reset = () => {
    deadlineRef.current = null;
    finishedRef.current = false;
    setRunning(false);
    const nextSeconds = kind === "focus" ? 25 * 60 : 5 * 60;
    setSeconds(nextSeconds);
    setTotal(nextSeconds);
  };
  const toggleRunning = () => {
    if (running) {
      if (deadlineRef.current !== null)
        setSeconds(secondsUntil(deadlineRef.current));
      deadlineRef.current = null;
      setRunning(false);
    } else {
      deadlineRef.current = Date.now() + seconds * 1000;
      finishedRef.current = false;
      setRunning(true);
    }
  };
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const progress = total > 0 ? Math.min(1, Math.max(0, 1 - seconds / total)) : 0;
  const ringRadius = 88;
  const ringLength = 2 * Math.PI * ringRadius;
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Organizar</div>
          <h1 className="view-title">Pomodoro</h1>
          <p className="view-desc">
            Foca-te numa coisa de cada vez. Depois faz uma pausa merecida.
          </p>
        </div>
      </div>
      <div className="pomodoro-layout">
        <section className="panel pomodoro">
          <div className="pom-tabs">
            <button
              className={kind === "focus" ? "active" : ""}
              onClick={() => changeKind("focus")}
            >
              Foco · 25 min
            </button>
            <button
              className={kind === "break" ? "active" : ""}
              onClick={() => changeKind("break")}
            >
              Pausa · 5 min
            </button>
          </div>
          <div
            className={`timer-ring${running ? " is-running" : ""}`}
            role="timer"
            aria-live="off"
            aria-label={`${kind === "focus" ? "Sessão de foco" : "Pausa"}: ${clock} restantes`}
          >
            <svg
              className="timer-progress"
              viewBox="0 0 200 200"
              aria-hidden="true"
            >
              <circle className="timer-track" cx="100" cy="100" r={ringRadius} />
              <circle
                className="timer-bar"
                cx="100"
                cy="100"
                r={ringRadius}
                strokeDasharray={ringLength}
                strokeDashoffset={ringLength * (1 - progress)}
              />
            </svg>
            <div>
              <small>{kind === "focus" ? "Sessão de foco" : "Pausa"}</small>
              <strong>{clock}</strong>
              <span>
                {running
                  ? "Estás a fazer um bom trabalho."
                  : seconds === 0
                    ? "Sessão concluída."
                    : "Pronta quando estiveres."}
              </span>
            </div>
          </div>
          <div className="pom-actions">
            <button
              className={`primary pom-start${running ? " is-running" : ""}`}
              onClick={toggleRunning}
              aria-label={running ? "Pausar sessão" : "Começar sessão"}
            >
              {running ? "Pausar" : seconds === 0 ? "Começar de novo" : "Começar"}{" "}
              <ArrowRight size={14} />
            </button>
            <button className="secondary" onClick={reset}>
              Reiniciar
            </button>
          </div>
          <p>Uma sessão concluída conta para as tuas estatísticas de estudo.</p>
        </section>
        <section className="panel">
          <h3>Uma dica gentil</h3>
          <div className="tip-card">
            <Lightbulb />
            <p>
              {running
                ? "Mantém o telemóvel longe e escreve num papel as distrações que te aparecerem. Voltam depois."
                : "Escolhe uma tarefa pequena para esta sessão. Se a matéria parecer difícil, começa por escrever o que já sabes."}
            </p>
          </div>
          <div className="pom-stats">
            <div>
              <strong>{weeklyMinutes} min</strong>
              <span>esta semana</span>
            </div>
            <div>
              <strong>{sessions}</strong>
              <span>{sessions === 1 ? "sessão" : "sessões"}</span>
            </div>
            <div>
              <strong>{streak}</strong>
              <span>{streak === 1 ? "dia seguido" : "dias seguidos"}</span>
            </div>
          </div>
          <div className="pom-summary">
            <b>Hoje</b>
            <span>
              {sessions} {sessions === 1 ? "sessão" : "sessões"} ·{" "}
              {Math.round((studyLog[dayKey(new Date())] || 0))} min
            </span>
            <small>
              {sessions === 0
                ? "Ainda não concluíste sessões. Começa com 25 minutos."
                : "Continua ao teu ritmo — não há uma forma única de estudar."}
            </small>
          </div>
        </section>
      </div>
    </>
  );
}
