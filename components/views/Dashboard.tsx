"use client";

import { useEffect } from "react";
import { ArrowRight, Check, Plus, Timer } from "lucide-react";
import type { SavedState, Task, ThemeColor, View } from "@/lib/app-types";
import GoalCard from "@/components/GoalCard";
import TaskMeta from "@/components/TaskMeta";
import { isAssessment } from "@/lib/tasks.mjs";
import {
  addDaysToKey,
  dayKey,
  daysBetweenKeys,
  dueClass,
  dueLabel,
  formatMinutes,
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
  onFocus,
  onAskHelp,
  onMarkTest,
  newAccount,
  assistantKnown,
  onStartSteps,
  onHideSteps,
}: {
  state: SavedState;
  go: (view: View) => void;
  startStudy: (subject?: string) => void;
  toggleTask: (id: string) => void;
  assistantReady: boolean;
  onSaveGoal: (goal: string, motto: string, color: ThemeColor) => void;
  onFocus: (taskId: string) => void;
  onAskHelp: (task: Task) => void;
  onMarkTest: () => void;
  /** O servidor ainda não tinha nada guardado desta conta quando ela abriu. */
  newAccount: boolean;
  /** O /api/status respondeu: já se sabe se o Assistente está disponível. */
  assistantKnown: boolean;
  onStartSteps: () => void;
  /** `completed`: o aluno fez todos os passos (e não apenas os escondeu). */
  onHideSteps: (completed: boolean) => void;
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
  }).format(new Date());
  const firstName = (state.name || "").split(" ")[0] || "Estudante";

  // Primeiros passos: cada passo marca-se sozinho quando é feito. Só contas
  // novas (sem nada guardado no servidor) os veem, e isso fica guardado na
  // conta; a partir daí o cartão fica até os passos estarem todos feitos ou
  // até o aluno o esconder, sem depender de contadores que sobem e descem.
  const studiedEver = Object.values(state.studyLog).some((minutes) => minutes > 0);
  const askedEver = state.conversations.some((conversation) => conversation.messages?.length > 0);
  const steps = [
    { id: "goal", label: "Escreve o teu objetivo", done: Boolean(state.goal), hint: "No cartão acima." },
    {
      id: "test",
      label: "Marca o próximo teste",
      done: state.tasks.some((task) => isAssessment(task) && Boolean(taskDateKey(task))),
      action: "Marcar teste",
      run: onMarkTest,
    },
    { id: "focus", label: "Faz uma sessão de foco de 25 min", done: studiedEver, action: "Abrir o Foco", run: () => go("pomodoro") },
    // Enquanto não se sabe se o Assistente existe, o passo fica na lista.
    ...(assistantReady || !assistantKnown
      ? [{ id: "ask", label: "Faz a primeira pergunta ao Assistente", done: askedEver, action: "Perguntar", run: () => go("chat") }]
      : []),
  ];
  const doneSteps = steps.filter((step) => step.done).length;
  const allStepsDone = doneSteps === steps.length;
  const started = Boolean(state.firstStepsStarted) || newAccount;
  const showSteps = started && !state.firstStepsHidden && !allStepsDone;

  useEffect(() => {
    if (state.firstStepsHidden) return;
    if (!state.firstStepsStarted) {
      if (newAccount) onStartSteps();
      return;
    }
    // Todos feitos: o cartão sai de vez (não volta se um passo se desfizer,
    // por exemplo quando o teste é apagado em "Limpar concluídas"). Só se
    // decide quando já se sabe se o Assistente existe.
    if (assistantKnown && allStepsDone) onHideSteps(true);
  }, [newAccount, assistantKnown, state.firstStepsHidden, state.firstStepsStarted, allStepsDone, onStartSteps, onHideSteps]);

  function hideSteps() {
    // O botão desaparece com o cartão: antes disso, o foco passa para o título.
    document.querySelector<HTMLElement>("#main-content h1")?.focus();
    onHideSteps(false);
  }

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

      {showSteps && (
        <section className="first-steps" aria-labelledby="first-steps-title">
          <div className="first-steps-head">
            <h2 id="first-steps-title">Primeiros passos</h2>
            <span className="first-steps-count">
              {doneSteps} de {steps.length}
            </span>
          </div>
          <ol>
            {steps.map((step) => (
              <li key={step.id} className={step.done ? "is-done" : ""}>
                <span className="first-steps-mark" aria-hidden="true">
                  {step.done && <Check size={14} />}
                </span>
                <span className="first-steps-label">
                  {step.label}
                  <span className="sr-only">{step.done ? " (feito)" : " (por fazer)"}</span>
                </span>
                {!step.done && step.run && (
                  <button type="button" className="secondary" onClick={step.run}>
                    {step.action}
                  </button>
                )}
                {!step.done && !step.run && step.hint && <span className="first-steps-hint">{step.hint}</span>}
              </li>
            ))}
          </ol>
          <button type="button" className="text-btn first-steps-hide" onClick={hideSteps}>
            Esconder estes passos
          </button>
        </section>
      )}

      {(priority || !showSteps) && (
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
            {/* Focar funciona sempre (não usa IA nem gasta perguntas). */}
            <div className="focus-actions">
              <button className="primary" onClick={() => onFocus(priority.id)}>
                <Timer size={16} /> Focar 25 min
              </button>
              {assistantReady && (
                <button className="secondary" onClick={() => onAskHelp(priority)}>
                  Pedir ajuda <ArrowRight size={16} />
                </button>
              )}
              <button className="text-btn focus-done-btn" onClick={() => toggleTask(priority.id)}>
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
      )}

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

      {!showSteps && (
      <button className="today-progress" onClick={() => go("pomodoro")}>
        {weeklyMinutes === 0 ? (
          <span>Faz uma sessão de 25 min para começares a tua sequência.</span>
        ) : (
        <span>
          Esta semana estudaste <strong>{formatMinutes(weeklyMinutes)}</strong>
          {state.streak > 0 && (
            <>
              {" "}e vais em <strong>{state.streak} {state.streak === 1 ? "dia" : "dias"} seguidos</strong>
            </>
          )}
          .
        </span>
        )}
        <span className="today-progress-link">{weeklyMinutes === 0 ? "Abrir o Foco" : "Ver o meu foco"}</span>
      </button>
      )}
    </div>
  );
}
