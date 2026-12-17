import { getPlanLimits } from "@/lib/plans.mjs";

export type TaskKind = "tarefa" | "teste" | "trabalho" | "exame";

export type Task = {
  id: string;
  title: string;
  due: string;
  /** Empty when the task does not belong to any subject. */
  subject: string;
  done: boolean;
  date?: string;
  /** Task type; no value counts as "tarefa" (a plain task). */
  kind?: TaskKind;
  /** When it was last changed (ISO); decides which version wins across devices. */
  updatedAt?: string;
};

export type ChatLine = {
  role: "user" | "assistant";
  content: string;
  /** Automatic server notice (not an AI answer). */
  notice?: boolean;
};

export type Conversation = {
  id: string;
  title: string;
  subject: string;
  messages: ChatLine[];
  createdAt: string;
  updatedAt: string;
};

export type CvProfile = {
  name: string;
  email: string;
  phone: string;
  location: string;
  link: string;
  objective: string;
  education: string;
  experience: string;
  projects: string;
  skills: string;
  languages: string;
};

export type SavedState = {
  tasks: Task[];
  chats: Record<string, ChatLine[]>;
  conversations: Conversation[];
  summaries: string[];
  pomodoroSessions: number;
  streak: number;
  studyLog: Record<string, number>;
  name: string;
  year: string;
  subjects: string[];
  cv: string;
  cvProfile?: CvProfile;
  /** Personal goal, motto and colour chosen by the student. */
  goal?: string;
  motto?: string;
  themeColor?: ThemeColor;
  /** Focus sessions (one per completed session). They add to the old studyLog. */
  focusSessions?: FocusSession[];
  /** Ids of deleted tasks/conversations, for merging across devices. */
  deletedIds?: string[];
  /** The account was new when it opened the Today page: show the first steps. */
  firstStepsStarted?: boolean;
  /** The first steps were done or hidden: the card does not come back. */
  firstStepsHidden?: boolean;
};

export type User = {
  email: string;
  name: string;
  /** Anonymous session ("Try without an account"): no email or password. */
  guest?: boolean;
};

export type FocusSession = {
  id: string;
  /** Day (YYYY-MM-DD) the session ended. */
  day: string;
  minutes: number;
  endedAt: string;
  taskId?: string;
};

/** Accent colours the student can pick for the app. */
export const THEME_COLORS = [
  { id: "blue", label: "Blue" },
  { id: "green", label: "Green" },
  { id: "purple", label: "Purple" },
  { id: "red", label: "Red" },
  { id: "teal", label: "Teal" },
  { id: "orange", label: "Orange" },
] as const;
export type ThemeColor = (typeof THEME_COLORS)[number]["id"];

export type RuntimeStatus = {
  aiCredentialsPresent: boolean;
  accountConfigured: boolean;
  cloudDataConfigured: boolean;
  assistantConfigured: boolean;
  quotaEnforced: boolean;
};

export type AuthNotice = {
  tone: "error" | "success" | "info";
  message: string;
  email?: string;
  canResend?: boolean;
};

export type View =
  | "overview"
  | "chat"
  | "subjects"
  | "calendar"
  | "tasks"
  | "summaries"
  | "career"
  | "premium"
  | "pomodoro"
  | "settings"
  /** Navigation shortcut: opens the Planner in its last mode (List, Week or Month). */
  | "agenda";

/** Free-plan limits, shared across the whole interface. */
export const freeLimits = getPlanLimits("free");

/** Smaller limits for anonymous guest sessions. */
export const guestLimits = getPlanLimits("guest");

/** Empty CV profile, used as the form's starting point. */
export const emptyCvProfile: CvProfile = {
  name: "",
  email: "",
  phone: "",
  location: "",
  link: "",
  objective: "",
  education: "",
  experience: "",
  projects: "",
  skills: "",
  languages: "",
};

/** Initial state of an account with no saved data. */
export const emptyState: SavedState = {
  tasks: [],
  chats: {},
  conversations: [],
  summaries: [],
  pomodoroSessions: 0,
  streak: 0,
  studyLog: {},
  name: "Student",
  year: "Grade 11",
  subjects: [],
  cv: "",
  cvProfile: { ...emptyCvProfile },
};

/** School years accepted by the app. */
export const SCHOOL_YEARS = [
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
  "University",
];

