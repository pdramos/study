import { getPlanLimits } from "@/lib/plans.mjs";

export type Task = {
  id: string;
  title: string;
  due: string;
  subject: string;
  done: boolean;
  date?: string;
};

export type ChatLine = {
  role: "user" | "assistant";
  content: string;
  /** Aviso automático do servidor (não é uma resposta da IA). */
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
  /** Ids de tarefas/conversas eliminadas, para a fusão entre dispositivos. */
  deletedIds?: string[];
};

export type User = { email: string; name: string };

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
  | "settings";

/** Limites do plano gratuito, partilhados por toda a interface. */
export const freeLimits = getPlanLimits("free");

/** Perfil de CV vazio, usado como base do formulário. */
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

/** Estado inicial de uma conta sem dados guardados. */
export const emptyState: SavedState = {
  tasks: [],
  chats: {},
  conversations: [],
  summaries: [],
  pomodoroSessions: 0,
  streak: 0,
  studyLog: {},
  name: "Estudante",
  year: "11.º ano",
  subjects: [],
  cv: "",
  cvProfile: { ...emptyCvProfile },
};

/** Anos escolares aceites pela aplicação. */
export const SCHOOL_YEARS = [
  "7.º ano",
  "8.º ano",
  "9.º ano",
  "10.º ano",
  "11.º ano",
  "12.º ano",
  "Ensino superior",
];

/** Paleta para os cartões de disciplina. */
export const subjectColors = [
  "#2440b3",
  "#1e7a52",
  "#9a5b00",
  "#6b4fa0",
  "#b3261e",
  "#0f6e7a",
];
