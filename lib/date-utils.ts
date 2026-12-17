import type { Task } from "./app-types";

/** Date (YYYY-MM-DD) in the device's time zone. */
export const dayKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

/** Short month names in English. */
export const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Old Portuguese short months, only used to read dates saved as text. */
const LEGACY_MONTHS_PT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Short weekday names in English, starting on Sunday. */
export const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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

/** Short, human text for a deadline: Today, Tomorrow, Overdue... */
export function formatDueDisplay(key: string) {
  const parts = dateKeyParts(key);
  if (!parts) return "No due date";
  const today = dayKey(new Date());
  const difference = daysBetweenKeys(today, key);
  const shortDate = `${MONTHS_SHORT[parts.month - 1]} ${parts.day}`;
  if (difference === 0) return "Today, " + shortDate;
  if (difference === 1) return "Tomorrow, " + shortDate;
  if (difference < 0) {
    const late = Math.abs(difference);
    return (
      "Overdue " +
      late +
      (late === 1 ? " day" : " days") +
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

/** Full date: "Saturday, October 24". */
export function formatFullDate(key: string) {
  const parts = dateKeyParts(key);
  if (!parts) return "";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12)));
}

/** Monday da semana de `key` (the week starts on Monday). */
export function weekStartKey(key: string) {
  const parts = dateKeyParts(key);
  if (!parts) return key;
  const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12)).getUTCDay();
  return addDaysToKey(key, -((weekday + 6) % 7));
}

/** The 7 days (Monday to Sunday) of the week starting at `startKey`. */
export function weekKeys(startKey: string) {
  return Array.from({ length: 7 }, (_, index) => addDaysToKey(startKey, index));
}

/** "Nov 4–10" or "Oct 30 – Nov 5". */
export function formatWeekRange(startKey: string) {
  const start = dateKeyParts(startKey);
  const end = dateKeyParts(addDaysToKey(startKey, 6));
  if (!start || !end) return "";
  if (start.month === end.month) return `${MONTHS_SHORT[end.month - 1]} ${start.day}–${end.day}`;
  return `${MONTHS_SHORT[start.month - 1]} ${start.day} – ${MONTHS_SHORT[end.month - 1]} ${end.day}`;
}

/** "November 2026". */
export function formatMonthYear(year: number, month: number) {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 15, 12)),
  );
}

/** Days of a month in a Monday-to-Sunday grid; null for empty cells. */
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
 * Tasks of a day: open ones first (tests and exams in front), then the
 * completed ones.
 */
export function tasksOnDay(
  tasks: Task[],
  key: string,
  // The caller can pass isAssessment (lib/tasks.mjs), which infers the kind of
  // old tasks; nothing is imported here so the module stays pure.
  isPriority: (task: Task) => boolean = (task) => task.kind === "teste" || task.kind === "exame",
) {
  const rank = (task: Task) => (task.done ? 2 : isPriority(task) ? 0 : 1);
  return tasks.filter((task) => taskDateKey(task) === key).sort((a, b) => rank(a) - rank(b));
}

