"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import type { SavedState, Task } from "@/lib/app-types";
import { useTodayKey } from "@/components/useTodayKey";
import {
  addDaysToKey,
  countLabel,
  dateKeyParts,
  daysBetweenKeys,
  formatFullDate,
  formatMonthYear,
  formatWeekRange,
  monthGrid,
  taskDateKey,
  tasksOnDay,
  weekKeys,
  weekStartKey,
  WEEKDAYS_SHORT,
} from "@/lib/date-utils";
import { isAssessment } from "@/lib/tasks.mjs";
import PageHeader from "@/components/PageHeader";
import TaskForm, { type NewTask } from "@/components/TaskForm";
import TaskMeta from "@/components/TaskMeta";
import { useSubjectTone } from "@/components/SubjectTone";
import AgendaSwitch, { type AgendaMode } from "@/components/AgendaSwitch";

const MONTH_HEAD = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function weekdayShort(key: string) {
  const parts = dateKeyParts(key);
  if (!parts) return "";
  return WEEKDAYS_SHORT[new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12)).getUTCDay()];
}

/**
 * Agenda em Semana ou Mês (a Lista é o TasksView). Semana (segunda a domingo), com o "+" de cada dia
 * a abrir o formulário já com a data. O Mês mostra os dias como botões; tocar
 * num dia mostra o que tem.
 */
