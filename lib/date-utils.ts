import type { Task } from "./app-types";

/**
 * Data (YYYY-MM-DD) no fuso do dispositivo: no continente é a hora de Lisboa,
 * nos Açores a dos Açores (uma hora a menos).
 */
export const dayKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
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

/** Segunda-feira da semana de `key` (em Portugal a semana começa à segunda). */
export function weekStartKey(key: string) {
  const parts = dateKeyParts(key);
  if (!parts) return key;
  const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12)).getUTCDay();
  return addDaysToKey(key, -((weekday + 6) % 7));
}

/** Os 7 dias (segunda a domingo) da semana que começa em `startKey`. */
export function weekKeys(startKey: string) {
  return Array.from({ length: 7 }, (_, index) => addDaysToKey(startKey, index));
}

/** "4–10 nov" ou "30 out – 5 nov". */
export function formatWeekRange(startKey: string) {
  const start = dateKeyParts(startKey);
  const end = dateKeyParts(addDaysToKey(startKey, 6));
  if (!start || !end) return "";
  if (start.month === end.month) return `${start.day}–${end.day} ${MONTHS_SHORT[end.month - 1]}`;
  return `${start.day} ${MONTHS_SHORT[start.month - 1]} – ${end.day} ${MONTHS_SHORT[end.month - 1]}`;
}

/** "novembro de 2026". */
export function formatMonthYear(year: number, month: number) {
  return new Intl.DateTimeFormat("pt-PT", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 15, 12)),
  );
}

/** Dias de um mês numa grelha de segunda a domingo; null nas casas vazias. */
export function monthGrid(year: number, month: number): (string | null)[] {
  const first = new Date(Date.UTC(year, month - 1, 1, 12));
  const lead = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month, 0, 12)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= count; day += 1) {
    cells.push(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7) cells.push(null);
  return cells;
}

/**
 * Tarefas de um dia: por fazer primeiro (testes e exames à frente), depois as
 * concluídas.
 */
export function tasksOnDay(
  tasks: Task[],
  key: string,
  // Quem chama pode passar isAssessment (lib/tasks.mjs), que deduz o tipo de
  // tarefas antigas; aqui não se importa nada para o módulo continuar puro.
  isPriority: (task: Task) => boolean = (task) => task.kind === "teste" || task.kind === "exame",
) {
  const rank = (task: Task) => (task.done ? 2 : isPriority(task) ? 0 : 1);
  return tasks.filter((task) => taskDateKey(task) === key).sort((a, b) => rank(a) - rank(b));
}

/** "1 prazo", "2 prazos", "sem prazos". */
export function countLabel(count: number, singular: string, plural: string, none = `sem ${plural}`) {
  if (count === 0) return none;
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Datas antigas ficaram guardadas como texto ("Sex, 24 out"). */
export function parseLegacyDue(value: string, now = new Date()): string | null {
  if (!value || /sem prazo/i.test(value)) return null;
  const today = dayKey(now);

  // Uma data explícita ganha sempre a "Hoje"/"Amanhã", que eram relativos ao
  // dia em que o texto foi gravado.
  const numeric = value.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (numeric) {
    return `${numeric[3]}-${numeric[2].padStart(2, "0")}-${numeric[1].padStart(2, "0")}`;
  }

  const short = value.match(/(\d{1,2})\s+([a-zç]{3})/i);
  if (short) {
    const month = MONTHS_SHORT.indexOf(
      short[2]
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, ""),
    );
    if (month !== -1) {
      // Sem ano no texto: escolher o ano que deixa a data mais perto de hoje
      // (evita que "5 jan" lido em dezembro fique quase um ano para trás).
      const year = Number(today.slice(0, 4));
      const day = short[1].padStart(2, "0");
      const mm = String(month + 1).padStart(2, "0");
      return [year - 1, year, year + 1]
        .map((y) => `${y}-${mm}-${day}`)
        .reduce((best, key) =>
          Math.abs(daysBetweenKeys(today, key)) < Math.abs(daysBetweenKeys(today, best))
            ? key
            : best,
        );
    }
  }

  if (/atrasad/i.test(value)) return null;
  if (/^hoje\b/i.test(value)) return today;
  if (/^amanh/i.test(value)) return addDaysToKey(today, 1);
  if (/^ontem\b/i.test(value)) return addDaysToKey(today, -1);
  return null;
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

/**
 * A tarefa diz quando é: tem uma data, ou um prazo antigo escrito à mão.
 * "Sem prazo" (gravado nas tarefas criadas sem data) não conta.
 */
export function hasDueInfo(task: Task): boolean {
  if (taskDateKey(task)) return true;
  const due = String(task.due || "").trim();
  return Boolean(due) && !/sem prazo/i.test(due);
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

export type TaskGroup = {
  id: "overdue" | "today" | "week" | "later" | "none";
  label: string;
  tasks: Task[];
};

/**
 * Tarefas por fazer agrupadas por quando: Atrasadas, Hoje, Próximos 7 dias,
 * Mais tarde e Sem prazo. Só devolve os grupos com tarefas, cada um por data.
 */
export function groupTasksByWhen(tasks: Task[], today = dayKey(new Date())): TaskGroup[] {
  const groups: TaskGroup[] = [
    { id: "overdue", label: "Atrasadas", tasks: [] },
    { id: "today", label: "Hoje", tasks: [] },
    { id: "week", label: "Próximos 7 dias", tasks: [] },
    { id: "later", label: "Mais tarde", tasks: [] },
    { id: "none", label: "Sem prazo", tasks: [] },
  ];
  for (const task of orderedTasks(tasks.filter((item) => !item.done))) {
    const key = taskDateKey(task);
    if (!key) groups[4].tasks.push(task);
    else {
      const days = daysBetweenKeys(today, key);
      if (days < 0) groups[0].tasks.push(task);
      else if (days === 0) groups[1].tasks.push(task);
      else if (days <= 7) groups[2].tasks.push(task);
      else groups[3].tasks.push(task);
    }
  }
  return groups.filter((group) => group.tasks.length > 0);
}

/** Prazo de uma tarefa já feita: só a data, sem "Atrasada". */
export function doneLabel(task: Task) {
  const key = taskDateKey(task);
  const parts = key ? dateKeyParts(key) : null;
  return parts ? `Feita (prazo ${parts.day} ${MONTHS_SHORT[parts.month - 1]})` : "Feita";
}

/** Minutos de estudo em texto curto: "25 min", "2 h", "2 h 5 min". */
export function formatMinutes(minutes: number) {
  const total = Math.max(0, Math.round(minutes));
  if (total < 60) return `${total} min`;
  const rest = total % 60;
  return rest ? `${Math.floor(total / 60)} h ${rest} min` : `${total / 60} h`;
}
