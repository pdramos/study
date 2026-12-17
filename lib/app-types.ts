import { getPlanLimits } from "@/lib/plans.mjs";

export type TaskKind = "tarefa" | "teste" | "trabalho" | "exame";

export type Task = {
  id: string;
  title: string;
  due: string;
  /** Vazio quando a tarefa não é de nenhuma disciplina. */
  subject: string;
  done: boolean;
  date?: string;
  /** Tipo da tarefa; sem valor conta como "tarefa". */
  kind?: TaskKind;
  /** Quando foi alterada (ISO); decide a versão que ganha entre dispositivos. */
  updatedAt?: string;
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
  /** Objetivo pessoal, frase e cor escolhidos pelo estudante. */
  goal?: string;
  motto?: string;
  themeColor?: ThemeColor;
  /** Sessões de foco (uma por sessão concluída). Somam ao studyLog antigo. */
  focusSessions?: FocusSession[];
  /** Ids de tarefas/conversas eliminadas, para a fusão entre dispositivos. */
  deletedIds?: string[];
  /** A conta era nova quando abriu a página Hoje: mostra os primeiros passos. */
  firstStepsStarted?: boolean;
  /** Os primeiros passos foram feitos ou escondidos: o cartão não volta. */
  firstStepsHidden?: boolean;
};

export type User = {
  email: string;
  name: string;
  /** Sessão anónima ("Experimentar sem conta"): sem email nem palavra-passe. */
  guest?: boolean;
};

export type FocusSession = {
  id: string;
  /** Dia (YYYY-MM-DD) em que a sessão acabou. */
  day: string;
  minutes: number;
  endedAt: string;
  taskId?: string;
};

/** Cores de "capa" que o estudante pode escolher para a app. */
export const THEME_COLORS = [
  { id: "blue", label: "Azul" },
  { id: "green", label: "Verde" },
  { id: "purple", label: "Roxo" },
  { id: "red", label: "Vermelho" },
  { id: "teal", label: "Petróleo" },
  { id: "orange", label: "Laranja" },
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
  /** Atalho da navegação: abre a Agenda no último modo (Lista, Semana ou Mês). */
  | "agenda";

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

