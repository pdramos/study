"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Atom,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Command,
  FileText,
  GraduationCap,
  Hash,
  Home as HomeIcon,
  Info,
  Lightbulb,
  ListChecks,
  LoaderCircle,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  MoreHorizontal,
  NotebookPen,
  Plus,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  SquareCheckBig,
  Sun,
  Target,
  Timer,
  TrendingUp,
  Users,
  WandSparkles,
  X,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getPlanLimits } from "@/lib/plans.mjs";
import { cvHasContent, formatCvText } from "@/lib/cv.mjs";
import { secondsUntil } from "@/lib/timer.mjs";
import { accountStateFromCloud } from "@/lib/account-state.mjs";
import { selectConversationContext } from "@/lib/study-prompt.mjs";
import {
  conversationCount,
  conversationPreview,
  conversationTitle,
  migrateChatsToConversations,
  newConversation,
  sortConversations,
} from "@/lib/chat-sessions.mjs";
import type { User as SupabaseUser } from "@supabase/supabase-js";

type Task = {
  id: string;
  title: string;
  due: string;
  subject: string;
  done: boolean;
  date?: string;
};
type ChatLine = { role: "user" | "assistant"; content: string; demo?: boolean };
type Conversation = {
  id: string;
  title: string;
  subject: string;
  messages: ChatLine[];
  createdAt: string;
  updatedAt: string;
};
type CvProfile = {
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
type SavedState = {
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
};
type User = { email: string; name: string };
type RuntimeStatus = {
  aiCredentialsPresent: boolean;
  accountConfigured: boolean;
  cloudDataConfigured: boolean;
  assistantConfigured: boolean;
  billingTestConfigured: boolean;
  quotaEnforced: boolean;
};
type AuthNotice = {
  tone: "error" | "success" | "info";
  message: string;
  email?: string;
  canResend?: boolean;
};
const freeLimits = getPlanLimits("free");
type View =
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

const dayKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Lisbon",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
const emptyCvProfile: CvProfile = {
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
const emptyState: SavedState = {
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
function authMessage(message?: string) {
  const value = (message || "").toLowerCase();
  if (value.includes("invalid login credentials"))
    return "Email ou palavra-passe incorretos.";
  if (value.includes("email not confirmed"))
    return "Confirma o email antes de iniciares sessão. Se não recebeste o link, reenvia abaixo.";
  if (value.includes("already confirmed"))
    return "Este email já está confirmado. Podes iniciar sessão.";
  if (value.includes("user already registered"))
    return "Já existe uma conta com este email. Inicia sessão ou repõe a palavra-passe.";
  if (value.includes("password should be at least"))
    return "A palavra-passe tem de ter pelo menos 8 caracteres.";
  if (value.includes("unable to validate email"))
    return "O email indicado não parece válido.";
  if (value.includes("email address") && value.includes("invalid"))
    return "O email indicado não parece válido. Usa um email real (Gmail, Outlook ou o email da escola).";
  if (value.includes("rate limit"))
    return "Muitas tentativas. Tenta novamente dentro de alguns minutos.";
  if (value.includes("security purposes") || value.includes("only request this after"))
    return "Espera um pouco antes de pedir outro email. O Supabase limita os reenvios.";
  if (value.includes("email address not authorized"))
    return "Este projeto ainda não tem o envio de email autorizado. Contacta o responsável.";
  return message || "Não foi possível concluir a operação.";
}

const MONTHS_SHORT = [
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
const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function dateKeyParts(key: string) {
  const match = key.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function addDaysToKey(key: string, offset: number) {
  const parts = dateKeyParts(key);
  if (!parts) return key;
  const date = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + offset, 12),
  );
  return date.toISOString().slice(0, 10);
}

function daysBetweenKeys(from: string, to: string) {
  const a = dateKeyParts(from);
  const b = dateKeyParts(to);
  if (!a || !b) return 0;
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) -
      Date.UTC(a.year, a.month - 1, a.day)) /
      86400000,
  );
}

function formatDueDisplay(key: string) {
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

function parseLegacyDue(value: string): string | null {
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

function taskDateKey(task: Task): string | null {
  if (task.date && dateKeyParts(task.date)) return task.date;
  return parseLegacyDue(task.due);
}

function taskDueTone(task: Task): "overdue" | "today" | "soon" | "" {
  const key = taskDateKey(task);
  if (!key) return "";
  const difference = daysBetweenKeys(dayKey(new Date()), key);
  if (difference < 0) return "overdue";
  if (difference === 0) return "today";
  if (difference === 1) return "soon";
  return "";
}

function orderedTasks(tasks: Task[]) {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const aKey = taskDateKey(a) || "9999-12-31";
    const bKey = taskDateKey(b) || "9999-12-31";
    return aKey.localeCompare(bKey);
  });
}

function dueLabel(task: Task) {
  if (task.date && dateKeyParts(task.date)) return formatDueDisplay(task.date);
  if (task.due) return task.due;
  return "Sem prazo";
}

function nextTaskFor(tasks: Task[], subject: string) {
  return tasks
    .filter((task) => task.subject === subject && !task.done)
    .sort((a, b) =>
      (taskDateKey(a) || "9999-12-31").localeCompare(taskDateKey(b) || "9999-12-31"),
    )[0];
}

function sortByNextProof(entries: { s: string; proof?: Task }[]) {
  return [...entries].sort((a, b) => {
    const aKey = a.proof ? taskDateKey(a.proof) || "9999-12-31" : "9999-12-31";
    const bKey = b.proof ? taskDateKey(b.proof) || "9999-12-31" : "9999-12-31";
    const byDate = aKey.localeCompare(bKey);
    return byDate !== 0 ? byDate : a.s.localeCompare(b.s, "pt-PT");
  });
}

function formatFullDate(key: string) {
  const parts = dateKeyParts(key);
  if (!parts) return "";
  return new Intl.DateTimeFormat("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Lisbon",
  }).format(new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12)));
}

function dueClass(task: Task, base: string) {
  if (task.done) return base;
  const tone = taskDueTone(task);
  return tone ? `${base} is-${tone}` : base;
}

const subjectColors = [
  "#2440b3",
  "#1e7a52",
  "#9a5b00",
  "#6b4fa0",
  "#b3261e",
  "#0f6e7a",
];

const navigation: {
  id: View;
  label: string;
  icon: typeof Activity;
  group: string;
}[] = [
  { id: "overview", label: "Hoje", icon: HomeIcon, group: "Início" },
  { id: "chat", label: "Assistente", icon: Sparkles, group: "Estudar" },
  { id: "subjects", label: "Disciplinas", icon: BookOpen, group: "Estudar" },
  { id: "summaries", label: "Resumos", icon: FileText, group: "Estudar" },
  { id: "tasks", label: "Tarefas", icon: ListChecks, group: "Organizar" },
  {
    id: "calendar",
    label: "Calendário",
    icon: CalendarDays,
    group: "Organizar",
  },
  { id: "pomodoro", label: "Pomodoro", icon: Timer, group: "Organizar" },
  {
    id: "career",
    label: "Currículo",
    icon: BriefcaseBusiness,
    group: "Mais",
  },
  { id: "premium", label: "Premium", icon: Zap, group: "Mais" },
  { id: "settings", label: "Perfil", icon: Settings2, group: "Mais" },
];

const navGroups = ["Início", "Estudar", "Organizar", "Mais"];
const mobileDrawerGroups = ["Estudar", "Organizar", "Mais"];
const mobileTabs: View[] = ["overview", "chat", "tasks"];