export default function CalendarView({
  state,
  mode,
  onModeChange,
  onCreate,
  onOpenTasks,
  startWithForm = null,
  onFormStarted,
  draftTitle = "",
  onDraftTitle,
}: {
  state: SavedState;
  /** Modo da Agenda (Home guarda-o neste dispositivo). */
  mode: "week" | "month";
  onModeChange: (mode: AgendaMode) => void;
  onCreate: (task: NewTask) => void;
  /** Vai para Tarefas (prazos em atraso de semanas anteriores). */
  onOpenTasks?: () => void;
  /**
   * Abre logo o formulário de teste (ex.: primeiros passos na página Hoje ou
   * "Marcar teste" numa disciplina, que já vem escolhida).
   */
  startWithForm?: { subject?: string } | null;
  onFormStarted?: () => void;
  /** O que estava a ser escrito na Agenda: reabre o formulário com esse texto. */
  draftTitle?: string;
  onDraftTitle?: (title: string) => void;
}) {
  const todayKey = useTodayKey();
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selected, setSelected] = useState(todayKey);
  // Onde está aberto o formulário: "top" (cabeçalho), um dia (YYYY-MM-DD) ou fechado.
  const [formAt, setFormAt] = useState<string | null>(startWithForm || draftTitle ? "top" : null);
  // Porque está aberto o formulário do cabeçalho: vindo de outra página
  // ("Marcar teste", com o título vazio), reaberto pelo rascunho (sem roubar
  // o foco) ou aberto pelo botão.
  const [topSource, setTopSource] = useState<"elsewhere" | "draft" | "button">(
    startWithForm ? "elsewhere" : draftTitle ? "draft" : "button",
  );
  // Disciplina pré-escolhida só para o formulário aberto a partir de outra página.
  const [formSubject, setFormSubject] = useState(startWithForm?.subject || "");
  const toggleRef = useRef<HTMLButtonElement>(null);
  const prevRef = useRef<HTMLButtonElement>(null);
  // Resumo curto anunciado ao escolher um dia no Mês.
  const [dayAnnounce, setDayAnnounce] = useState("");

  // Trocar Semana/Mês fecha só um formulário de dia; o do cabeçalho (com o que
  // já foi escrito) fica.
  const [seenMode, setSeenMode] = useState(mode);
  if (seenMode !== mode) {
    setSeenMode(mode);
    setFormAt((at) => (at === "top" ? at : null));
  }

  // O dia mudou com a página aberta (ex.: depois da meia-noite).
  const [seenToday, setSeenToday] = useState(todayKey);
  if (seenToday !== todayKey) {
    setSeenToday(todayKey);
    if (formAt && formAt !== "top") {
      // Há um formulário aberto num dia: o período à vista fica onde está,
      // para não se perder o que já foi escrito.
      setWeekOffset((value) => value - daysBetweenKeys(weekStartKey(seenToday), weekStartKey(todayKey)) / 7);
      const before = dateKeyParts(seenToday);
      const after = dateKeyParts(todayKey);
      if (before && after) {
        setMonthOffset((value) => value - (after.year * 12 + after.month - (before.year * 12 + before.month)));
      }
    } else {
      // O dia escolhido no Mês tem de estar no mês que passa a ver-se.
      const now = dateKeyParts(todayKey);
      if (now) {
        const index = now.year * 12 + (now.month - 1) + monthOffset;
        const prefix = `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
        if (selected === seenToday || !selected.startsWith(prefix)) {
          setSelected(monthOffset === 0 ? todayKey : `${prefix}-01`);
          setDayAnnounce("");
        }
      }
    }
  }

  useEffect(() => {
    if (startWithForm) onFormStarted?.();
    // Só à entrada na página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openForm(at: string) {
    setFormSubject("");
    setFormAt(at);
    if (at === "top") setTopSource("button");
    // O formulário de um dia substitui o do cabeçalho: o rascunho deste sai.
    else onDraftTitle?.("");
  }

  function closeForm(at: string) {
    setFormAt(null);
    // Fechar de propósito (ou guardar) deita fora o rascunho do cabeçalho.
    if (at === "top") onDraftTitle?.("");
    // O foco volta ao botão que abriu o formulário.
    window.requestAnimationFrame(() => {
      const origin =
        at === "top" ? toggleRef.current : document.querySelector<HTMLElement>(`[data-add-day="${at}"]`);
      origin?.focus();
    });
  }

  function renderForm(at: string) {
    const date = at === "top" ? undefined : at;
    return (
      <TaskForm
        key={`${at}|${formSubject}`}
        subjects={state.subjects}
        requireDate
        defaults={{
          kind: "teste",
          subject: formSubject,
          date,
          title: at === "top" && topSource !== "elsewhere" ? draftTitle : undefined,
        }}
        onTitleChange={at === "top" ? onDraftTitle : undefined}
        submitLabel="Guardar"
        titleLabel="Nome do teste ou prazo"
        autoFocus={!(at === "top" && topSource === "draft")}
        onSubmit={(task) => {
          onCreate(task);
          closeForm(at);
        }}
        onCancel={at === "top" ? undefined : () => closeForm(at)}
      />
    );
  }

  // Semana visível.
  const weekStart = addDaysToKey(weekStartKey(todayKey), weekOffset * 7);
  const weekDays = weekKeys(weekStart);
  const weekLabel =
    weekOffset === 0
      ? "Esta semana"
      : weekOffset === 1
        ? "Próxima semana"
        : weekOffset === -1
          ? "Semana passada"
          : "";

  // Mês visível.
  const today = dateKeyParts(todayKey) || { year: 2026, month: 1, day: 1 };
  const monthIndex = today.year * 12 + (today.month - 1) + monthOffset;
  const year = Math.floor(monthIndex / 12);
  const month = (monthIndex % 12) + 1;
  const cells = monthGrid(year, month);

  function moveMonth(delta: number) {
    const next = monthOffset + delta;
    setMonthOffset(next);
    const index = today.year * 12 + (today.month - 1) + next;
    const nextYear = Math.floor(index / 12);
    const nextMonth = (index % 12) + 1;
    // Fica selecionado hoje, se for desse mês; senão o dia 1.
    setSelected(next === 0 ? todayKey : `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`);
    setFormAt((at) => (at === "top" ? at : null));
    setDayAnnounce("");
  }

  function moveWeek(delta: number) {
    setWeekOffset((value) => value + delta);
    // Um formulário de um dia não fica pendurado noutra semana.
    setFormAt((at) => (at === "top" ? at : null));
  }

  function backToToday() {
    setWeekOffset(0);
    setMonthOffset(0);
    setSelected(todayKey);
    setFormAt((at) => (at === "top" ? at : null));
    setDayAnnounce("");
    // "Hoje" deixa de estar disponível: o foco passa para a seta anterior.
    window.requestAnimationFrame(() => prevRef.current?.focus());
  }

  const onCurrentPeriod = mode === "week" ? weekOffset === 0 : monthOffset === 0;
  // Semana: nome em cima ("Esta semana") e intervalo por baixo; Mês: uma linha.
  const periodName = mode === "week" ? weekLabel : "";
  const periodMain = mode === "week" ? formatWeekRange(weekStart) : capitalize(formatMonthYear(year, month));

  // Prazos em atraso de antes desta semana (não aparecem nas linhas).
  const overdueBefore =
    mode === "week" && weekOffset === 0
      ? state.tasks.filter((task) => {
          const key = taskDateKey(task);
          return !task.done && key !== null && key < weekStart;
        }).length
      : 0;

  const selectedItems = tasksOnDay(state.tasks, selected, isAssessment);

  return (
    <>
      <PageHeader
        title="Agenda"
        desc="Tarefas, testes e prazos: em lista, por semana ou por mês."
        action={
          <button
            ref={toggleRef}
            className={formAt === "top" ? "secondary" : "primary"}
            onClick={() => (formAt === "top" ? closeForm("top") : openForm("top"))}
            aria-expanded={formAt === "top"}
          >
            {formAt === "top" ? <X size={18} /> : <Plus size={18} />}
            {formAt === "top" ? "Fechar" : "Marcar teste ou prazo"}
          </button>
        }
      />

      <AgendaSwitch mode={mode} onChange={onModeChange} />

      {formAt === "top" && (
        <section className="panel event-form" aria-label="Marcar teste ou prazo">
          {renderForm("top")}
        </section>
      )}

      <section className="panel cal-panel" aria-labelledby="cal-period">
        <div className="cal-toolbar">
          <div className="cal-nav">
            <button
              ref={prevRef}
              type="button"
              className="icon-btn"
              aria-label={mode === "week" ? "Semana anterior" : "Mês anterior"}
              onClick={() => (mode === "week" ? moveWeek(-1) : moveMonth(-1))}
            >
              <ChevronLeft />
            </button>
            <h2 id="cal-period" className="cal-period" aria-live="polite">
              {periodName && <span className="cal-period-name">{periodName} </span>}
              <span className="cal-period-main">{periodMain}</span>
            </h2>
            <button
              type="button"
              className="icon-btn"
              aria-label={mode === "week" ? "Semana seguinte" : "Mês seguinte"}
              onClick={() => (mode === "week" ? moveWeek(1) : moveMonth(1))}
            >
              <ChevronRight />
            </button>
            {/* Sempre no mesmo sítio (escondido no período atual), para as setas
                não mudarem de lugar e um segundo toque não cair em "Hoje". */}
            <button
              type="button"
              className="secondary cal-today"
              onClick={backToToday}
              data-hidden={onCurrentPeriod || undefined}
              aria-hidden={onCurrentPeriod || undefined}
              tabIndex={onCurrentPeriod ? -1 : undefined}
            >
              Hoje
            </button>
          </div>
        </div>

        {overdueBefore > 0 && (
          <p className="cal-overdue">
            <span>{countLabel(overdueBefore, "prazo em atraso", "prazos em atraso")} de semanas anteriores.</span>
            {onOpenTasks && (
              <button type="button" className="sub-link" onClick={onOpenTasks}>
                Ver na Lista
              </button>
            )}
          </p>
        )}

        {mode === "week" ? (
          <ol className="cal-week">
            {weekDays.map((key) => {
              const items = tasksOnDay(state.tasks, key, isAssessment);
              const isToday = key === todayKey;
              const full = formatFullDate(key);
              return (
                <li
                  key={key}
                  className={`cal-day${isToday ? " is-today" : ""}${key < todayKey ? " is-past" : ""}`}
                  aria-current={isToday ? "date" : undefined}
                >
                  <h3 className="cal-day-date" aria-label={`${capitalize(full)}${isToday ? ", hoje" : ""}`}>
                    <span className="cal-day-wd">{isToday ? "Hoje" : weekdayShort(key)}</span>
                    <span className="cal-day-n">{dateKeyParts(key)?.day}</span>
                  </h3>
                  <div className="cal-day-items">
                    {items.length > 0 ? (
                      <ul className="cal-items">
                        {items.map((task) => (
                          <CalendarItem key={task.id} task={task} todayKey={todayKey} />
                        ))}
                      </ul>
                    ) : (
                      <p className="cal-day-empty">Livre</p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="icon-btn cal-day-add"
                    data-add-day={key}
                    aria-label={`Marcar teste ou prazo: ${full}`}
                    aria-expanded={formAt === key}
                    onClick={() => (formAt === key ? closeForm(key) : openForm(key))}
                  >
                    {formAt === key ? <X /> : <Plus />}
                  </button>
                  {formAt === key && <div className="cal-day-form">{renderForm(key)}</div>}
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="cal-month">
            <div className="cal-month-head" aria-hidden="true">
              {MONTH_HEAD.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
            <div className="cal-month-grid">
              {cells.map((key, index) =>
                key ? (
                  <MonthDay
                    key={key}
                    dayKey={key}
                    tasks={tasksOnDay(state.tasks, key, isAssessment)}
                    isToday={key === todayKey}
                    isPast={key < todayKey}
                    selected={key === selected}
                    onSelect={() => {
                      setSelected(key);
                      setFormAt((at) => (at === "top" ? at : null));
                      const pending = tasksOnDay(state.tasks, key).filter((task) => !task.done).length;
                      setDayAnnounce(`${capitalize(formatFullDate(key))}: ${countLabel(pending, "prazo", "prazos")}`);
                    }}
                  />
                ) : (
                  <span key={`empty-${index}`} className="cal-month-empty" aria-hidden="true" />
                ),
              )}
            </div>

            <p className="sr-only" aria-live="polite">
              {dayAnnounce}
            </p>
            <section className="cal-selected" aria-labelledby="cal-selected-title">
              <div className="cal-selected-head">
                <h3 id="cal-selected-title">
                  {capitalize(formatFullDate(selected))}
                  {selected === todayKey && <span className="cal-selected-today"> · hoje</span>}
                </h3>
                <button
                  type="button"
                  className="secondary"
                  data-add-day={selected}
                  aria-expanded={formAt === selected}
                  onClick={() => (formAt === selected ? closeForm(selected) : openForm(selected))}
                >
                  {formAt === selected ? <X size={18} /> : <Plus size={18} />}
                  {formAt === selected ? "Fechar" : "Adicionar neste dia"}
                </button>
              </div>
              {formAt === selected && <div className="cal-day-form">{renderForm(selected)}</div>}
              {selectedItems.length > 0 ? (
                <ul className="cal-items">
                  {selectedItems.map((task) => (
                    <CalendarItem key={task.id} task={task} todayKey={todayKey} />
                  ))}
                </ul>
              ) : (
                <p className="cal-day-empty">Nada marcado neste dia.</p>
              )}
            </section>
          </div>
        )}
      </section>
    </>
  );
}

/** Uma tarefa num dia: barra na cor da disciplina; testes em destaque. */
function CalendarItem({ task, todayKey }: { task: Task; todayKey: string }) {
  const tone = useSubjectTone(task.subject);
  const late = !task.done && (taskDateKey(task) || "") < todayKey;
  return (
    <li
      className={`cal-item${task.done ? " is-done" : ""}${late ? " is-late" : ""}${isAssessment(task) ? " is-assessment" : ""}`}
      data-tone={tone ?? undefined}
    >
      <strong>
        {task.title}
        {task.done && <span className="sr-only"> (feita)</span>}
        {late && <span className="cal-late"> · em atraso</span>}
      </strong>
      <TaskMeta task={task} />
    </li>
  );
}

function MonthDay({
  dayKey: key,
  tasks,
  isToday,
  isPast,
  selected,
  onSelect,
}: {
  dayKey: string;
  tasks: Task[];
  isToday: boolean;
  isPast: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const pending = tasks.filter((task) => !task.done);
  const shown = pending.slice(0, 3);
  const label = `${capitalize(formatFullDate(key))}${isToday ? ", hoje" : ""}, ${countLabel(
    pending.length,
    "prazo",
    "prazos",
  )}`;
  return (
    <button
      type="button"
      className={`cal-mday${isPast ? " is-past" : ""}`}
      aria-label={label}
      aria-pressed={selected}
      aria-current={isToday ? "date" : undefined}
      onClick={onSelect}
    >
      <span className="cal-mday-n">{dateKeyParts(key)?.day}</span>
      <span className="cal-dots" aria-hidden="true">
        {shown.map((task) => (
          <MonthDot key={task.id} subject={task.subject} />
        ))}
        {pending.length > 3 && <span className="cal-more">+{pending.length - 3}</span>}
      </span>
    </button>
  );
}

function MonthDot({ subject }: { subject?: string }) {
  const tone = useSubjectTone(subject);
  return <span className="cal-dot" data-tone={tone ?? undefined} />;
}
