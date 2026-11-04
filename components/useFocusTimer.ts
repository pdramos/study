"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { creditedMinutes, secondsUntil } from "@/lib/timer.mjs";

export const FOCUS_DURATIONS = [15, 25, 45];
export const BREAK_MINUTES = 5;
const STORAGE_KEY = "studyai_focus_v2";

export type FocusMode = "focus" | "break";

export type FocusTimerState = {
  mode: FocusMode;
  duration: number;
  taskId: string;
  /** Duração total da sessão atual, em segundos. */
  total: number;
  /** Segundos que faltavam quando a sessão parou (pausa ou ainda por começar). */
  seconds: number;
  /** Fim previsto (ms) enquanto está a contar; null em pausa. */
  deadline: number | null;
};

const fresh = (duration = 25, taskId = ""): FocusTimerState => ({
  mode: "focus",
  duration,
  taskId,
  total: duration * 60,
  seconds: duration * 60,
  deadline: null,
});

// Só aceita um estado guardado coerente; qualquer outra coisa é descartada.
function readSaved(owner: string): FocusTimerState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (saved.owner !== owner) return null;
    if (saved.mode !== "focus" && saved.mode !== "break") return null;
    if (!FOCUS_DURATIONS.includes(saved.duration)) return null;
    const expected = saved.mode === "focus" ? saved.duration * 60 : BREAK_MINUTES * 60;
    if (saved.total !== expected) return null;
    if (!Number.isFinite(saved.seconds) || saved.seconds < 0 || saved.seconds > saved.total) return null;
    return {
      mode: saved.mode,
      duration: saved.duration,
      taskId: typeof saved.taskId === "string" ? saved.taskId : "",
      total: saved.total,
      seconds: saved.seconds,
      deadline: Number.isFinite(saved.deadline) ? saved.deadline : null,
    };
  } catch {
    return null;
  }
}

/**
 * Temporizador de foco que vive na app (não no ecrã do Foco): uma sessão
 * acaba e é registada mesmo que o aluno esteja noutra aba, e sobrevive a
 * recarregar a página. Fica associado à conta e é limpo ao terminar sessão.
 */
export function useFocusTimer({
  owner,
  onFocusDone,
  onBreakDone,
}: {
  /**
   * Id da conta já carregada; null quando não há sessão (limpa o
   * temporizador); undefined enquanto a conta ainda está a carregar (espera).
   */
  owner: string | null | undefined;
  onFocusDone: (minutes: number, endedAt: number, taskId: string) => void;
  onBreakDone: () => void;
}) {
  const [state, setState] = useState<FocusTimerState>(() => fresh());
  const [restoredFor, setRestoredFor] = useState<string | null>(null);
  // Estado atual para as ações: os efeitos (registar minutos) ficam fora dos
  // updaters do setState, que o React pode chamar duas vezes.
  const stateRef = useRef(state);
  stateRef.current = state;
  const focusDoneRef = useRef(onFocusDone);
  const breakDoneRef = useRef(onBreakDone);
  focusDoneRef.current = onFocusDone;
  breakDoneRef.current = onBreakDone;
  // Evita registar o mesmo fim duas vezes (intervalo + visibilitychange).
  const handledDeadline = useRef<number | null>(null);

  // Restaurar ao saber a conta; ao sair, limpar tudo.
  useEffect(() => {
    if (owner === undefined) return;
    if (!owner) {
      setRestoredFor(null);
      setState(fresh());
      try {
        sessionStorage.removeItem(STORAGE_KEY);
        sessionStorage.removeItem("studyai_pomodoro");
      } catch {}
      return;
    }
    const saved = readSaved(owner);
    setState(saved || fresh());
    setRestoredFor(owner);
  }, [owner]);

  // Gravar só depois de restaurar (um estado inicial nunca apaga o guardado).
  useEffect(() => {
    if (!owner || restoredFor !== owner) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, owner }));
    } catch {}
  }, [state, owner, restoredFor]);

  const finish = useCallback((deadline: number) => {
    const current = stateRef.current;
    if (handledDeadline.current === deadline || current.deadline !== deadline) return;
    handledDeadline.current = deadline;
    if (current.mode === "focus") {
      const next: FocusTimerState = { ...current, mode: "break", total: BREAK_MINUTES * 60, seconds: BREAK_MINUTES * 60, deadline: null };
      stateRef.current = next;
      setState(next);
      focusDoneRef.current(Math.round(current.total / 60), deadline, current.taskId);
      return;
    }
    const next = fresh(current.duration, current.taskId);
    stateRef.current = next;
    setState(next);
    breakDoneRef.current();
  }, []);

  // Enquanto conta: um aviso no fim previsto e uma verificação ao voltar à
  // página (os separadores em segundo plano atrasam os temporizadores).
  useEffect(() => {
    const deadline = state.deadline;
    if (deadline === null || !owner || restoredFor !== owner) return;
    const check = () => {
      if (secondsUntil(deadline) === 0) finish(deadline);
    };
    check();
    const timer = window.setTimeout(check, Math.max(0, deadline - Date.now()) + 50);
    const interval = window.setInterval(check, 5000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [state.deadline, finish, owner, restoredFor]);

  const started = state.deadline !== null || state.seconds < state.total;

  const start = useCallback(() => {
    setState((current) => {
      if (current.deadline !== null) return current;
      const left = current.seconds > 0 ? current.seconds : current.total;
      return { ...current, seconds: left, deadline: Date.now() + left * 1000 };
    });
  }, []);

  const pause = useCallback(() => {
    setState((current) =>
      current.deadline === null ? current : { ...current, seconds: secondsUntil(current.deadline), deadline: null },
    );
  }, []);

  /** Terminar antes do fim. Devolve os minutos registados (0 se não contou). */
  const stop = useCallback((): number => {
    const current = stateRef.current;
    const left = current.deadline !== null ? secondsUntil(current.deadline) : current.seconds;
    const credited = current.mode === "focus" ? creditedMinutes(current.total, left) : 0;
    const next: FocusTimerState =
      credited > 0
        ? { ...current, mode: "break", total: BREAK_MINUTES * 60, seconds: BREAK_MINUTES * 60, deadline: null }
        : fresh(current.duration, current.taskId);
    stateRef.current = next;
    setState(next);
    if (credited > 0) focusDoneRef.current(credited, Date.now(), current.taskId);
    return credited;
  }, []);

  const pickDuration = useCallback((minutes: number) => {
    setState((current) => {
      // Com uma sessão começada a duração não muda (os minutos perdiam-se).
      if (current.deadline !== null || (current.mode === "focus" && current.seconds < current.total)) return current;
      return fresh(minutes, current.taskId);
    });
  }, []);

  const selectTask = useCallback((taskId: string) => {
    setState((current) => (current.mode === "focus" && (current.deadline !== null || current.seconds < current.total) ? current : { ...current, taskId }));
  }, []);

  return { ...state, started, running: state.deadline !== null, start, pause, stop, pickDuration, selectTask };
}

export type FocusTimer = ReturnType<typeof useFocusTimer>;