export default function Home() {
  const [view, setView] = useState<View>("overview");
  const [user, setUser] = useState<User | null>(null);
  const [authView, setAuthView] = useState<"login" | "signup">("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<AuthNotice | null>(null);
  const [appState, setAppState] = useState<SavedState>(emptyState);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState("");
  const [dark, setDark] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [aiCount, setAiCount] = useState(0);
  const [summaryCount, setSummaryCount] = useState(0);
  const [plan, setPlan] = useState<"free" | "premium">("free");
  const [chatSubject, setChatSubject] = useState("Geral");
  const [activeChatId, setActiveChatId] = useState("");
  const startedRef = useRef(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState("");
  const [summaryBusy, setSummaryBusy] = useState(false);
  const [summaryText, setSummaryText] = useState("");
  const [summaryOutput, setSummaryOutput] = useState("");
  const [summarySubject, setSummarySubject] = useState("Geral");
  const [summaryYear, setSummaryYear] = useState("11.º ano");
  const [taskDraft, setTaskDraft] = useState("");
  const cvForm = { ...emptyCvProfile, ...appState.cvProfile };
  const setCvForm = (profile: CvProfile) =>
    setAppState((prev) => ({ ...prev, cvProfile: profile }));
  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatus>({
    aiCredentialsPresent: false,
    accountConfigured: false,
    cloudDataConfigured: false,
    assistantConfigured: false,
    billingTestConfigured: false,
    quotaEnforced: false,
  });
  const [syncStatus, setSyncStatus] = useState<
    "local" | "saving" | "saved" | "error"
  >("local");
  const [canSync, setCanSync] = useState(false);
  const chatScroll = useRef<HTMLDivElement>(null);
  const supabase = useMemo(() => createClient(), []);
  const activeAccountRef = useRef<string | null>(null);
  const accountLoadRef = useRef(0);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  }, []);

  const changeAuthView = useCallback((next: "login" | "signup") => {
    setAuthView(next);
    setAuthNotice(null);
  }, []);

  const loadAccount = useCallback(
    async (current: SupabaseUser) => {
      if (!supabase || activeAccountRef.current === current.id) return;
      activeAccountRef.current = current.id;
      const requestId = ++accountLoadRef.current;
      setLoaded(false);
      setCanSync(false);
      setSyncStatus("saving");
      setUser({
        email: current.email || "",
        name: current.user_metadata?.full_name || "Estudante",
      });
      setAppState(
        accountStateFromCloud({
          empty: emptyState,
          cloud: null,
          profile: null,
          metadata: current.user_metadata,
        }) as SavedState,
      );
      try {
        const [profileResult, stateResponse, usageResponse] = await Promise.all([
          supabase
            .from("profiles")
            .select("plan,subscription_status,full_name,school_year,subjects")
            .eq("id", current.id)
            .maybeSingle(),
          fetch("/api/state", { cache: "no-store" }),
          fetch("/api/usage", { cache: "no-store" }),
        ]);
        const cloud = stateResponse.ok
          ? (await stateResponse.json()).state
          : null;
        if (requestId !== accountLoadRef.current) return;
        const profile = profileResult.data;
        const next = accountStateFromCloud({
          empty: emptyState,
          cloud,
          profile,
          metadata: current.user_metadata,
        }) as SavedState;
        setAppState(migrateChatsToConversations(next) as SavedState);
        setSummaryYear(next.year);
        setCanSync(stateResponse.ok);
        setSyncStatus(stateResponse.ok ? "saved" : "error");
        setPlan(
          profile?.plan === "premium" &&
            ["active", "trialing"].includes(profile.subscription_status || "")
            ? "premium"
            : "free",
        );
        if (usageResponse.ok) {
          const usage = await usageResponse.json();
          if (requestId !== accountLoadRef.current) return;
          setAiCount(usage.questions || 0);
          setSummaryCount(usage.summaries || 0);
          if (usage.plan) setPlan(usage.plan);
        }
      } catch {
        if (requestId === accountLoadRef.current) setSyncStatus("error");
      } finally {
        if (requestId === accountLoadRef.current) setLoaded(true);
      }
    },
    [supabase],
  );

  useEffect(() => {
    const raw = localStorage.getItem("studyai_state_v1");
    if (raw) {
      try {
        const saved = JSON.parse(raw);
        const legacySampleTitles = new Set([
          "Rever funções: domínio e contradomínio",
          "Terminar análise do poema “Tabacaria”",
          "Preparar experiência sobre circuitos",
        ]);
        const hadSampleTasks =
          Array.isArray(saved.tasks) &&
          saved.tasks.some((task: Task) => legacySampleTitles.has(task.title));
        const clean = {
          ...emptyState,
          ...saved,
          tasks: (Array.isArray(saved.tasks) ? saved.tasks : []).filter(
            (task: Task) => !legacySampleTitles.has(task.title),
          ),
        };
        if (hadSampleTasks) {
          clean.studyLog = {};
          clean.pomodoroSessions = 0;
          clean.streak = 0;
          if (
            clean.name === "Leonor" &&
            clean.year === "11.º ano" &&
            JSON.stringify(clean.subjects) ===
              JSON.stringify([
                "Matemática A",
                "Português",
                "Física e Química A",
                "Biologia e Geologia",
              ])
          ) {
            clean.name = "Estudante";
            clean.subjects = [];
          }
        }
        if (clean.chats && typeof clean.chats === "object") {
          clean.chats = Object.fromEntries(
            Object.entries(clean.chats).map(([subject, messages]) => [
              subject,
              (messages as ChatLine[]).filter(
                (message) =>
                  !(
                    message.role === "assistant" &&
                    message.content.startsWith("Olá, ") &&
                    message.content.includes("Sou a StudyAI.")
                  ),
              ),
            ]),
          );
        }
        setAppState(migrateChatsToConversations(clean));
        setSummaryYear(clean.year || "11.º ano");
      } catch {}
    }
    const theme = localStorage.getItem("studyai_theme") === "dark";
    setDark(theme);
    document.documentElement.dataset.theme = theme ? "dark" : "light";
    if (supabase) {
      let active = true;
      supabase.auth
        .getUser()
        .then(({ data }) => {
          if (!active) return;
          if (data.user) void loadAccount(data.user);
          else setLoaded(true);
        })
        .catch(() => {
          if (active) setLoaded(true);
        });
      const { data: listener } = supabase.auth.onAuthStateChange(
        (event, session) => {
          if (!active) return;
          if (event === "SIGNED_OUT") {
            accountLoadRef.current += 1;
            activeAccountRef.current = null;
            setUser(null);
            setAppState(emptyState);
            setActiveChatId("");
            startedRef.current = false;
            localStorage.removeItem("studyai_state_v1");
            setCanSync(false);
            setSyncStatus("local");
            setPlan("free");
            setAiCount(0);
            setSummaryCount(0);
            setChatError("");
            setLoaded(true);
          } else if (event === "SIGNED_IN" && session?.user) {
            window.setTimeout(() => {
              if (active) void loadAccount(session.user);
            }, 0);
          }
        },
      );
      return () => {
        active = false;
        listener.subscription.unsubscribe();
      };
    }
    setLoaded(true);
  }, [loadAccount, supabase]);

  useEffect(() => {
    let active = true;
    fetch("/api/status", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (active && data) setRuntimeStatus(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem("studyai_state_v1", JSON.stringify(appState));
    if (user && canSync) {
      let active = true;
      setSyncStatus("saving");
      const timer = window.setTimeout(async () => {
        try {
          const response = await fetch("/api/state", {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ state: appState }),
          });
          if (!response.ok) throw new Error("Sync failed");
          if (active) setSyncStatus("saved");
        } catch {
          if (active) setSyncStatus("error");
        }
      }, 600);
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }
  }, [appState, loaded, user, canSync]);

  useEffect(() => {
    if (!mobileMenu) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenu(false);
    };
    document.body.classList.add("drawer-open");
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.classList.remove("drawer-open");
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileMenu]);

  useEffect(() => {
    chatScroll.current?.scrollTo({
      top: chatScroll.current.scrollHeight,
      behavior: "smooth",
    });
  }, [appState.chats, chatSubject, chatBusy]);

  async function authenticate(form: FormData) {
    if (authBusy) return;
    if (!supabase) {
      setAuthNotice({
        tone: "error",
        message: "As contas online ainda não estão configuradas neste servidor.",
      });
      return;
    }
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const name = String(form.get("name") || "").trim() || "Estudante";
    const year = String(form.get("year") || "11.º ano");
    const subjects = String(form.get("subjects") || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
      .slice(0, 12);
    if (!email || password.length < 8) {
      setAuthNotice({
        tone: "error",
        message:
          "Indica um email e uma palavra-passe com pelo menos 8 caracteres.",
      });
      return;
    }
    if (authView === "signup") {
      if (!form.get("guardian") || !form.get("terms")) {
        setAuthNotice({
          tone: "error",
          message:
            "Confirma a autorização e a leitura dos termos para criar a conta.",
        });
        return;
      }
    }

    setAuthBusy(true);
    setAuthNotice(null);
    startedRef.current = false;
    try {
      if (authView === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${location.origin}/auth/callback`,
            data: { full_name: name, school_year: year, subjects },
          },
        });
        if (error) {
          setAuthNotice({ tone: "error", message: authMessage(error.message) });
          return;
        }
        if (!data.session || !data.user) {
          setAuthNotice({
            tone: "success",
            message: `Conta criada. Enviámos um link de confirmação para ${email}. Abre esse link antes de iniciares sessão. Se não chegar em alguns minutos, verifica o spam ou reenvia.`,
            email,
            canResend: true,
          });
          return;
        }
        setAppState((prev) => ({ ...prev, name, year, subjects }));
        await loadAccount(data.user);
        setView("overview");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error || !data.user) {
          const raw = error?.message || "";
          setAuthNotice({
            tone: "error",
            message: authMessage(raw),
            email,
            canResend: raw.toLowerCase().includes("email not confirmed"),
          });
          return;
        }
        await loadAccount(data.user);
        setView("overview");
      }
    } catch (error) {
      setAuthNotice({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível concluir a operação.",
      });
    } finally {
      setAuthBusy(false);
    }
  }

  async function resendConfirmation(email: string) {
    if (!supabase || !email || resendBusy) return;
    setResendBusy(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: `${location.origin}/auth/callback`,
        },
      });
      if (error) {
        setAuthNotice({
          tone: "error",
          message: authMessage(error.message),
          email,
          canResend: true,
        });
        return;
      }
      setAuthNotice({
        tone: "success",
        message: `Email reenviado para ${email}. Verifica a caixa de entrada e o spam.`,
        email,
        canResend: true,
      });
      notify("Email de confirmação reenviado.");
    } catch {
      setAuthNotice({
        tone: "error",
        message: "Não foi possível reenviar o email agora. Tenta novamente.",
        email,
        canResend: true,
      });
    } finally {
      setResendBusy(false);
    }
  }

  async function logout() {
    try {
      if (supabase) await supabase.auth.signOut();
    } catch {
      // Limpar sempre o estado local, mesmo que a rede falhe.
    } finally {
      localStorage.removeItem("studyai_state_v1");
      setUser(null);
      setAppState(emptyState);
      setCanSync(false);
      setSyncStatus("local");
      setPlan("free");
      setAiCount(0);
      setSummaryCount(0);
      setView("overview");
    }
  }

  function conversationFor(id: string): Conversation | undefined {
    return appState.conversations.find((conversation) => conversation.id === id);
  }

  const currentConversation = conversationFor(activeChatId);
  const chatLines = currentConversation?.messages || [];

  const patchConversation = useCallback(
    (id: string, update: (conversation: Conversation) => Conversation) => {
      setAppState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((conversation) =>
          conversation.id === id ? update(conversation) : conversation,
        ),
      }));
    },
    [],
  );

  function openConversation(id: string) {
    setActiveChatId(id);
    navigate("chat");
  }

  function newChat(subject?: string) {
    const conversation = newConversation(subject || chatSubject);
    setAppState((prev) => ({
      ...prev,
      conversations: [conversation, ...prev.conversations],
    }));
    setActiveChatId(conversation.id);
    setChatError("");
    return conversation;
  }

  function removeConversation(id: string) {
    if (!confirm("Queres eliminar esta conversa? Não pode ser recuperada.")) return;
    setAppState((prev) => ({
      ...prev,
      conversations: prev.conversations.filter((conversation) => conversation.id !== id),
    }));
    if (activeChatId === id) setActiveChatId("");
  }

  function renameConversation(id: string, title: string) {
    patchConversation(id, (conversation) => ({
      ...conversation,
      title: title.trim().slice(0, 80),
      updatedAt: new Date().toISOString(),
    }));
  }

  useEffect(() => {
    if (!loaded || !user) return;
    if (activeChatId && conversationFor(activeChatId)) return;
    const latest = sortConversations(appState.conversations)[0];
    // Uma nova conversa por sessão de entrada, sem apagar as anteriores.
    if (!startedRef.current) {
      startedRef.current = true;
      const previous = latest ? appState.conversations : [];
      const conversation = newConversation(chatSubject);
      setAppState((prev) => ({
        ...prev,
        conversations: [conversation, ...previous],
      }));
      setActiveChatId(conversation.id);
      return;
    }
    if (latest && !activeChatId) setActiveChatId(latest.id);
  }, [loaded, user, appState.conversations, activeChatId, chatSubject]);

  function exportData() {
    const payload = {
      profile: {
        name: appState.name,
        year: appState.year,
        subjects: appState.subjects,
        email: user?.email,
      },
      studyData: appState,
      exportedAt: new Date().toISOString(),
    };
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
    );
    link.download = "studyai-dados.json";
    link.click();
    URL.revokeObjectURL(link.href);
    notify("A tua exportação foi transferida para este dispositivo.");
  }

  async function deleteAccount() {
    if (
      !confirm(
        "Queres mesmo eliminar a tua conta online e os dados guardados? Esta ação é permanente.",
      )
    )
      return;
    const response = await fetch("/api/account", { method: "DELETE" });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      notify(data.error || "Não foi possível eliminar a conta.");
      return;
    }
    try {
      if (supabase) await supabase.auth.signOut();
    } catch {
      // A conta já foi eliminada; só falta limpar a sessão local.
    }
    localStorage.removeItem("studyai_state_v1");
    setUser(null);
    setAppState(emptyState);
    setPlan("free");
    setAiCount(0);
    setSummaryCount(0);
    notify("Conta eliminada.");
  }

  async function saveProfile(name: string, year: string, subjects: string[]) {
    setAppState((prev) => ({ ...prev, name, year, subjects }));
    setSummaryYear(year);
    if (supabase) {
      const {
        data: { user: current },
      } = await supabase.auth.getUser();
      if (current) {
        const { error } = await supabase
          .from("profiles")
          .update({
            full_name: name,
            school_year: year,
            subjects,
            updated_at: new Date().toISOString(),
          })
          .eq("id", current.id);
        if (error) {
          notify("Perfil guardado neste dispositivo. A sincronização falhou.");
          return;
        }
      }
    }
    notify("Perfil guardado.");
  }

  function navigate(next: View) {
    setView(next);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function startStudy(subject?: string) {
    if (subject) setChatSubject(subject);
    const existing = sortConversations(
      appState.conversations.filter(
        (conversation) => (conversation.subject || "Geral") === (subject || "Geral"),
      ),
    )[0];
    if (existing) {
      setActiveChatId(existing.id);
      navigate("chat");
      return;
    }
    newChat(subject);
    navigate("chat");
  }

  async function sendMessage(text: string): Promise<boolean> {
    const prompt = text.trim();
    if (!prompt || chatBusy) return false;
    if (!runtimeStatus.assistantConfigured) {
      notify(
        "O assistente ainda não tem as credenciais necessárias neste servidor.",
      );
      return false;
    }
    const conversation =
      conversationFor(activeChatId) || newConversation(chatSubject);
    if (!conversationFor(activeChatId)) {
      setAppState((prev) => ({
        ...prev,
        conversations: [conversation, ...prev.conversations],
      }));
      setActiveChatId(conversation.id);
    }
    const key = conversation.subject || chatSubject;
    const current = conversation.messages || [];
    const next = [...current, { role: "user" as const, content: prompt }];
    const stamp = new Date().toISOString();
    setChatError("");
    patchConversation(conversation.id, (item) => ({
      ...item,
      subject: key,
      messages: next,
      updatedAt: stamp,
    }));
    setChatBusy(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: selectConversationContext(next),
          year: appState.year,
          subject: key,
        }),
      });
      const data = await response.json();
      if (response.status === 429 && plan === "free")
        setAiCount(Number(freeLimits.questionsPerDay));
      if (!response.ok)
        throw new Error(data.error || "O assistente está indisponível.");
      patchConversation(conversation.id, (item) => ({
        ...item,
        messages: [...next, { role: "assistant", content: data.answer }],
        updatedAt: new Date().toISOString(),
      }));
      setAiCount((value) => value + 1);
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erro inesperado.";
      setChatError(message);
      patchConversation(conversation.id, (item) => ({
        ...item,
        messages: current,
      }));
      return false;
    } finally {
      setChatBusy(false);
    }
  }

  async function generateSummary() {
    if (!runtimeStatus.assistantConfigured) {
      notify(
        "Os resumos com IA ainda não têm credenciais configuradas neste servidor.",
      );
      return;
    }
    setSummaryBusy(true);
    setSummaryOutput("");
    try {
      const response = await fetch("/api/summaries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: summaryText,
          year: summaryYear,
          subject: summarySubject,
        }),
      });
      const data = await response.json();
      if (response.status === 429 && plan === "free")
        setSummaryCount(Number(freeLimits.summariesPerMonth));
      if (!response.ok)
        throw new Error(data.error || "Não foi possível gerar o resumo.");
      setSummaryOutput(data.summary);
      setSummaryCount((value) => value + 1);
      setAppState((prev) => ({
        ...prev,
        summaries: [data.summary, ...prev.summaries].slice(0, 30),
      }));
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Não foi possível gerar o resumo.",
      );
    } finally {
      setSummaryBusy(false);
    }
  }

  function addTask(date?: string) {
    if (!taskDraft.trim()) return;
    const subject = chatSubject === "Geral" ? "Geral" : chatSubject;
    setAppState((prev) => ({
      ...prev,
      tasks: [
        {
          id: crypto.randomUUID(),
          title: taskDraft.trim(),
          due: date ? formatDueDisplay(date) : "Sem prazo",
          date: date || undefined,
          subject,
          done: false,
        },
        ...prev.tasks,
      ],
    }));
    setTaskDraft("");
    notify(
      date
        ? `Tarefa adicionada para ${formatDueDisplay(date)}.`
        : "Tarefa adicionada.",
    );
  }

  function toggleTask(id: string) {
    setAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task,
      ),
    }));
  }

  function removeTask(id: string) {
    if (!confirm("Queres eliminar esta tarefa?")) return;
    setAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((task) => task.id !== id),
    }));
    notify("Tarefa eliminada.");
  }

  function createCv() {
    if (!cvHasContent(cvForm)) {
      notify("Indica o teu nome e pelo menos uma secção de formação, projeto ou competências.");
      return;
    }
    const cv = formatCvText(cvForm);
    setAppState((prev) => ({ ...prev, cv }));
    notify("CV guardado. Revê todos os dados antes de o enviares.");
  }

  function downloadCv() {
    const text = cvHasContent(cvForm) ? formatCvText(cvForm) : appState.cv;
    if (!text) {
      notify("Preenche o CV antes de o transferires.");
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    a.download = "CV-StudyAI.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function printCv() {
    const text = cvHasContent(cvForm) ? formatCvText(cvForm) : appState.cv;
    if (!text) {
      notify("Preenche o CV antes de o guardares em PDF.");
      return;
    }
    window.print();
  }

  async function recoverPassword(email: string) {
    if (!supabase || !email) {
      setAuthNotice({
        tone: "error",
        message: "Escreve primeiro o email da tua conta.",
      });
      return;
    }
    setAuthNotice({
      tone: "info",
      message: "A enviar instruções de reposição…",
    });
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/auth/callback?next=/reset-password`,
    });
    setAuthNotice({
      tone: error ? "error" : "success",
      message: error
        ? authMessage(error.message)
        : "Se o email existir, receberás instruções para repor a palavra-passe.",
      email,
    });
  }

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("studyai_theme", next ? "dark" : "light");
  }

  if (!loaded)
    return (
      <div className="loading-screen">
        <span className="brand-mark">
          <Sparkles />
        </span>
      </div>
    );
  if (!user)
    return (
      <AuthOrLanding
        authView={authView}
        setAuthView={changeAuthView}
        onSubmit={authenticate}
        onRecover={recoverPassword}
        onResend={resendConfirmation}
        notice={authNotice}
        busy={authBusy}
        resendBusy={resendBusy}
        hasSupabase={Boolean(supabase)}
      />
    );

  const selectedItem = navigation.find((item) => item.id === view);
  const selectedTitle = selectedItem?.label || "Hoje";
  const currentGroup = selectedItem?.group || "Início";
  const openTasks = appState.tasks.filter((task) => !task.done).length;
  const remaining =
    plan === "premium"
      ? null
      : Math.max(0, Number(freeLimits.questionsPerDay) - aiCount);
  const summaryRemaining =
    plan === "premium"
      ? null
      : Math.max(0, Number(freeLimits.summariesPerMonth) - summaryCount);
  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        Saltar para o conteúdo
      </a>
      <aside className="sidebar">
        <Brand />
        {navGroups.map((group) => (
          <div key={group}>
            <div className="nav-label">{group}</div>
            <nav className="nav">
              {navigation
                .filter((item) => item.group === group)
                .map((item) => (
                  <NavButton
                    key={item.id}
                    item={item}
                    active={view === item.id}
                    count={item.id === "tasks" ? openTasks : undefined}
                    onClick={() => navigate(item.id)}
                  />
                ))}
            </nav>
          </div>
        ))}
        <div className="sidebar-bottom">
          {plan === "free" && (
            <div className="upgrade">
              <Sparkles size={16} className="spark" />
              <strong>Plano Free</strong>
              <p>
                {Number(freeLimits.questionsPerDay)} perguntas por dia e{" "}
                {Number(freeLimits.summariesPerMonth)} resumos por mês.
              </p>
              <button onClick={() => navigate("premium")}>
                Ver limites <ArrowRight size={12} />
              </button>
            </div>
          )}
          <div className="profile">
            <div className="avatar">
              {appState.name.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <span>{appState.name}</span>
              <small>
                {appState.year} · {plan === "premium" ? "Premium" : "Free"}
              </small>
            </div>
            <button aria-label="Terminar sessão" onClick={logout}>
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <main id="main-content" tabIndex={-1} className={`main${view === "chat" ? " main-chat" : ""}`}>
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label={mobileMenu ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileMenu}
            aria-controls="more-drawer"
          >
            <Menu />
          </button>
          <div className="crumb" aria-label="Localização atual">
            <span className="crumb-brand">StudyAI</span>
            <span className="crumb-sep crumb-brand-sep">/</span>
            <span className="crumb-group">{currentGroup}</span>
            <span className="crumb-sep">/</span>
            <strong>{selectedTitle}</strong>
          </div>
          <div className="top-actions">
            <button
              className="icon-btn"
              onClick={toggleTheme}
              aria-label="Mudar tema"
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="icon-btn"
              aria-label="Lembretes indisponíveis"
              title="Os lembretes automáticos ainda não estão disponíveis."
              onClick={() =>
                notify("Os lembretes automáticos ainda não estão disponíveis.")
              }
            >
              <Bell />
            </button>
            <div className="avatar">
              {appState.name.slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>
        {!runtimeStatus.assistantConfigured && (
          <div className="notice" role="status">
            Assistente de IA indisponível: faltam credenciais de IA e/ou
            configuração de conta e limites no servidor.
          </div>
        )}
        {syncStatus === "error" && (
          <div className="notice" role="alert">
            A sincronização falhou. As alterações permanecem neste navegador e
            não foram confirmadas na cloud.
          </div>
        )}
        {view === "overview" && (
          <Dashboard
            state={appState}
            go={navigate}
            startStudy={startStudy}
            toggleTask={toggleTask}
            assistantReady={runtimeStatus.assistantConfigured}
          />
        )}
        {view === "chat" && (
          <ChatView
            conversations={appState.conversations}
            subjects={appState.subjects}
            activeId={activeChatId}
            lines={chatLines}
            subject={currentConversation?.subject || chatSubject}
            setSubject={setChatSubject}
            busy={chatBusy}
            error={chatError}
            remaining={remaining}
            send={sendMessage}
            scrollRef={chatScroll}
            assistantReady={runtimeStatus.assistantConfigured}
            onNewChat={newChat}
            onOpenConversation={openConversation}
            onDeleteConversation={removeConversation}
            onRenameConversation={renameConversation}
          />
        )}
        {view === "subjects" && (
          <SubjectsView
            subjects={appState.subjects}
            conversations={appState.conversations}
            tasks={appState.tasks}
            go={navigate}
            onOpenConversation={openConversation}
            onNewChat={newChat}
          />
        )}
        {view === "calendar" && (
          <CalendarView
            state={appState}
            onAdd={(title, date, subject) =>
              setAppState((prev) => ({
                ...prev,
                tasks: [
                  {
                    id: crypto.randomUUID(),
                    title,
                    due: formatDueDisplay(date),
                    date,
                    subject: subject || "Evento",
                    done: false,
                  },
                  ...prev.tasks,
                ],
              }))
            }
          />
        )}
        {view === "tasks" && (
          <TasksView
            tasks={appState.tasks}
            draft={taskDraft}
            setDraft={setTaskDraft}
            add={addTask}
            toggle={toggleTask}
            remove={removeTask}
          />
        )}
        {view === "summaries" && (
          <SummariesView
            busy={summaryBusy}
            text={summaryText}
            setText={setSummaryText}
            output={summaryOutput}
            generate={generateSummary}
            history={appState.summaries}
            onSelectSummary={setSummaryOutput}
            subject={summarySubject}
            setSubject={setSummarySubject}
            year={summaryYear}
            setYear={setSummaryYear}
            subjects={appState.subjects}
            assistantReady={runtimeStatus.assistantConfigured}
            summaryRemaining={summaryRemaining}
          />
        )}
        {view === "career" && (
          <CareerView
            form={cvForm}
            setForm={setCvForm}
            cv={appState.cv}
            setCv={(cv) => setAppState((prev) => ({ ...prev, cv }))}
            create={createCv}
            download={downloadCv}
            print={printCv}
          />
        )}
        {view === "premium" && <PremiumView plan={plan} />}
        {view === "pomodoro" && (
          <PomodoroView
            sessions={appState.pomodoroSessions}
            studyLog={appState.studyLog}
            streak={appState.streak}
            weeklyMinutes={Object.entries(appState.studyLog)
              .filter(([date]) => date >= dayKey(new Date(Date.now() - 6 * 86400000)))
              .reduce((total, [, minutes]) => total + minutes, 0)}
            onComplete={() => {
              const today = dayKey(new Date());
              setAppState((prev) => ({
                ...prev,
                pomodoroSessions: prev.pomodoroSessions + 1,
                streak: Math.max(prev.streak, 1),
                studyLog: {
                  ...prev.studyLog,
                  [today]: (prev.studyLog[today] || 0) + 25,
                },
              }));
            }}
          />
        )}
        {view === "settings" && (
          <SettingsView
            state={appState}
            user={user}
            plan={plan}
            syncStatus={syncStatus}
            save={saveProfile}
            exportData={exportData}
            deleteAccount={deleteAccount}
            onBilling={() => navigate("premium")}
          />
        )}
      </main>

      {mobileMenu && (
        <>
          <div
            className="drawer-scrim"
            aria-hidden="true"
            onClick={() => setMobileMenu(false)}
          />
          <aside
            className="mobile-drawer"
            id="more-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
          >
            <div className="drawer-head">
              <div>
                <h2 id="drawer-title">Mais</h2>
                <p className="drawer-sub">Disciplinas, organização e conta.</p>
              </div>
              <button
                className="drawer-close"
                onClick={() => setMobileMenu(false)}
                aria-label="Fechar menu"
                autoFocus
              >
                <X size={18} />
              </button>
            </div>
            <div className="drawer-groups">
              {mobileDrawerGroups.map((group) => (
                <div className="drawer-group" key={group}>
                  <div className="nav-label">
                    {group === "Mais" ? "Preparar e gerir" : group}
                  </div>
                  <nav className="nav">
                    {navigation
                      .filter((item) => item.group === group)
                      .map((item) => (
                        <NavButton
                          key={item.id}
                          item={item}
                          active={view === item.id}
                          onClick={() => navigate(item.id)}
                        />
                      ))}
                  </nav>
                </div>
              ))}
            </div>
            <div className="drawer-profile">
              <div className="profile">
                <div className="avatar">
                  {appState.name.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <span>{appState.name}</span>
                  <small>
                    {appState.year} · {plan === "premium" ? "Premium" : "Free"}
                  </small>
                </div>
                <button aria-label="Terminar sessão" onClick={logout}>
                  <LogOut size={16} />
                </button>
              </div>
            </div>
          </aside>
        </>
      )}

      <nav className="mobile-nav" aria-label="Navegação móvel">
        {mobileTabs.map((id) => {
          const item = navigation.find((entry) => entry.id === id);
          if (!item) return null;
          const Icon = item.icon;
          return (
            <button
              key={id}
              className={view === id ? "active" : ""}
              aria-current={view === id ? "page" : undefined}
              onClick={() => navigate(id)}
            >
              <Icon />
              {item.label}
            </button>
          );
        })}
        <button
          className={!mobileTabs.includes(view) || mobileMenu ? "active" : ""}
          aria-haspopup="dialog"
          aria-controls="more-drawer"
          aria-expanded={mobileMenu}
          onClick={() => setMobileMenu(true)}
        >
          <MoreHorizontal />
          Mais
        </button>
      </nav>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">
        <Sparkles size={18} strokeWidth={2.6} />
      </div>
      <span>
        Study<b>AI</b>
      </span>
    </div>
  );
}
function NavButton({
  item,
  active,
  count,
  onClick,
}: {
  item: (typeof navigation)[number];
  active: boolean;
  count?: number;
  onClick: () => void;
}) {
  const Icon = item.icon;
  return (
    <button className={active ? "active" : ""} onClick={onClick}>
      <Icon />
      <span>{item.label}</span>
      {typeof count === "number" && count > 0 && (
        <span className="nav-count" aria-label={`${count} tarefas abertas`}>
          {count}
        </span>
      )}
    </button>
  );
}

function AuthOrLanding({
  authView,
  setAuthView,
  onSubmit,
  onRecover,
  onResend,
  notice,
  busy,
  resendBusy,
  hasSupabase,
}: {
  authView: "login" | "signup";
  setAuthView: (view: "login" | "signup") => void;
  onSubmit: (form: FormData) => void;
  onRecover: (email: string) => void;
  onResend: (email: string) => void;
  notice: AuthNotice | null;
  busy: boolean;
  resendBusy: boolean;
  hasSupabase: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [linkNotice, setLinkNotice] = useState("");
  const feedbackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => {
      feedbackRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const auth = params.get("auth");
    if (auth === "confirm-error") {
      setLinkNotice(
        "O link de confirmação expirou ou já foi usado. Pede um novo email ou inicia sessão.",
      );
    } else if (auth === "confirmed") {
      setLinkNotice("Email confirmado. Já podes iniciar sessão.");
    }
    if (auth) {
      params.delete("auth");
      const query = params.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${query ? `?${query}` : ""}`,
      );
    }
  }, []);
  if (open && !hasSupabase)
    return (
      <div className="auth-page">
        <div className="auth-side">
          <Brand />
          <div>
            <div className="hero-kicker">Contas online</div>
            <h1>Falta ligar o serviço de contas.</h1>
            <p>
              Este ambiente ainda não tem o Supabase configurado. Sem essas
              credenciais não é possível criar contas nem garantir limites por
              utilizador — por isso não há modo de demonstração.
            </p>
          </div>
          <div className="small-note" style={{ color: "#c4bfd9" }}>
            StudyAI · autenticação e dados por conta
          </div>
        </div>
        <div className="auth-form">
          <div className="auth-box">
            <button
              type="button"
              className="secondary"
              onClick={() => setOpen(false)}
              style={{ marginBottom: 25 }}
            >
              ← Voltar à página inicial
            </button>
            <div className="eyebrow">Configuração necessária</div>
            <h2>Contas ainda não disponíveis.</h2>
            <p>
              O proprietário do projeto tem de configurar as variáveis do
              Supabase antes de ativar o login e o registo.
            </p>
            <div className="notice">
              São necessárias as chaves públicas e a chave administrativa do
              Supabase, e a migração SQL em <code>supabase/migrations</code>.
            </div>
            {process.env.NODE_ENV === "development" && (
              <p className="small-note">
                Desenvolvimento: consulta o README para configurar o
                <code> .env.local</code>.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  if (open)
    return (
      <div className="auth-page">
        <div className="auth-side">
          <Brand />
          <div>
            <div className="hero-kicker">Aprende ao teu ritmo</div>
            <h1>O teu espaço de estudo, em qualquer dispositivo.</h1>
            <p>
              Cria uma conta para guardar tarefas, resumos e conversas. O plano
              Free inclui limites diários de IA; o Premium não tem limite.
            </p>
          </div>
          <div className="small-note" style={{ color: "#c4bfd9" }}>
            StudyAI · contas protegidas e dados sincronizados
          </div>
        </div>
        <div className="auth-form">
          <form
            className="auth-box"
            aria-busy={busy}
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) onSubmit(new FormData(e.currentTarget));
            }}
          >
            <button
              type="button"
              className="secondary"
              onClick={() => setOpen(false)}
              style={{ marginBottom: 25 }}
            >
              ← Voltar à página inicial
            </button>
            <div className="eyebrow">
              {authView === "login" ? "Olá de novo" : "Começa aqui"}
            </div>
            <h2>
              {authView === "login" ? "Entra na StudyAI" : "Cria a tua conta"}
            </h2>
            <p>
              {authView === "login"
                ? "Continua de onde ficaste."
                : "O teu espaço de estudo começa aqui."}
            </p>
            {linkNotice && (
              <div className="auth-feedback info" role="status" aria-live="polite">
                <p>{linkNotice}</p>
              </div>
            )}
            {authView === "signup" && (
              <>
                <div className="field">
                  <label htmlFor="name">Nome</label>
                  <input
                    id="name"
                    name="name"
                    className="input"
                    autoComplete="name"
                    required
                    placeholder="Como te chamamos?"
                  />
                </div>
                <div className="field">
                  <label htmlFor="year">Ano escolar</label>
                  <select
                    id="year"
                    name="year"
                    className="select-input"
                    defaultValue="11.º ano"
                  >
                    {[
                      "7.º ano",
                      "8.º ano",
                      "9.º ano",
                      "10.º ano",
                      "11.º ano",
                      "12.º ano",
                      "Ensino superior",
                    ].map((year) => (
                      <option key={year}>{year}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="subjects">Disciplinas</label>
                  <input
                    id="subjects"
                    name="subjects"
                    className="input"
                    placeholder="Ex.: Matemática A, Português"
                  />
                  <small className="field-hint">
                    Separa as disciplinas por vírgulas. Podes alterá-las mais
                    tarde.
                  </small>
                </div>
              </>
            )}
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                className="input"
                type="email"
                autoComplete="email"
                required
                placeholder="tu@exemplo.pt"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="password">Palavra-passe</label>
              <input
                id="password"
                name="password"
                className="input"
                type="password"
                autoComplete={
                  authView === "login" ? "current-password" : "new-password"
                }
                minLength={8}
                required
                placeholder="Pelo menos 8 caracteres"
              />
            </div>
            {authView === "login" && hasSupabase && (
              <button
                type="button"
                className="recover-link"
                onClick={() => onRecover(emailInput)}
                disabled={busy}
              >
                Esqueceste-te da palavra-passe?
              </button>
            )}
            {authView === "signup" && (
              <div className="notice">
                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                    marginBottom: 9,
                  }}
                >
                  <input
                    type="checkbox"
                    name="terms"
                    required
                    style={{ marginTop: 2 }}
                  />
                  <span>
                    Li e aceito os <a href="/terms">Termos de utilização</a> e a{" "}
                    <a href="/privacy">Política de privacidade</a>.
                  </span>
                </label>
                <label
                  style={{ display: "flex", alignItems: "flex-start", gap: 8 }}
                >
                  <input
                    type="checkbox"
                    name="guardian"
                    required
                    style={{ marginTop: 2 }}
                  />
                  <span>
                    Confirmo que tenho autorização para criar uma conta. Se sou
                    menor de idade, obtive autorização do meu encarregado de
                    educação. Este protótipo não verifica essa autorização.
                  </span>
                </label>
              </div>
            )}
            {notice && (
              <div
                ref={feedbackRef}
                className={`auth-feedback ${notice.tone}`}
                role={notice.tone === "error" ? "alert" : "status"}
                aria-live="polite"
              >
                <p>{notice.message}</p>
                {notice.canResend && notice.email && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => onResend(notice.email || "")}
                    disabled={resendBusy || busy}
                  >
                    {resendBusy
                      ? "A reenviar…"
                      : "Reenviar email de confirmação"}
                  </button>
                )}
              </div>
            )}
            <button className="primary" type="submit" disabled={busy}>
              {busy ? (
                <LoaderCircle className="spin" size={14} />
              ) : null}
              {authView === "login"
                ? busy
                  ? "A entrar…"
                  : "Entrar"
                : busy
                  ? "A criar conta…"
                  : "Criar conta"}{" "}
              {!busy && <ArrowRight size={14} />}
            </button>
            <p className="small-note" style={{ marginTop: 15 }}>
              {authView === "signup" ? (
                <>
                  A conta requer confirmação do email. A reposição de
                  palavra-passe está disponível no início de sessão.
                </>
              ) : (
                <>
                  Ao iniciar sessão, aplica-se a versão atual dos{" "}
                  <a href="/terms">Termos de utilização</a> e da{" "}
                  <a href="/privacy">Política de privacidade</a>.
                </>
              )}
            </p>
            <div className="auth-switch">
              {authView === "login"
                ? "Ainda não tens conta?"
                : "Já tens conta?"}{" "}
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  setAuthView(authView === "login" ? "signup" : "login")
                }
              >
                {authView === "login" ? "Criar conta" : "Iniciar sessão"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );

  return (
    <div className="landing">
      <header className="landing-nav">
        <Brand />
        <nav className={menu ? "open" : ""} onClick={() => setMenu(false)}>
          <a href="#como-funciona">Como funciona</a>
          <a href="#ferramentas">Ferramentas</a>
          <a href="#precos">Planos</a>
          <a href="/sobre">Sobre</a>
        </nav>
        <div className="landing-actions">
          <button
            className="login-link"
            onClick={() => {
              setAuthView("login");
              setOpen(true);
            }}
          >
            Iniciar sessão
          </button>
          <button
            className="primary"
            onClick={() => {
              setAuthView("signup");
              setOpen(true);
            }}
          >
            Criar conta <ArrowRight size={14} />
          </button>
        </div>
        <button
          className="icon-btn landing-menu"
          onClick={() => setMenu(!menu)}
          aria-label={menu ? "Fechar menu" : "Abrir menu"}
          aria-expanded={menu}
        >
          <Menu />
        </button>
      </header>

      {linkNotice && (
        <div
          className="auth-feedback error landing-banner"
          role="status"
          aria-live="polite"
        >
          <p>{linkNotice}</p>
          <button
            className="secondary"
            onClick={() => {
              setAuthView("login");
              setOpen(true);
            }}
          >
            Iniciar sessão
          </button>
        </div>
      )}

      <section className="landing-hero">
        <div className="landing-copy">
          <div className="landing-pill">
            <Sparkles size={13} /> Feito para o 7.º ao 12.º ano em Portugal
          </div>
          <h1>
            Sabe sempre o que <span>estudar a seguir.</span>
          </h1>
          <p>
            A StudyAI junta assistente, resumos e organização num só espaço.
            Começa pelo próximo passo — e percebe a matéria, em vez de só copiar
            a resposta.
          </p>
          <div className="landing-buttons">
            <button
              className="primary"
              onClick={() => {
                setAuthView("signup");
                setOpen(true);
              }}
            >
              Criar conta grátis <ArrowRight size={15} />
            </button>
            <button
              className="learn-link"
              onClick={() => {
                setAuthView("login");
                setOpen(true);
              }}
            >
              <span>→</span> Já tenho conta
            </button>
          </div>
          <div className="trustline">
            <span>Grátis para começar. Sem cartão.</span>
          </div>
        </div>
        <div className="landing-visual">
          <div className="visual-glow" />
          <div className="mock-window">
            <div className="mock-top">
              <span />
              <span />
              <span />
              <small>Pré-visualização</small>
            </div>
            <div className="mock-content">
          <div className="mock-greet">
            Hoje, Inês <small>O teu plano por prioridade</small>
          </div>
              <div className="mock-priority">
                <div className="mock-kicker">
                  Prioridade de hoje <span>Hoje, 22 out</span>
                </div>
                <b>Acabar o resumo de Biologia</b>
                <small>Biologia e Geologia · Abre o assistente</small>
                <span className="mock-button">
                  Estudar agora <ArrowRight />
                </span>
              </div>
              <div className="mock-tiny-title">A seguir</div>
              <div className="mock-event">
                <i /> <span>Ler o capítulo 4 de Português · Amanhã</span>
              </div>
              <div className="mock-event">
                <i style={{ background: "#1e7a52" }} />{" "}
                <span>Rever funções quadráticas · Sex, 24 out</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section" id="como-funciona">
        <div className="section-intro">
          <div className="eyebrow">Como funciona</div>
          <h2>
            Um passo de cada vez.
            <br />
            Sempre com o porquê.
          </h2>
          <p>
            A StudyAI não despeja respostas. Guia-te pela matéria até
            conseguires resolver sozinho.
          </p>
        </div>
        <div className="landing-steps">
          <article className="step-card">
            <span>01</span>
            <h3>Diz o que queres aprender</h3>
            <p>
              Escolhe a disciplina e escreve a dúvida, o enunciado ou cola os
              apontamentos da aula.
            </p>
          </article>
          <article className="step-card">
            <span>02</span>
            <h3>Recebe um caminho, não um atalho</h3>
            <p>
              A IA divide o problema em passos, faz perguntas e explica cada
              parte em português europeu.
            </p>
          </article>
          <article className="step-card">
            <span>03</span>
            <h3>Organiza e acompanha</h3>
            <p>
              Transforma o estudo em tarefas e sessões Pomodoro, e vê o
              progresso a crescer na semana.
            </p>
          </article>
        </div>
      </section>

      <section className="landing-tools" id="ferramentas">
        <div>
          <div className="eyebrow">Ferramentas</div>
          <h2>
            Tudo o que precisas
            <br />
            para estudar melhor.
          </h2>
          <p>
            Um espaço único para organizar o estudo e tirar dúvidas, sem andar a
            saltar entre cinco aplicações.
          </p>
          <button
            className="primary"
            onClick={() => {
              setAuthView("signup");
              setOpen(true);
            }}
          >
            Criar conta grátis <ArrowRight size={14} />
          </button>
        </div>
        <div className="landing-tool-list">
          <div>
            <span className="tool-badge purple">
              <Sparkles />
            </span>
            <b>Estudar</b>
            <small>Assistente, resumos e disciplinas</small>
            <ArrowRight />
          </div>
          <div>
            <span className="tool-badge green">
              <ListChecks />
            </span>
            <b>Organizar</b>
            <small>Tarefas, calendário e Pomodoro</small>
            <ArrowRight />
          </div>
          <div>
            <span className="tool-badge orange">
              <BriefcaseBusiness />
            </span>
            <b>Preparar</b>
            <small>Currículo e próximos passos</small>
            <ArrowRight />
          </div>
        </div>
      </section>

      <section className="landing-section" id="seguranca">
        <div className="section-intro">
          <div className="eyebrow">Privacidade</div>
          <h2>
            Feito com cuidado.
            <br />
            Porque são dados de menores.
          </h2>
          <p>
            Privacidade não é um extra: é parte do produto desde o primeiro dia.
          </p>
        </div>
        <div className="privacy-strip">
          <div className="privacy-item">
            <ShieldCheck />
            <div>
              <b>Dados sob controlo</b>
              <small>Exporta os teus dados ou elimina a conta no perfil.</small>
            </div>
          </div>
          <div className="privacy-item">
            <Users />
            <div>
              <b>Pensado para famílias</b>
              <small>
                O registo pede autorização do encarregado de educação.
              </small>
            </div>
          </div>
          <div className="privacy-item">
            <Target />
            <div>
              <b>Sem respostas inventadas</b>
              <small>
                A IA admite quando não sabe. Revê sempre com os teus materiais.
              </small>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-pricing" id="precos">
        <div className="eyebrow">Planos</div>
        <h2>
          Começa grátis.
          <br />
          Sem limites quando precisares.
        </h2>
        <p>Uma conta, dois níveis de utilização. Sem cartão para começar.</p>
        <div className="landing-plan-grid">
          <article className="landing-plan-card">
            <div className="landing-plan-top">
              <small>StudyAI Free</small>
              <span className="plan-badge">Para começar</span>
            </div>
            <b>Organiza o estudo e experimenta a IA.</b>
            <ul>
              <li>
                <Check size={13} /> {Number(freeLimits.questionsPerDay)}{" "}
                perguntas à IA por dia
              </li>
              <li>
                <Check size={13} /> {Number(freeLimits.summariesPerMonth)}{" "}
                resumos por mês
              </li>
              <li>
                <Check size={13} /> Tarefas, calendário, Pomodoro e currículo
              </li>
            </ul>
            <button
              className="primary"
              onClick={() => {
                setAuthView("signup");
                setOpen(true);
              }}
            >
              Criar conta grátis <ArrowRight size={14} />
            </button>
          </article>
          <article className="landing-plan-card is-premium">
            <div className="landing-plan-top">
              <small>StudyAI Premium</small>
              <span className="plan-badge">
                <Zap size={11} /> Sem limite
              </span>
            </div>
            <b>Para quem usa a IA todos os dias.</b>
            <ul>
              <li>
                <Check size={13} /> Perguntas à IA sem limite
              </li>
              <li>
                <Check size={13} /> Resumos sem limite
              </li>
              <li>
                <Check size={13} /> Tudo o que está incluído no Free
              </li>
            </ul>
            <div className="landing-plan-meta">
              A ativação Premium é gerida pela equipa nesta versão. Não são
              feitas cobranças no site.
            </div>
          </article>
        </div>
        <div className="landing-footnote">
          O Free tem limites de utilização da IA. O Premium não tem limite de
          perguntas nem de resumos. A subscrição automática ainda não está
          ativa.
        </div>
      </section>

      <section className="landing-section" id="equipa">
        <div className="section-intro">
          <div className="eyebrow">Quem somos</div>
          <h2>
            Um projeto de três estudantes,
            <br />
            para estudantes.
          </h2>
          <p>
            A StudyAI nasceu num trabalho escolar de criação de empresa, com um
            objetivo simples: construir a ferramenta que gostaríamos de ter tido
            mais cedo.
          </p>
        </div>
        <div className="team-grid">
          <div className="team-card">
            <b>Pedro Ramos</b>
            <small>Produto e desenvolvimento</small>
          </div>
          <div className="team-card">
            <b>Martim</b>
            <small>Equipa StudyAI</small>
          </div>
          <div className="team-card">
            <b>Vicente</b>
            <small>Equipa StudyAI</small>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <Brand />
        <span>© 2026 StudyAI. Aprende ao teu ritmo.</span>
        <span>
          <a href="/sobre">Sobre</a> · <a href="/privacy">Privacidade</a> ·{" "}
          <a href="/terms">Termos</a>
        </span>
      </footer>
    </div>
  );
}

function Dashboard({
  state,
  go,
  startStudy,
  toggleTask,
  assistantReady,
}: {
  state: SavedState;
  go: (view: View) => void;
  startStudy: (subject?: string) => void;
  toggleTask: (id: string) => void;
  assistantReady: boolean;
}) {
  const pending = orderedTasks(state.tasks.filter((task) => !task.done));
  const priority = pending[0];
  const done = state.tasks.filter((task) => task.done).length;
  const weeklyMinutes = Object.entries(state.studyLog)
    .filter(([date]) => date >= dayKey(new Date(Date.now() - 6 * 86400000)))
    .reduce((total, [, minutes]) => total + minutes, 0);
  const timeLabel =
    weeklyMinutes >= 60
      ? `${Math.floor(weeklyMinutes / 60)}h ${String(weeklyMinutes % 60).padStart(2, "0")}m`
      : `${weeklyMinutes} min`;
  const todayKey = dayKey(new Date());
  const todayLong = new Intl.DateTimeFormat("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Lisbon",
  }).format(new Date());
  const todayTasks = pending.filter(
    (task) => taskDateKey(task) === todayKey,
  ).length;
  const openCount = pending.length;
  const priorityKey = priority ? taskDateKey(priority) : null;
  const priorityDifference = priorityKey
    ? daysBetweenKeys(todayKey, priorityKey)
    : null;
  const prioritySubject = priority?.subject || "Geral";
  const priorityColor =
    subjectColors[
      Math.max(
        0,
        state.subjects.findIndex((subject) => subject === prioritySubject),
      ) % subjectColors.length
    ];
  const priorityLabel =
    priorityDifference === null
      ? "Próxima prioridade"
      : priorityDifference < 0
        ? "Prioridade atrasada"
        : priorityDifference === 0
          ? "Prioridade de hoje"
          : "Próxima prioridade";
  const priorityWhy =
    priorityDifference === null
      ? "Sem prazo definido. Escolhe um momento para começar."
      : priorityDifference < 0
        ? "Está atrasada. Começa por aqui."
        : "É o prazo mais próximo. Começa por aqui.";

  return (
    <>
      <header className="page-head">
        <div className="eyebrow">Início · {todayLong}</div>
        <div className="page-head-row">
          <div>
            <h1 className="view-title">Hoje, {state.name}.</h1>
            <p className="view-desc">
              O teu plano de estudo, por ordem de prioridade.
            </p>
          </div>
          <div className="head-meta" aria-label="Resumo das tarefas">
            <strong>{openCount}</strong>{" "}
            {openCount === 1 ? "tarefa aberta" : "tarefas abertas"}
            <span className="dot">·</span>
            <strong>{todayTasks}</strong>{" "}
            {todayTasks === 1 ? "entrega hoje" : "entregas hoje"}
          </div>
        </div>
      </header>

      {priority ? (
        <section className="priority" aria-labelledby="priority-title">
          <div className="priority-main">
            <div className="priority-kicker">
              <span className="marker" />
              {priorityLabel}
              <span className="due-pill">{dueLabel(priority)}</span>
            </div>
            {priorityKey && (
              <p className="priority-date">{formatFullDate(priorityKey)}</p>
            )}
            <h2 id="priority-title">{priority.title}</h2>
            <p className="priority-meta">
              <span
                className="subject-dot"
                style={{ background: priorityColor }}
              />
              <span>{priority.subject}</span>
              <span className="meta-sep">·</span>
              <span className="with-icon">
                <Sparkles size={13} />
                {assistantReady
                  ? "Abre o assistente da disciplina"
                  : "Consulta a tarefa para continuares"}
              </span>
            </p>
            <p className="priority-why">{priorityWhy}</p>
          </div>
          <div className="priority-actions">
            <button
              className="primary"
              onClick={() =>
                assistantReady ? startStudy(priority.subject) : go("tasks")
              }
            >
              {assistantReady ? "Estudar agora" : "Abrir tarefa"}
              <ArrowRight size={15} />
            </button>
            <button className="text-btn" onClick={() => go("tasks")}>
              Ver tarefa
            </button>
          </div>
        </section>
      ) : (
        <section className="priority priority-empty">
          <div className="priority-main">
            <div className="priority-kicker">
              <span className="marker" />
              Tudo em dia
            </div>
            <h2>Não tens tarefas abertas.</h2>
            <p className="priority-meta">
              Cria o próximo passo para dares início ao teu plano.
            </p>
          </div>
          <div className="priority-actions">
            <button className="primary" onClick={() => go("tasks")}>
              Criar tarefa <ArrowRight size={15} />
            </button>
          </div>
        </section>
      )}

      <section className="quick-section" aria-labelledby="quick-title">
        <div className="section-head">
          <h2 id="quick-title">Estudar agora</h2>
        </div>
        <div className="quick-grid">
          <button className="quick-card" onClick={() => go("chat")} aria-label="Abrir o assistente de estudo">
            <span className="quick-icon">
              <Sparkles />
            </span>
            <span className="quick-copy">
              <strong>Assistente</strong>
              <small>Explicações passo a passo</small>
            </span>
            <ChevronRight className="quick-arrow" />
          </button>
          <button className="quick-card" onClick={() => go("summaries")} aria-label="Abrir os resumos">
            <span className="quick-icon green">
              <FileText />
            </span>
            <span className="quick-copy">
              <strong>Resumos</strong>
              <small>Criar a partir de apontamentos</small>
            </span>
            <ChevronRight className="quick-arrow" />
          </button>
          <button className="quick-card" onClick={() => go("subjects")} aria-label="Abrir as disciplinas">
            <span className="quick-icon yellow">
              <BookOpen />
            </span>
            <span className="quick-copy">
              <strong>Disciplinas</strong>
              <small>
                {state.subjects.length
                  ? `${state.subjects.length} disciplinas`
                  : "Organiza as tuas matérias"}
              </small>
            </span>
            <ChevronRight className="quick-arrow" />
          </button>
        </div>
      </section>

      <div className="dash-grid">
        <section className="tasks-panel panel" aria-labelledby="next-title">
          <div className="section-head">
            <div>
              <h2 id="next-title">A seguir</h2>
              <p className="panel-title-note">Por ordem de prazo.</p>
            </div>
            <button className="sub-link" onClick={() => go("tasks")}>
              Ver todas as tarefas <ArrowRight />
            </button>
          </div>
          {pending.length ? (
            <ul className="task-list">
              {pending.slice(0, 3).map((task) => {
                return (
                  <li className="task-row" key={task.id}>
                    <button
                      className="task-check"
                      onClick={() => toggleTask(task.id)}
                      aria-label={`Concluir: ${task.title}`}
                    >
                      <span className="box">
                        <Check />
                      </span>
                    </button>
                    <div className="task-main">
                      <strong>{task.title}</strong>
                      <div className="task-meta">
                        <span className="task-subject">{task.subject}</span>
                        <span className="dot">·</span>
                        <span className={dueClass(task, "due")}>
                          <Clock3 />
                          {dueLabel(task)}
                        </span>
                      </div>
                    </div>
                    <button
                      className="task-arrow"
                      onClick={() => go("tasks")}
                      aria-label={`Abrir tarefas: ${task.title}`}
                    >
                      <ChevronRight />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty">
              Ainda não tens tarefas abertas. Cria o primeiro passo.
            </div>
          )}
        </section>

        <aside
          className="progress-panel panel"
          aria-labelledby="progress-title"
        >
          <div className="section-head">
            <h2 id="progress-title">O teu progresso</h2>
            <button className="sub-link" onClick={() => go("pomodoro")}>
              Estatísticas <ArrowRight />
            </button>
          </div>
          <div className="metrics">
            <div className="metric">
              <strong>{timeLabel}</strong>
              <span>esta semana</span>
            </div>
            <div className="metric">
              <strong>
                {done}/{state.tasks.length}
              </strong>
              <span>tarefas feitas</span>
            </div>
            <div className="metric">
              <strong>{state.streak} dias</strong>
              <span>sequência</span>
            </div>
          </div>
          <div className="chart-head">
            <span>Últimos 7 dias</span>
            <span>minutos</span>
          </div>
          <StudyBars log={state.studyLog} />
        </aside>
      </div>
    </>
  );
}

function StudyBars({ log }: { log: Record<string, number> }) {
  const days = [6, 5, 4, 3, 2, 1, 0].map((offset) => {
    const date = new Date(Date.now() - offset * 86400000);
    return {
      key: dayKey(date),
      label: new Intl.DateTimeFormat("pt-PT", {
        day: "numeric",
        month: "short",
        timeZone: "Europe/Lisbon",
      }).format(date),
      minutes: log[dayKey(date)] || 0,
    };
  });
  const max = Math.max(60, ...days.map((day) => day.minutes));
  const values = days.map((day) => day.minutes).join(", ");
  return (
    <>
      <svg
        className="spark"
        viewBox="0 0 260 76"
        role="img"
        aria-label={`Tempo de estudo nos últimos sete dias: ${values} minutos.`}
      >
        <line className="spark-axis" x1="0" y1="70" x2="260" y2="70" />
        {days.map((day, index) => {
          const height = Math.max(2, (day.minutes / max) * 62);
          return (
            <rect
              className={`bar${index === days.length - 1 ? " today" : ""}`}
              key={day.key}
              x={8 + index * 34}
              y={70 - height}
              width="20"
              height={height}
              rx="3"
            >
              <title>
                {day.label}: {day.minutes} min
              </title>
            </rect>
          );
        })}
      </svg>
      <div className="chart-range">
        <span>{days[0].label}</span>
        <span>{days[days.length - 1].label}</span>
      </div>
    </>
  );
}

function ChatView({
  conversations,
  subjects,
  activeId,
  lines,
  subject,
  setSubject,
  busy,
  error,
  remaining,
  send,
  scrollRef,
  assistantReady,
  onNewChat,
  onOpenConversation,
  onDeleteConversation,
  onRenameConversation,
}: {
  conversations: Conversation[];
  subjects: string[];
  activeId: string;
  lines: ChatLine[];
  subject: string;
  setSubject: (s: string) => void;
  busy: boolean;
  error: string;
  remaining: number | null;
  send: (text: string) => Promise<boolean>;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  assistantReady: boolean;
  onNewChat: (subject?: string) => void;
  onOpenConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, title: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const active = conversations.find((item) => item.id === activeId);
  const canAsk = assistantReady && (remaining === null || remaining > 0);
  const ordered = sortConversations(conversations);
  const filtered = search.trim()
    ? ordered.filter((item) => {
        const query = search.trim().toLowerCase();
        return (
          conversationTitle(item).toLowerCase().includes(query) ||
          conversationPreview(item).toLowerCase().includes(query) ||
          (item.subject || "").toLowerCase().includes(query)
        );
      })
    : ordered;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !canAsk || busy) return;
    const message = draft;
    if (await send(message)) {
      setDraft((current) => (current === message ? "" : current));
    }
  }
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Estudar · aprender com calma</div>
          <h1 className="view-title">Assistente</h1>
          <p className="view-desc">
            Uma explicação de cada vez. O importante é perceberes o caminho.
          </p>
        </div>
        <div className="chat-actions">
          {assistantReady && (
            <span className={`quota${remaining === 0 ? " is-empty" : ""}`}>
              <Zap size={12} />{" "}
              {remaining === null ? "Sem limite" : `${remaining} perguntas hoje`}
            </span>
          )}
          <button
            className="secondary chat-new"
            onClick={() => onNewChat(subject)}
            disabled={busy}
          >
            <Plus size={14} /> Nova conversa
          </button>
        </div>
      </div>
      <div className="chat-layout">
        <aside className="chat-history" aria-label="Histórico de conversas">
          <div className="chat-history-head">
            <div>
              <strong>Conversas</strong>
              <small>{conversations.length} guardadas</small>
            </div>
            <button
              className="icon-btn icon-btn-sm"
              onClick={() => setHistoryOpen(!historyOpen)}
              aria-label={historyOpen ? "Fechar histórico" : "Abrir histórico"}
              aria-expanded={historyOpen}
              aria-controls="chat-history-list"
            >
              <ChevronDown className={historyOpen ? "flip" : ""} />
            </button>
          </div>
          <div className="chat-search">
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Procurar conversa…"
              aria-label="Procurar conversa"
            />
          </div>
          <div
            id="chat-history-list"
            className={`chat-history-list${historyOpen ? " is-open" : ""}`}
          >
            {filtered.length === 0 && (
              <p className="chat-history-empty">
                Ainda não há conversas. Começa uma nova.
              </p>
            )}
            {filtered.map((conversation) => {
              const isActive = conversation.id === activeId;
              return (
                <div
                  key={conversation.id}
                  className={`chat-history-item${isActive ? " is-active" : ""}`}
                >
                  {editingId === conversation.id ? (
                    <form
                      className="chat-rename"
                      onSubmit={(event) => {
                        event.preventDefault();
                        onRenameConversation(conversation.id, editTitle);
                        setEditingId("");
                      }}
                    >
                      <input
                        className="input"
                        value={editTitle}
                        onChange={(event) => setEditTitle(event.target.value)}
                        maxLength={80}
                        autoFocus
                        aria-label="Novo título da conversa"
                      />
                      <button className="icon-btn icon-btn-sm" type="submit" aria-label="Guardar título">
                        <Check size={14} />
                      </button>
                    </form>
                  ) : (
                    <button
                      className="chat-history-open"
                      onClick={() => onOpenConversation(conversation.id)}
                      aria-current={isActive ? "true" : undefined}
                    >
                      <span className="chat-history-title">
                        {conversationTitle(conversation)}
                      </span>
                      <span className="chat-history-preview">
                        {conversationPreview(conversation)}
                      </span>
                      <span className="chat-history-meta">
                        {conversation.subject || "Geral"} ·{" "}
                        {conversationCount(conversation)} perguntas
                      </span>
                    </button>
                  )}
                  <div className="chat-history-tools">
                    <button
                      className="chat-tool"
                      onClick={() => {
                        setEditingId(conversation.id);
                        setEditTitle(conversationTitle(conversation));
                      }}
                      aria-label={`Mudar o nome da conversa ${conversationTitle(conversation)}`}
                      title="Mudar o nome"
                    >
                      <NotebookPen size={13} />
                    </button>
                    <button
                      className="chat-tool"
                      onClick={() => onDeleteConversation(conversation.id)}
                      aria-label={`Eliminar a conversa ${conversationTitle(conversation)}`}
                      title="Eliminar conversa"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
        <section className="chat-shell">
          <div className="chat-head">
            <div className="ai-avatar">
              <Sparkles />
            </div>
            <div>
              <strong>{active ? conversationTitle(active) : "Assistente de estudo"}</strong>
              <small>
                <i className={assistantReady ? "online" : ""} />{" "}
                {assistantReady
                  ? "IA configurada"
                  : "Assistente indisponível de momento"}
              </small>
            </div>
            <select
              className="select"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-label="Escolher disciplina"
            >
              <option>Geral</option>
              {subjects.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        <div
          className="chat-messages"
          ref={scrollRef}
          role="log"
          aria-label="Conversa com o assistente"
          aria-live="polite"
        >
          {lines.length === 0 && (
            <div className="empty">
              {assistantReady
                ? "Escreve uma pergunta para começares. Podes pedir uma explicação passo a passo, um exemplo ou um plano de estudo."
                : "Ainda não há uma ligação de IA ativa para esta conta. As mensagens não serão enviadas nem respondidas com texto fictício."}
            </div>
          )}
          {lines.map((line, i) => (
            <div
              key={i}
              className={`bubble ${line.role === "user" ? "user" : ""}`}
            >
              {line.content}
              <div className="bubble-meta">
                {line.demo
                  ? "Exemplo de conversa"
                  : line.role === "assistant"
                    ? "Assistente IA"
                    : "Tu"}{" "}
                · agora
              </div>
            </div>
          ))}
            {busy && (
              <div className="ai-thinking" role="status">
                <span className="dot" />
                <span>A pensar nos próximos passos…</span>
              </div>
            )}
        </div>
        <div className="chat-compose">
          {assistantReady && remaining === 0 && (
            <div className="notice">
              Atingiste o limite de perguntas de hoje do plano Free. O Premium
              não tem este limite. Volta amanhã ou consulta o teu plano.
            </div>
          )}
          <div className="suggestions">
            {lines.length === 0 && (
              <>
                {[
                  ["Exemplo resolvido", "Resolve uma equação do 2.º grau passo a passo e confirma a solução."],
                  ["Revisão guiada", "Faz-me 3 perguntas sobre a Revolução Francesa, uma de cada vez, e explica os meus erros."],
                  ["Plano semanal", "Ajuda-me a organizar 5 sessões para estudar Matemática A esta semana. Pergunta primeiro a data do teste."],
                ].map((s) => (
                  <button
                    key={s[0]}
                    disabled={!assistantReady || busy}
                    onClick={() => {
                      void send(s[1]);
                    }}
                  >
                    {s[0]}
                  </button>
                ))}
              </>
            )}
          </div>
          {error && <p className="chat-error" role="alert">{error} Podes tentar novamente.</p>}
          <form className="composer" onSubmit={submit}>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={!canAsk}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !(e.nativeEvent as any)?.isComposing) {
                  e.preventDefault();
                  void submit(e);
                }
              }}
              placeholder={
                !assistantReady
                  ? "Assistente indisponível: falta configurar a IA no servidor"
                  : remaining === 0
                    ? "Limite diário atingido. O Premium não tem limite."
                    : "Escreve a tua pergunta… (Enter para enviar)"
              }
              maxLength={5000}
              aria-label="Escreve a tua pergunta"
            />
            <button
              className="send-btn"
              type="submit"
              disabled={busy || !canAsk}
              aria-label="Enviar pergunta"
            >
              {busy ? <LoaderCircle className="spin" /> : <Send />}
            </button>
          </form>
          <div className="hint">
            A IA pode cometer erros. Confirma sempre os factos importantes com
            os teus materiais e professores.
          </div>
        </div>
        </section>
      </div>
    </>
  );
}

function SubjectsView({
  subjects,
  conversations,
  tasks,
  go,
  onOpenConversation,
  onNewChat,
}: {
  subjects: string[];
  conversations: Conversation[];
  tasks: Task[];
  go: (v: View) => void;
  onOpenConversation: (id: string) => void;
  onNewChat: (subject?: string) => void;
}) {
  const orderedSubjects = sortByNextProof(
    subjects.map((s) => ({ s, proof: nextTaskFor(tasks, s) })),
  );
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Estudar</div>
          <h1 className="view-title">Disciplinas</h1>
          <p className="view-desc">
            Cada disciplina tem as suas conversas e as suas provas.
          </p>
        </div>
        <button className="secondary" onClick={() => go("settings")}>
          <Settings2 size={14} /> Editar disciplinas
        </button>
      </div>
      {orderedSubjects.length > 0 && (
        <div className="head-meta" aria-label="Resumo das disciplinas">
          <strong>{subjects.length}</strong>{" "}
          {subjects.length === 1 ? "disciplina" : "disciplinas"}
          <span className="dot">·</span>
          <strong>
            {subjects.filter((s) => nextTaskFor(tasks, s)).length}
          </strong>{" "}
          com prova marcada
          <span className="dot">·</span>
          <strong>
            {conversations.filter((conversation) =>
              subjects.includes(conversation.subject || "Geral"),
            ).length}
          </strong>{" "}
          {conversations.filter((conversation) =>
            subjects.includes(conversation.subject || "Geral"),
          ).length === 1
            ? "conversa"
            : "conversas"}
        </div>
      )}
      <div className="subject-cards">
        {orderedSubjects.map(({ s, proof }, i) => {
          const nextProof = proof;
            const proofs = tasks.filter((t) => t.subject === s && !t.done).length;
            const nextProofTone = nextProof ? taskDueTone(nextProof) : "";
            const subjectConversations = sortConversations(
              conversations.filter((conversation) => (conversation.subject || "Geral") === s),
            );
            const lastConversation = subjectConversations[0];
            const total = subjectConversations.reduce(
              (count, conversation) => count + conversationCount(conversation),
              0,
            );
            const color = subjectColors[i % subjectColors.length];
            return (
              <article className="subject-large" key={s}>
                <header className="subject-top">
                  <div
                    className="subject-icon"
                    style={{ color, background: `${color}18` }}
                  >
                    <BookOpen />
                  </div>
                  <div className="subject-title">
                    <strong>{s}</strong>
                    <small>
                      {subjectConversations.length === 0
                        ? "Ainda sem conversas"
                        : `${subjectConversations.length} ${subjectConversations.length === 1 ? "conversa" : "conversas"} · ${total} ${total === 1 ? "pergunta" : "perguntas"}`}
                    </small>
                  </div>
                </header>

                {nextProof ? (
              <div className={`next-proof${nextProofTone ? ` is-${nextProofTone}` : ""}`}>
                    <strong>
                      {nextProofTone === "overdue"
                        ? "Prova atrasada"
                        : nextProofTone === "today"
                          ? "Prova hoje"
                          : nextProofTone === "soon"
                            ? "Prova amanhã"
                            : "Próxima prova"}
                    </strong>
                    <span>{nextProof.title}</span>
                    <small>
                      {dueLabel(nextProof)}
                      {proofs > 1 ? ` · +${proofs - 1} por fazer` : ""}
                    </small>
                  </div>
                ) : (
                  <p className="subject-no-proof">
                    Sem provas marcadas. Adiciona no calendário.
                  </p>
                )}

                {lastConversation && (
                  <button
                    className="subject-last"
                    onClick={() => onOpenConversation(lastConversation.id)}
                  >
                    <MessageCircle size={13} />
                    <span>
                      <b>{conversationTitle(lastConversation)}</b>
                      <small>{conversationPreview(lastConversation)}</small>
                    </span>
                    <ChevronRight size={14} />
                  </button>
                )}

                <div className="subject-actions">
                  <button className="subject-open" onClick={() => onNewChat(s)}>
                    <Plus size={13} /> Nova conversa
                  </button>
                  <button className="subject-add-proof" onClick={() => go("calendar")}>
                    <CalendarDays size={13} /> Marcar prova
                  </button>
                </div>
              </article>
            );
        })}
      </div>
      {subjects.length === 0 && (
        <div className="panel empty">
          Ainda não tens disciplinas. Adiciona-as no Perfil para começares.
          <br />
          <button className="secondary" style={{ marginTop: 10 }} onClick={() => go("settings")}>
            Ir para o Perfil
          </button>
        </div>
      )}
    </>
  );
}

function CalendarView({
  state,
  onAdd,
}: {
  state: SavedState;
  onAdd: (title: string, date: string, subject?: string) => void;
}) {
  const [offset, setOffset] = useState(0);
  const [form, setForm] = useState(false);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [taskSubject, setTaskSubject] = useState("");
  const days = useMemo(() => {
    const now = new Date();
    const month = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const first = month.getDay();
    const count = new Date(
      month.getFullYear(),
      month.getMonth() + 1,
      0,
    ).getDate();
    const entries = Array.from({ length: first }, (_, i) => ({
      n: 0,
      key: `p${i}`,
    })).concat(
      Array.from({ length: count }, (_, i) => ({ n: i + 1, key: `d${i}` })),
    );
    while (entries.length % 7)
      entries.push({ n: 0, key: `f${entries.length}` });
    return { month, entries };
  }, [offset]);
  const todayKey = dayKey(new Date());
  const monthPrefix = `${days.month.getFullYear()}-${String(
    days.month.getMonth() + 1,
  ).padStart(2, "0")}`;
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Organizar</div>
          <h1 className="view-title">Calendário</h1>
          <p className="view-desc">
            Um olhar tranquilo à tua semana e ao que aí vem.
          </p>
        </div>
        <button className="primary" onClick={() => setForm(!form)}>
          {form ? "Fechar" : "+"} Novo evento
        </button>
      </div>
      {form && (
        <form
          className="panel event-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || !due) return;
            onAdd(title.trim(), due, taskSubject);
            setTitle("");
            setDue("");
            setTaskSubject("");
            setForm(false);
          }}
        >
          <label className="field">
            <span>Nome do teste, trabalho ou evento</span>
            <input
              className="input"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Teste de Matemática"
            />
          </label>
          <label className="field">
            <span>Disciplina (opcional)</span>
            <select
              className="input"
              value={taskSubject}
              onChange={(e) => setTaskSubject(e.target.value)}
            >
              <option value="">Nenhuma</option>
              {state.subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Data</span>
            <input
              className="input"
              required
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
          </label>
          <button className="primary">Guardar evento</button>
        </form>
      )}
      <section className="panel calendar-panel">
        <div className="calendar-controls">
          <button className="icon-btn" onClick={() => setOffset((o) => o - 1)}>
            <ChevronLeft />
          </button>
          <strong>
            {days.month.toLocaleDateString("pt-PT", {
              month: "long",
              year: "numeric",
            })}
          </strong>
          <button className="icon-btn" onClick={() => setOffset((o) => o + 1)}>
            <ChevronRight />
          </button>
          <button className="secondary" onClick={() => setOffset(0)}>
            Hoje
          </button>
        </div>
        <div className="calendar-grid weekdays">
          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="calendar-grid">
          {days.entries.map((day) => (
            <div
              className={`calendar-day ${!day.n ? "muted" : ""} ${day.n > 0 && `${monthPrefix}-${String(day.n).padStart(2, "0")}` === todayKey ? "today" : ""}`}
              key={day.key}
            >
              {day.n || ""}
              {day.n > 0 &&
                state.tasks.some(
                  (t) =>
                    !t.done &&
                    taskDateKey(t) ===
                      `${monthPrefix}-${String(day.n).padStart(2, "0")}`,
                ) && <i className="event-dot" />}
            </div>
          ))}
        </div>
      </section>
      <div className="section-head">
        <h2>Próximos prazos</h2>
        <span className="subtle">
          {state.tasks.filter((task) => !task.done).length} tarefas
        </span>
      </div>
      <section className="panel">
        {state.tasks.filter((task) => !task.done).length ? (
          orderedTasks(state.tasks.filter((task) => !task.done)).map((task) => (
            <div key={task.id} className="task-full calendar-task">
              <div className="agenda-line" />
              <div className="task-content">
                <strong>{task.title}</strong>
                <small>{task.subject}</small>
              </div>
              <span className={dueClass(task, "task-date")}>
                <Clock3 />
                {dueLabel(task)}
              </span>
            </div>
          ))
        ) : (
          <div className="empty">
            Ainda não há prazos. Cria um evento para começares.
          </div>
        )}
      </section>
    </>
  );
}

function TasksView({
  tasks,
  draft,
  setDraft,
  add,
  toggle,
  remove,
}: {
  tasks: Task[];
  draft: string;
  setDraft: (v: string) => void;
  add: (date?: string) => void;
  toggle: (id: string) => void;
  remove: (id: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [dueDate, setDueDate] = useState("");
  const visible = orderedTasks(
    tasks.filter(
      (task) =>
        filter === "all" || (filter === "open" ? !task.done : task.done),
    ),
  );
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Organizar</div>
          <h1 className="view-title">Tarefas</h1>
          <p className="view-desc">
            Divide o teu trabalho em passos pequenos. O prazo é opcional.
          </p>
        </div>
      </div>
      <div className="head-meta" aria-label="Resumo das tarefas">
        <strong>{tasks.filter((t) => !t.done).length}</strong>{" "}
        {tasks.filter((t) => !t.done).length === 1 ? "tarefa aberta" : "tarefas abertas"}
        <span className="dot">·</span>
        <strong>
          {
            tasks.filter(
              (t) => !t.done && taskDateKey(t) && daysBetweenKeys(dayKey(new Date()), taskDateKey(t) as string) < 0,
            ).length
          }
        </strong>{" "}
        atrasadas
        <span className="dot">·</span>
        <strong>
          {
            tasks.filter(
              (t) => !t.done && taskDateKey(t) === dayKey(new Date()),
            ).length
          }
        </strong>{" "}
        hoje
      </div>
      <section className="panel">
        <form
          className="task-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            add(dueDate || undefined);
            setDueDate("");
          }}
        >
          <input
            className="input task-title-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="O que precisas de fazer?"
            aria-label="Nova tarefa"
          />
          <label className="task-due-field">
            <span>Prazo (opcional)</span>
            <input
              className="input"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-label="Prazo da tarefa, opcional"
            />
          </label>
          <button className="primary">
            <Plus size={15} /> Adicionar
          </button>
        </form>
        <div className="task-filter">
          <button
            className={filter === "all" ? "selected" : ""}
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            Todas <span>{tasks.length}</span>
          </button>
          <button
            className={filter === "open" ? "selected" : ""}
            aria-pressed={filter === "open"}
            onClick={() => setFilter("open")}
          >
            Pendentes <span>{tasks.filter((t) => !t.done).length}</span>
          </button>
          <button
            className={filter === "done" ? "selected" : ""}
            aria-pressed={filter === "done"}
            onClick={() => setFilter("done")}
          >
            Concluídas <span>{tasks.filter((t) => t.done).length}</span>
          </button>
        </div>
        {visible.length ? (
          visible.map((task) => (
            <div className="task-full" key={task.id}>
              <button
                className="check-hit"
                onClick={() => toggle(task.id)}
                aria-label={
                  task.done ? "Marcar como pendente" : "Concluir tarefa"
                }
                aria-pressed={task.done}
              >
                <span className={"check " + (task.done ? "done" : "")}>
                  {task.done && <Check />}
                </span>
              </button>
              <div className="task-content">
                <strong
                  style={{
                    textDecoration: task.done ? "line-through" : "none",
                    opacity: task.done ? 0.55 : 1,
                  }}
                >
                  {task.title}
                </strong>
                <small>{task.subject}</small>
              </div>
              <span className={dueClass(task, "task-date")}>
                <Clock3 />
                {dueLabel(task)}
              </span>
              {task.done && (
                <button
                  className="task-delete"
                  onClick={() => remove(task.id)}
                  aria-label={`Eliminar tarefa: ${task.title}`}
                  title="Eliminar tarefa"
                >
                  <X size={14} />
                </button>
              )}
              {!task.done && (
                <>
                  <button
                    className="task-quick-done"
                    onClick={() => toggle(task.id)}
                    aria-label={`Concluir tarefa: ${task.title}`}
                    title="Concluir"
                  >
                    <Check size={14} />
                  </button>
                  <button
                    className="task-delete"
                    onClick={() => remove(task.id)}
                    aria-label={`Eliminar tarefa: ${task.title}`}
                    title="Eliminar tarefa"
                  >
                    <X size={14} />
                  </button>
                </>
              )}
            </div>
          ))
        ) : (
          <div className="empty">
            {filter === "done"
              ? "Ainda não concluíste tarefas nesta lista."
              : "Ainda não tens tarefas pendentes. Adiciona o primeiro passo acima."}
          </div>
        )}
      </section>
    </>
  );
}

function SummariesView({
  busy,
  text,
  setText,
  output,
  generate,
  history,
  onSelectSummary,
  subject,
  setSubject,
  year,
  setYear,
  subjects,
  assistantReady,
  summaryRemaining,
}: {
  busy: boolean;
  text: string;
  setText: (v: string) => void;
  output: string;
  generate: () => void;
  history: string[];
  onSelectSummary: (summary: string) => void;
  subject: string;
  setSubject: (v: string) => void;
  year: string;
  setYear: (v: string) => void;
  subjects: string[];
  assistantReady: boolean;
  summaryRemaining: number | null;
}) {
  const canGenerate =
    assistantReady &&
    !busy &&
    text.trim().length >= 40 &&
    (summaryRemaining === null || summaryRemaining > 0);
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Estudar</div>
          <h1 className="view-title">Resumos</h1>
          <p className="view-desc">
            Cola apontamentos para pedir à IA um resumo organizado. Revê sempre
            o resultado com os teus materiais.
          </p>
        </div>
        {assistantReady && (
          <span className={`quota${summaryRemaining === 0 ? " is-empty" : ""}`}>
            <Zap size={12} />{" "}
            {summaryRemaining === null
              ? "Sem limite"
              : `${summaryRemaining} resumos este mês`}
          </span>
        )}
      </div>
      <div className="summary-layout">
        <section className="panel">
          <div className="panel-title">
            <h3>Texto para resumir</h3>
            <small>{text.length.toLocaleString("pt-PT")} / 18 000</small>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="summary-subject">Disciplina</label>
              <select
                id="summary-subject"
                className="select-input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                <option>Geral</option>
                {subjects.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="summary-year">Ano escolar</label>
              <select
                id="summary-year"
                className="select-input"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                {[
                  "7.º ano",
                  "8.º ano",
                  "9.º ano",
                  "10.º ano",
                  "11.º ano",
                  "12.º ano",
                  "Ensino superior",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <textarea
            className="input summary-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Cola aqui os teus apontamentos (mínimo 40 caracteres)…"
          />
          <div className="notice">
            {summaryRemaining === 0
              ? "Atingiste o limite mensal de resumos do plano Free. O Premium não tem este limite."
              : assistantReady
                ? "Esta ferramenta envia o texto ao fornecedor de IA configurado quando pedes um resumo. Evita incluir dados pessoais."
                : "A geração por IA está indisponível. Este texto não será enviado nem transformado num resumo fictício. PDFs e imagens também não são suportados nesta versão."}
          </div>
          <button
            className="primary"
            disabled={!canGenerate}
            onClick={generate}
          >
            {busy ? (
              <LoaderCircle className="spin" />
            ) : (
              <WandSparkles size={14} />
            )}{" "}
            {busy
              ? "A preparar o resumo…"
              : summaryRemaining === 0
                ? "Limite mensal atingido"
                : assistantReady
                  ? "Criar resumo"
                  : "IA indisponível"}
          </button>
          {output && (
            <div className="summary-output">
              <h4>Resumo gerado</h4>
              {output}
            </div>
          )}
        </section>
        <section className="panel summary-help">
          <h3>Como estudar com um resumo</h3>
          <div className="study-step">
            <span>1</span>
            <div>
              <b>Lê para perceber</b>
              <small>Confirma que reconheces as ideias principais.</small>
            </div>
          </div>
          <div className="study-step">
            <span>2</span>
            <div>
              <b>Fecha o texto e explica</b>
              <small>Usa as tuas palavras para explicar cada conceito.</small>
            </div>
          </div>
          <div className="study-step">
            <span>3</span>
            <div>
              <b>Testa-te</b>
              <small>
                Responde às perguntas sem consultar os apontamentos.
              </small>
            </div>
          </div>
          {history.length > 0 && (
            <div className="history">
              <h4>Resumos recentes</h4>
              {history.slice(0, 3).map((s, i) => (
                <div key={i}>
                  <FileText size={13} />
                  <span>Resumo {history.length - i}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function CareerView({
  form,
  setForm,
  cv,
  setCv,
  create,
  download,
  print,
}: {
  form: CvProfile;
  setForm: (v: CvProfile) => void;
  cv: string;
  setCv: (v: string) => void;
  create: () => void;
  download: () => void;
  print: () => void;
}) {
  const update = (k: keyof typeof form, v: string) =>
    setForm({ ...form, [k]: v });
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Preparar</div>
          <h1 className="view-title">Currículo</h1>
          <p className="view-desc">
            Cria um primeiro rascunho com as tuas próprias informações. Este
            construtor não usa IA.
          </p>
        </div>
      </div>
      <div className="career-grid">
        <section className="panel">
          <div className="panel-title">
            <h3>Construtor de CV</h3>
            <span className="draft-status">RASCUNHO</span>
          </div>
          <div className="field">
            <label>Nome</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="O teu nome"
            />
          </div>
          <div className="field">
            <label>Email de contacto</label>
            <input
              className="input"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="tu@exemplo.pt"
            />
          </div>
          <div className="field">
            <label>Objetivo ou área de interesse</label>
            <textarea
              className="input"
              value={form.objective}
              onChange={(e) => update("objective", e.target.value)}
              placeholder="Que tipo de oportunidade procuras?"
            />
          </div>
          <div className="field">
            <label>Formação</label>
            <textarea
              className="input"
              value={form.education}
              onChange={(e) => update("education", e.target.value)}
              placeholder="Escola, ano, cursos ou formação que concluíste…"
            />
          </div>
          <div className="field">
            <label>Competências que consegues demonstrar</label>
            <textarea
              className="input"
              value={form.skills}
              onChange={(e) => update("skills", e.target.value)}
              placeholder="Ex.: trabalho em equipa, Excel…"
            />
          </div>
          <div className="notice">
            Confirma cada detalhe. Este construtor organiza apenas o que
            escreveres — não cria experiências, competências ou qualificações
            fictícias.
          </div>
          <button className="primary" onClick={create}>
            <WandSparkles size={14} /> Criar rascunho
          </button>
        </section>
        <section className="panel cv-preview">
          <div className="panel-title">
            <h3>Pré-visualização</h3>
            <div className="cv-actions">
              <button className="secondary" onClick={download}>
                <FileText size={13} /> .txt
              </button>
              <button className="secondary" onClick={print}>
                <FileText size={13} /> Guardar como PDF
              </button>
            </div>
          </div>
          {cv ? (
            <textarea
              aria-label="Editar CV"
              className="input cv-edit"
              value={cv}
              onChange={(e) => setCv(e.target.value)}
            />
          ) : (
            <div className="cv-empty">
              <div>
                <BriefcaseBusiness />
              </div>
              <b>O teu CV vai aparecer aqui</b>
              <small>Preenche os campos e cria o primeiro rascunho.</small>
            </div>
          )}
          <div className="coming-soon">
            <Sparkles size={14} /> Modelos, cartas de motivação e entrevistas
            estão planeados para a Fase 2.
          </div>
        </section>
      </div>
    </>
  );
}

function PremiumView({ plan }: { plan: "free" | "premium" }) {
  const isPremium = plan === "premium";
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Conta · plano</div>
          <h1 className="view-title">Premium</h1>
          <p className="view-desc">
            O Free tem limites de utilização da IA. O Premium remove esses
            limites.
          </p>
        </div>
        <span className="plan-chip">
          Plano {isPremium ? "Premium" : "Free"}
        </span>
      </div>
      <div className="premium-hero">
        <div className="premium-kicker">
          <Sparkles size={13} /> StudyAI Premium
        </div>
        <h2>
          {isPremium
            ? "Sem limite de perguntas e resumos."
            : "Sem limite quando precisares."}
        </h2>
        <p>
          {isPremium
            ? "A tua conta já tem perguntas à IA e resumos ilimitados. Os restantes limites de utilização não se aplicam."
            : "O Premium destina-se a quem usa a IA todos os dias. Nesta versão, a ativação é feita pela equipa StudyAI."}
        </p>
        <span className="safe-pill">
          <ShieldCheck size={12} />{" "}
          {isPremium ? "Premium ativo" : "Ativação gerida pela equipa"}
        </span>
      </div>
      <div className="premium-plan-grid">
        <section className={`panel${!isPremium ? " is-current" : ""}`}>
          <div className="premium-plan-head">
            <h3>Free</h3>
            {!isPremium && <span className="plan-badge">Plano atual</span>}
          </div>
          <ul>
            <li>{Number(freeLimits.questionsPerDay)} perguntas à IA por dia</li>
            <li>{Number(freeLimits.summariesPerMonth)} resumos por mês</li>
            <li>Tarefas, calendário, Pomodoro e currículo sem limite</li>
          </ul>
        </section>
        <section className={`panel${isPremium ? " is-current" : ""}`}>
          <div className="premium-plan-head">
            <h3>Premium</h3>
            {isPremium && <span className="plan-badge">Plano atual</span>}
          </div>
          <ul>
            <li>Perguntas à IA sem limite</li>
            <li>Resumos sem limite</li>
            <li>Tudo o que está incluído no Free</li>
          </ul>
        </section>
      </div>
      <p className="legal-note">
        A subscrição automática ainda não está ativa e não são feitas cobranças
        neste site. A ativação Premium é feita pela equipa StudyAI. Se a tua
        conta já foi ativada, recarrega a página para atualizar o plano.
      </p>
    </>
  );
}

function SettingsView({
  state,
  user,
  plan,
  syncStatus,
  save,
  exportData,
  deleteAccount,
  onBilling,
}: {
  state: SavedState;
  user: User;
  plan: "free" | "premium";
  syncStatus: "local" | "saving" | "saved" | "error";
  save: (name: string, year: string, subjects: string[]) => void;
  exportData: () => void;
  deleteAccount: () => void;
  onBilling: () => void;
}) {
  const [name, setName] = useState(state.name);
  const [year, setYear] = useState(state.year);
  const [subjects, setSubjects] = useState(state.subjects.join(", "));
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Conta · privacidade</div>
          <h1 className="view-title">Perfil</h1>
          <p className="view-desc">
            Revê as tuas preferências, exporta os dados da StudyAI ou elimina a
            conta.
          </p>
        </div>
      </div>
      <div className="settings-grid">
        <section className="panel">
          <div className="panel-title">
            <h3>Perfil de estudante</h3>
            <span className="plan-chip">
              Plano {plan === "premium" ? "Premium" : "Free"}
            </span>
          </div>
          <div className="field">
            <label>Nome</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input className="input" value={user.email} disabled />
          </div>
          <div className="field">
            <label>Ano escolar</label>
            <select
              className="select-input"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              {[
                "7.º ano",
                "8.º ano",
                "9.º ano",
                "10.º ano",
                "11.º ano",
                "12.º ano",
                "Ensino superior",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Disciplinas (separadas por vírgulas)</label>
            <input
              className="input"
              value={subjects}
              onChange={(e) => setSubjects(e.target.value)}
            />
          </div>
          <button
            className="primary"
            onClick={() =>
              save(
                name,
                year,
                subjects
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              )
            }
          >
            Guardar perfil
          </button>
        </section>
        <section className="panel">
          <h3>Os teus dados</h3>
          <p className="settings-copy">
            Os dados online só ficam guardados quando a aplicação confirma a
            sincronização.
          </p>
          <p className="field-hint" role="status">
            {syncStatus === "saved"
              ? "Sincronização confirmada."
              : syncStatus === "saving"
                ? "A sincronizar…"
                : syncStatus === "error"
                  ? "Erro de sincronização; as alterações locais não estão confirmadas."
                  : "Ainda não há sincronização online."}
          </p>
          <button className="secondary settings-action" onClick={exportData}>
            <FileText size={15} /> Exportar estes dados
          </button>
          <button className="secondary settings-action" onClick={onBilling}>
            <Zap size={15} /> Consultar plano
          </button>
          <div className="privacy-card">
            <ShieldCheck />
            <div>
              <b>Privacidade</b>
              <small>
                As mensagens são enviadas ao serviço de IA apenas quando pedes
                uma resposta e o assistente está ativo. Não introduzas dados
                pessoais sensíveis.
              </small>
            </div>
          </div>
          <div className="danger-zone">
            <b>Eliminar conta online</b>
            <p>Pede a eliminação da conta e dos dados associados.</p>
            <button className="danger-btn" onClick={deleteAccount}>
              Eliminar a minha conta
            </button>
          </div>
        </section>
      </div>
      <div className="minor-note">
        Se és menor de idade, envolve o teu encarregado de educação na criação
        da conta e na utilização da IA. A StudyAI não recolhe pagamentos nesta
        versão.
      </div>
    </>
  );
}

function PomodoroView({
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