/** "1 deadline", "2 deadlines", "no deadlines". */
export function countLabel(count: number, singular: string, plural: string, none = `no ${plural}`) {
  if (count === 0) return none;
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Old dates were saved as text ("Fri, 24 out" or "Fri, Oct 24"). */
export function parseLegacyDue(value: string, now = new Date()): string | null {
  if (!value || /sem prazo|no due date/i.test(value)) return null;
  const today = dayKey(now);

  // An explicit date always beats "Today"/"Tomorrow", which were relative to
  // the day the text was saved.
  const numeric = value.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (numeric) {
    return `${numeric[3]}-${numeric[2].padStart(2, "0")}-${numeric[1].padStart(2, "0")}`;
  }

  const lookup = (text: string) => {
    const name = text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "");
    return Math.max(
      LEGACY_MONTHS_PT.indexOf(name),
      MONTHS_SHORT.map((m) => m.toLowerCase()).indexOf(name),
    );
  };
  // "24 out" (old) or "Oct 24" (current): the first one with a real month.
  const candidates: [string, string][] = [];
  for (const m of value.matchAll(/(\d{1,2})\s+([a-zç]{3})/gi)) candidates.push([m[1], m[2]]);
  for (const m of value.matchAll(/\b([a-z]{3})\s+(\d{1,2})\b/gi)) candidates.push([m[2], m[1]]);
  const found = candidates.find(([, name]) => lookup(name) !== -1);
  const short = found ? [found[0], found[0], found[1]] : null;
  if (short) {
    const month = lookup(short[2]);
    if (month !== -1) {
      // No year in the text: pick the year that puts the date closest to today
      // (so "Jan 5" read in December does not end up almost a year behind).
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

  if (/atrasad|overdue/i.test(value)) return null;
  if (/^(hoje|today)\b/i.test(value)) return today;
  if (/^(amanh|tomorrow)/i.test(value)) return addDaysToKey(today, 1);
  if (/^(ontem|yesterday)\b/i.test(value)) return addDaysToKey(today, -1);
  return null;
}

/** Date key of a task, compatible with the old text format. */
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

/** Open tasks first, then by nearest deadline. */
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
  return "No due date";
}

/**
 * The task says when it is: it has a date, or an old hand-written deadline.
 * "No due date" (saved on tasks created without a date) does not count.
 */
export function hasDueInfo(task: Task): boolean {
  if (taskDateKey(task)) return true;
  const due = String(task.due || "").trim();
  return Boolean(due) && !/sem prazo|no due date/i.test(due);
}

export function dueClass(task: Task, base: string) {
  if (task.done) return base;
  const tone = taskDueTone(task);
  return tone ? `${base} is-${tone}` : base;
}

/** Next open task of a subject. */
export function nextTaskFor(tasks: Task[], subject: string) {
  return tasks
    .filter((task) => task.subject === subject && !task.done)
    .sort((a, b) =>
      (taskDateKey(a) || NO_DATE).localeCompare(taskDateKey(b) || NO_DATE),
    )[0];
}

/** Subjects sorted by nearest test (no test goes last). */
export function sortByNextProof(entries: { s: string; proof?: Task }[]) {
  return [...entries].sort((a, b) => {
    const aKey = a.proof ? taskDateKey(a.proof) || NO_DATE : NO_DATE;
    const bKey = b.proof ? taskDateKey(b.proof) || NO_DATE : NO_DATE;
    const byDate = aKey.localeCompare(bKey);
    return byDate !== 0 ? byDate : a.s.localeCompare(b.s, "en");
  });
}

export type TaskGroup = {
  id: "overdue" | "today" | "week" | "later" | "none";
  label: string;
  tasks: Task[];
};

/**
 * Open tasks grouped by when: Overdue, Today, Next 7 days, Later and No due
 * date. Only returns groups that have tasks, each sorted by date.
 */
export function groupTasksByWhen(tasks: Task[], today = dayKey(new Date())): TaskGroup[] {
  const groups: TaskGroup[] = [
    { id: "overdue", label: "Overdue", tasks: [] },
    { id: "today", label: "Today", tasks: [] },
    { id: "week", label: "Next 7 days", tasks: [] },
    { id: "later", label: "Later", tasks: [] },
    { id: "none", label: "No due date", tasks: [] },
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

/** Deadline of a finished task: just the date, never "Overdue". */
export function doneLabel(task: Task) {
  const key = taskDateKey(task);
  const parts = key ? dateKeyParts(key) : null;
  return parts ? `Done (due ${MONTHS_SHORT[parts.month - 1]} ${parts.day})` : "Done";
}

/** Study minutes as short text: "25 min", "2 h", "2 h 5 min". */
export function formatMinutes(minutes: number) {
  const total = Math.max(0, Math.round(minutes));
  if (total < 60) return `${total} min`;
  const rest = total % 60;
  return rest ? `${Math.floor(total / 60)} h ${rest} min` : `${total / 60} h`;
}
