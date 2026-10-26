import type { Task } from "./app-types";

/** Data de hoje (YYYY-MM-DD) no fuso de Portugal. */
export const dayKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Lisbon",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

/** Meses abreviados em pt-PT, sem ponto. */
export const MONTHS_SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

/** Dias da semana abreviados em pt-PT, começando a domingo. */
export const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const NO_DATE = "9999-12-31";

export function dateKeyParts(key: string) {
  const match = key.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function addDaysToKey(key: string, offset: number) {
  const parts = dateKeyParts(key);
  if (!parts) return key;
  const date = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + offset, 12),
  );
  return date.toISOString().slice(0, 10);
}

export function daysBetweenKeys(from: string, to: string) {
  const a = dateKeyParts(from);
  const b = dateKeyParts(to);
  if (!a || !b) return 0;
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) -
      Date.UTC(a.year, a.month - 1, a.day)) /
      86400000,
  );
}

/** Texto curto e humano para um prazo: Hoje, Amanhã, Atrasada… */
export function formatDueDisplay(key: string) {
  const parts = dateKeyParts(key);
  if (!parts) return "Sem prazo";
  const today = dayKey(new Date());
  const difference = daysBetweenKeys(today, key);
  const shortDate = `${parts.day} ${MONTHS_SHORT[parts.month - 1]}`;
  if (difference === 0) return "Hoje, " + shortDate;
  if (difference === 1) return "Amanhã, " + shortDate;
  if (difference < 0) {
    const late = Math.abs(difference);
    return (
      "Atrasada " +
      late +
      (late === 1 ? " dia" : " dias") +
      " (" +
      shortDate +
      ")"
    );
  }
  const weekday = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day, 12),
  ).getUTCDay();
  return `${WEEKDAYS_SHORT[weekday]}, ${shortDate}`;
}

/** Data completa: "Sábado, 24 de outubro". */
export function formatFullDate(key: string) {
  const parts = dateKeyParts(key);
  if (!parts) return "";
  return new Intl.DateTimeFormat("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Lisbon",
  }).format(new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12)));
}

/** Datas antigas ficaram guardadas como texto ("Sex, 24 out"). */
export function parseLegacyDue(value: string): string | null {
  if (!value || /sem prazo|atrasad/i.test(value)) return null;
  const today = dayKey(new Date());
  if (/^hoje\b/i.test(value)) return today;
  if (/^amanh/i.test(value)) return addDaysToKey(today, 1);
  if (/^ontem\b/i.test(value)) return addDaysToKey(today, -1);

  const numeric = value.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (numeric) {
    return `${numeric[3]}-${numeric[2].padStart(2, "0")}-${numeric[1].padStart(2, "0")}`;
  }

  const short = value.match(/(\d{1,2})\s+([a-zç]{3})/i);
  if (!short) return null;
  const month = MONTHS_SHORT.indexOf(
    short[2]
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, ""),
  );
  if (month === -1) return null;
  const year = new Date().getFullYear();
  return `${year}-${String(month + 1).padStart(2, "0")}-${short[1].padStart(2, "0")}`;
}

/** Chave de data de uma tarefa, com compatibilidade para o texto antigo. */
export function taskDateKey(task: Task): string | null {
  if (task.date && dateKeyParts(task.date)) return task.date;
  return parseLegacyDue(task.due);
}

export function taskDueTone(task: Task): "overdue" | "today" | "soon" | "" {
  const key = taskDateKey(task);
  if (!key) return "";
  const difference = daysBetweenKeys(dayKey(new Date()), key);
  if (difference < 0) return "overdue";
  if (difference === 0) return "today";
  if (difference === 1) return "soon";
  return "";
}

/** Tarefas abertas primeiro, depois por prazo mais próximo. */
export function orderedTasks(tasks: Task[]) {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const aKey = taskDateKey(a) || NO_DATE;
    const bKey = taskDateKey(b) || NO_DATE;
    return aKey.localeCompare(bKey);
  });
}

export function dueLabel(task: Task) {
  if (task.date && dateKeyParts(task.date)) return formatDueDisplay(task.date);
  if (task.due) return task.due;
  return "Sem prazo";
}

export function dueClass(task: Task, base: string) {
  if (task.done) return base;
  const tone = taskDueTone(task);
  return tone ? `${base} is-${tone}` : base;
}

/** Próxima tarefa em aberto de uma disciplina. */
export function nextTaskFor(tasks: Task[], subject: string) {
  return tasks
    .filter((task) => task.subject === subject && !task.done)
    .sort((a, b) =>
      (taskDateKey(a) || NO_DATE).localeCompare(taskDateKey(b) || NO_DATE),
    )[0];
}

/** Disciplinas ordenadas pela prova mais próxima (sem prova vai para o fim). */
export function sortByNextProof(entries: { s: string; proof?: Task }[]) {
  return [...entries].sort((a, b) => {
    const aKey = a.proof ? taskDateKey(a.proof) || NO_DATE : NO_DATE;
    const bKey = b.proof ? taskDateKey(b.proof) || NO_DATE : NO_DATE;
    const byDate = aKey.localeCompare(bKey);
    return byDate !== 0 ? byDate : a.s.localeCompare(b.s, "pt-PT");
  });
}
