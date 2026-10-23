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
import { cvHasContent, formatCvText } from "@/lib/cv.mjs";
import { secondsUntil } from "@/lib/timer.mjs";
import { accountStateFromCloud } from "@/lib/account-state.mjs";
import { selectConversationContext } from "@/lib/study-prompt.mjs";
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
type User = { email: string; name: string; real: boolean };
type RuntimeStatus = {
  aiCredentialsPresent: boolean;
  accountConfigured: boolean;
  cloudDataConfigured: boolean;
  assistantConfigured: boolean;
  connectionVerified: boolean;
  billingTestConfigured: boolean;
  quotaEnforced: boolean;
  demoMode: boolean;
};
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
const emptyState: SavedState = {
  tasks: [],
  chats: {},
  summaries: [],
  pomodoroSessions: 0,
  streak: 0,
  studyLog: {},
  name: "Estudante",
  year: "11.º ano",
  subjects: [],
  cv: "",
};
const emptyCvProfile: CvProfile = {
  name: "", email: "", phone: "", location: "", link: "", objective: "",
  education: "", experience: "", projects: "", skills: "", languages: "",
};
const demoSubjects = [
  "Matemática A",
  "Português",
  "Biologia e Geologia",
  "Física e Química A",
];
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

function dateKeyAtOffset(offset: number) {
  return dayKey(new Date(Date.now() + offset * 86400000));
}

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
  if (difference === 0) {
    return `Hoje, ${parts.day} ${MONTHS_SHORT[parts.month - 1]}`;
  }
  if (difference === 1) {
    return `Amanhã, ${parts.day} ${MONTHS_SHORT[parts.month - 1]}`;
  }
  if (difference === -1) {
    return `Ontem, ${parts.day} ${MONTHS_SHORT[parts.month - 1]}`;
  }
  const weekday = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day, 12),
  ).getUTCDay();
  return `${WEEKDAYS_SHORT[weekday]}, ${parts.day} ${MONTHS_SHORT[parts.month - 1]}`;
}

function parseLegacyDue(value: string): string | null {
  if (!value || /sem prazo/i.test(value)) return null;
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
  return task.due || (task.date ? formatDueDisplay(task.date) : "Sem prazo");
}

function dueClass(task: Task, base: string) {
  if (task.done) return base;
  const tone = taskDueTone(task);
  return tone ? `${base} is-${tone}` : base;
}

function createDemoState(): SavedState {
  const log: Record<string, number> = {};
  [55, 0, 35, 25, 70, 45, 30].forEach((minutes, index) => {
    if (minutes)
      log[dayKey(new Date(Date.now() - (6 - index) * 86400000))] = minutes;
  });
  return {
    tasks: [
      {
        id: "demo-1",
        title: "Rever funções quadráticas para o teste",
        due: formatDueDisplay(dateKeyAtOffset(2)),
        date: dateKeyAtOffset(2),
        subject: "Matemática A",
        done: false,
      },
      {
        id: "demo-2",
        title: "Acabar o resumo de Biologia",
        due: formatDueDisplay(dateKeyAtOffset(0)),
        date: dateKeyAtOffset(0),
        subject: "Biologia e Geologia",
        done: false,
      },
      {
        id: "demo-3",
        title: "Ler o capítulo 4 de Português",
        due: formatDueDisplay(dateKeyAtOffset(1)),
        date: dateKeyAtOffset(1),
        subject: "Português",
        done: false,
      },
      {
        id: "demo-4",
        title: "Fazer 10 exercícios de Física",
        due: formatDueDisplay(dateKeyAtOffset(4)),
        date: dateKeyAtOffset(4),
        subject: "Física e Química A",
        done: false,
      },
      {
        id: "demo-5",
        title: "Organizar apontamentos da semana",
        due: formatDueDisplay(dateKeyAtOffset(-1)),
        date: dateKeyAtOffset(-1),
        subject: "Geral",
        done: true,
      },
      {
        id: "demo-6",
        title: "Preparar apresentação oral",
        due: formatDueDisplay(dateKeyAtOffset(5)),
        date: dateKeyAtOffset(5),
        subject: "Português",
        done: true,
      },
    ],
    chats: {
      "Matemática A": [
        {
          role: "user",
          content: "Não percebo como encontro o vértice de uma parábola.",
          demo: true,
        },
        {
          role: "assistant",
          content:
            "Vamos por partes. Numa função quadrática y = ax² + bx + c, o vértice fica em x = −b / (2a). Primeiro, identifica a, b e c na tua expressão. Consegues dizer-me quais são?",
          demo: true,
        },
      ],
    },
    summaries: [
      "Biologia — Sistema respiratório\n\nIdeia principal: as trocas gasosas acontecem nos alvéolos, por difusão, do meio mais concentrado em O₂ para o sangue.\n\nConceitos-chave: alvéolos, hematose, diafragma, hemoglobina.\n\nRevisão: 1) Porque é que a parede dos alvéolos é fina? 2) O que acontece ao diafragma na inspiração? 3) Onde há mais CO₂: no sangue ou no ar alveolar?",
    ],
    pomodoroSessions: 9,
    streak: 4,
    studyLog: log,
    name: "Inês",
    year: "11.º ano",
    subjects: demoSubjects,
    cv: "",
  };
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
  const [appState, setAppState] = useState<SavedState>(emptyState);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState("");
  const [dark, setDark] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [aiCount, setAiCount] = useState(0);
  const [plan, setPlan] = useState<"free" | "premium">("free");
  const [chatSubject, setChatSubject] = useState("Geral");
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState("");
  const [summaryBusy, setSummaryBusy] = useState(false);
  const [summaryText, setSummaryText] = useState("");
  const [summaryOutput, setSummaryOutput] = useState("");
  const [summarySubject, setSummarySubject] = useState("Geral");
  const [summaryYear, setSummaryYear] = useState("11.º ano");
  const [taskDraft, setTaskDraft] = useState("");
  const cvForm = { ...emptyCvProfile, ...appState.cvProfile };
  const setCvForm = (profile: CvProfile) => setAppState((prev) => ({ ...prev, cvProfile: profile }));
  const [billingBusy, setBillingBusy] = useState(false);
  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatus>({
    aiCredentialsPresent: false,
    accountConfigured: false,
    cloudDataConfigured: false,
    assistantConfigured: false,
    connectionVerified: false,
    billingTestConfigured: false,
    quotaEnforced: false,
    demoMode: false,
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

  const loadAccount = useCallback(async (current: SupabaseUser) => {
    if (!supabase || activeAccountRef.current === current.id) return;
    activeAccountRef.current = current.id;
    const requestId = ++accountLoadRef.current;
    setLoaded(false);
    localStorage.removeItem("studyai_demo_user");
    setCanSync(false);
    setSyncStatus("saving");
    setAppState(accountStateFromCloud({ empty: emptyState, cloud: null, profile: null, metadata: current.user_metadata }) as SavedState);
    setUser({ email: current.email || "", name: current.user_metadata?.full_name || "Estudante", real: true });
    try {
      const [profileResult, stateResponse, usageResponse] = await Promise.all([
        supabase.from("profiles").select("plan,subscription_status,full_name,school_year,subjects").eq("id", current.id).maybeSingle(),
        fetch("/api/state", { cache: "no-store" }),
        fetch("/api/usage", { cache: "no-store" }),
      ]);
      const cloud = stateResponse.ok ? (await stateResponse.json()).state : null;
      if (requestId !== accountLoadRef.current) return;
      const profile = profileResult.data;
      const next = accountStateFromCloud({ empty: emptyState, cloud, profile, metadata: current.user_metadata }) as SavedState;
      setAppState(next);
      setSummaryYear(next.year);
      setCanSync(stateResponse.ok);
      setSyncStatus(stateResponse.ok ? "saved" : "error");
      setPlan(profile?.plan === "premium" && ["active", "trialing"].includes(profile.subscription_status || "") ? "premium" : "free");
      if (usageResponse.ok) {
        const usage = await usageResponse.json();
        if (requestId !== accountLoadRef.current) return;
        setAiCount(usage.questions || 0);
        if (usage.plan) setPlan(usage.plan);
      }
    } catch {
      if (requestId === accountLoadRef.current) setSyncStatus("error");
    } finally {
      if (requestId === accountLoadRef.current) setLoaded(true);
    }
  }, [supabase]);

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
        setAppState(clean);
        setSummaryYear(clean.year || "11.º ano");
      } catch {}
    }
    const theme = localStorage.getItem("studyai_theme") === "dark";
    setDark(theme);
    document.documentElement.dataset.theme = theme ? "dark" : "light";
    const demo = localStorage.getItem("studyai_demo_user");
    if (demo && !supabase) {
      try {
        setUser({ ...JSON.parse(demo), real: false });
      } catch {}
    }
    if (supabase) {
      let active = true;
      supabase.auth.getUser().then(({ data }) => {
        if (!active) return;
        if (data.user) void loadAccount(data.user);
        else if (!activeAccountRef.current) {
          if (demo) { try { setUser({ ...JSON.parse(demo), real: false }); } catch {} }
          setLoaded(true);
        }
      }).catch(() => { if (active) setLoaded(true); });
      const { data: listener } = supabase.auth.onAuthStateChange(
        (event, session) => {
          if (!active) return;
          if (event === "SIGNED_OUT") {
            accountLoadRef.current += 1;
            activeAccountRef.current = null;
            setUser(null);
            setAppState(emptyState);
            setCanSync(false);
            setSyncStatus("local");
            setLoaded(true);
          } else if (event === "SIGNED_IN" && session?.user) {
            window.setTimeout(() => { if (active) void loadAccount(session.user); }, 0);
          }
        },
      );
      return () => { active = false; listener.subscription.unsubscribe(); };
    }
    setLoaded(true);
  }, [supabase, loadAccount]);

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
    if (user?.real && canSync) {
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
  }, [appState, loaded, user?.real, canSync]);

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
    if (!supabase) return;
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
      notify(
        "Indica um email e uma palavra-passe com pelo menos 8 caracteres.",
      );
      return;
    }
    if (authView === "signup") {
      if (!form.get("guardian") || !form.get("terms")) {
        notify(
          "Confirma a autorização e a leitura dos termos para criar a conta.",
        );
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${location.origin}/auth/callback`,
          data: { full_name: name, school_year: year, subjects },
        },
      });
      if (error) {
        notify(error.message);
        return;
      }
      if (!data.session) {
        notify("Conta criada. Confirma o email para concluir o registo.");
        return;
      }
      void loadAccount(data.session.user);
      setView("overview");
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error || !data.user) {
        notify(error?.message || "Não foi possível iniciar sessão.");
        return;
      }
      void loadAccount(data.user);
      setView("overview");
    }
  }

  function enterDemo() {
    const demoUser = { email: "", name: "Inês" };
    localStorage.setItem("studyai_demo_user", JSON.stringify(demoUser));
    setUser({ ...demoUser, real: false });
    setCanSync(false);
    setSyncStatus("local");
    setAppState(createDemoState());
    setView("overview");
  }

  async function logout() {
    if (user?.real && supabase) await supabase.auth.signOut();
    localStorage.removeItem("studyai_demo_user");
    setUser(null);
    setCanSync(false);
    setSyncStatus("local");
    setView("overview");
  }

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
        user?.real
          ? "Queres mesmo eliminar a tua conta online e os dados guardados? Esta ação é permanente."
          : "Queres apagar os dados desta demonstração local? Esta ação é permanente.",
      )
    )
      return;
    if (user?.real) {
      const response = await fetch("/api/account", { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        notify(data.error || "Não foi possível eliminar a conta.");
        return;
      }
      if (supabase) await supabase.auth.signOut();
    }
    localStorage.removeItem("studyai_state_v1");
    localStorage.removeItem("studyai_demo_user");
    setUser(null);
    setAppState(emptyState);
    notify("Conta eliminada.");
  }

  async function saveProfile(name: string, year: string, subjects: string[]) {
    setAppState((prev) => ({ ...prev, name, year, subjects }));
    setSummaryYear(year);
    if (user?.real && supabase) {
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
    const key = chatSubject;
    const current = (appState.chats[key] || []).filter((line) => !line.demo);
    const next = [...current, { role: "user" as const, content: prompt }];
    setChatError("");
    setAppState((prev) => ({ ...prev, chats: { ...prev.chats, [key]: next } }));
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
      if (!response.ok)
        throw new Error(data.error || "O assistente está indisponível.");
      setAppState((prev) => ({
        ...prev,
        chats: {
          ...prev.chats,
          [key]: [...next, { role: "assistant", content: data.answer }],
        },
      }));
      setAiCount((value) => value + 1);
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erro inesperado.";
      setChatError(message);
      setAppState((prev) => ({ ...prev, chats: { ...prev.chats, [key]: current } }));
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
      if (!response.ok)
        throw new Error(data.error || "Não foi possível gerar o resumo.");
      setSummaryOutput(data.summary);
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
    setAppState((prev) => ({ ...prev, tasks: prev.tasks.filter((task) => task.id !== id) }));
    notify("Tarefa eliminada.");
  }

  async function checkout(interval: "monthly" | "yearly") {
    if (!user?.real) {
      notify("Inicia sessão numa conta configurada para continuar.");
      setAuthView("signup");
      return;
    }
    setBillingBusy(true);
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ interval }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Checkout indisponível.");
      location.href = data.url;
    } catch (error) {
      notify(error instanceof Error ? error.message : "Falha no checkout.");
    } finally {
      setBillingBusy(false);
    }
  }

  async function manageBilling() {
    try {
      const response = await fetch("/api/billing/portal", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gestão indisponível.");
      location.href = data.url;
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Não foi possível gerir a assinatura.",
      );
    }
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
    if (!cvHasContent(cvForm) && !appState.cv) {
      notify("Preenche o CV antes de o guardares em PDF.");
      return;
    }
    window.print();
  }

  async function recoverPassword(email: string) {
    if (!supabase || !email) {
      notify("Escreve primeiro o email da tua conta.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/auth/callback?next=/reset-password`,
    });
    notify(
      error
        ? error.message
        : "Se o email existir, receberás instruções para repor a palavra-passe.",
    );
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
        setAuthView={setAuthView}
        onSubmit={authenticate}
        onDemo={enterDemo}
        onRecover={recoverPassword}
        hasSupabase={Boolean(supabase)}
        assistantReady={runtimeStatus.assistantConfigured}
      />
    );

  const selectedItem = navigation.find((item) => item.id === view);
  const selectedTitle = selectedItem?.label || "Hoje";
  const currentGroup = selectedItem?.group || "Início";
  const openTasks = appState.tasks.filter((task) => !task.done).length;
  const remaining = Math.max(0, (plan === "premium" ? 100 : 10) - aiCount);
  return (
    <div className="app">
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
          {user.real && plan === "free" && (
            <div className="upgrade">
              <Sparkles size={16} className="spark" />
              <strong>Premium em preparação</strong>
              <p>
                A subscrição e as funcionalidades Premium ainda não estão
                disponíveis.
              </p>
              <button onClick={() => navigate("premium")}>
                Ver estado <ArrowRight size={12} />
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
                {user.real
                  ? `${appState.year} · ${plan === "premium" ? "Premium" : "Free"}`
                  : "Demonstração local"}
              </small>
            </div>
            <button aria-label="Terminar sessão" onClick={logout}>
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <main className={`main${view === "chat" ? " main-chat" : ""}`}>
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Abrir menu"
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
              aria-label="Lembretes"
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
        {!user.real && (
          <div className="demo-note" role="status">
            <Info size={14} />
            <span>
              <strong>Demonstração local</strong> · Exemplos neste dispositivo.
            </span>
            <button className="demo-link" onClick={() => navigate("settings")}>
              Gerir perfil
            </button>
          </div>
        )}
        {user.real && !runtimeStatus.assistantConfigured && (
          <div className="notice" role="status">
            Assistente de IA indisponível: faltam credenciais de IA e/ou
            configuração de conta e limites no servidor.
          </div>
        )}
        {user.real && syncStatus === "error" && (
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
            state={appState}
            subject={chatSubject}
            setSubject={setChatSubject}
            busy={chatBusy}
            error={chatError}
            remaining={remaining}
            demoMode={!user.real}
            send={sendMessage}
            scrollRef={chatScroll}
            assistantReady={runtimeStatus.assistantConfigured}
          />
        )}
        {view === "subjects" && (
          <SubjectsView
            subjects={appState.subjects}
            chats={appState.chats}
            go={navigate}
            setSubject={setChatSubject}
          />
        )}
        {view === "calendar" && (
          <CalendarView
            state={appState}
            onAdd={(title, date) =>
              setAppState((prev) => ({
                ...prev,
                tasks: [
                  {
                    id: crypto.randomUUID(),
                    title,
                    due: formatDueDisplay(date),
                    date,
                    subject: "Evento",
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
        {view === "premium" && <PremiumView />}
        {view === "pomodoro" && (
          <PomodoroView
            sessions={appState.pomodoroSessions}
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
                    {user.real
                      ? `${appState.year} · ${plan === "premium" ? "Premium" : "Free"}`
                      : "Demonstração local"}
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
  onDemo,
  onRecover,
  hasSupabase,
  assistantReady,
}: {
  authView: "login" | "signup";
  setAuthView: (view: "login" | "signup") => void;
  onSubmit: (form: FormData) => void;
  onDemo: () => void;
  onRecover: (email: string) => void;
  hasSupabase: boolean;
  assistantReady: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  if (open && !hasSupabase)
    return (
      <div className="auth-page">
        <div className="auth-side">
          <Brand />
          <div>
            <div className="hero-kicker">Demonstração</div>
            <h1>Explora o espaço de estudo.</h1>
            <p>
              Esta versão não tem contas online configuradas. Podes testar o
              organização e o Pomodoro; os dados ficam apenas
              neste dispositivo. {assistantReady ? "Se usares a IA, aplica-se um limite diário." : "A IA pode ser ativada pelo responsável do site."}
            </p>
          </div>
          <div className="small-note" style={{ color: "#c4bfd9" }}>
            StudyAI · demonstração local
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
            <div className="eyebrow">Sem conta online</div>
            <h2>Experimentar a demonstração</h2>
            <p>
              Não introduzas email nem palavra-passe. Esta demonstração não cria
              uma conta.
            </p>
            <div className="notice">
              {assistantReady ? "A IA está configurada com um limite diário por visitante." : "A IA ainda não está configurada neste servidor."} A sincronização entre dispositivos e as subscrições ainda não estão ativas.
            </div>
            <button type="button" className="primary" onClick={onDemo}>
              Entrar na demonstração local <ArrowRight size={14} />
            </button>
            <p className="small-note" style={{ marginTop: 15 }}>
              Podes exportar os dados locais ou apagá-los na área de perfil.
            </p>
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
            <h1>Estudar pode ser mais leve.</h1>
            <p>
              Uma primeira versão para organizar tarefas, acompanhar o estudo e
              preparar um rascunho de CV. As integrações online aparecem quando
              estiverem configuradas.
            </p>
          </div>
          <div className="small-note" style={{ color: "#c4bfd9" }}>
            StudyAI · ferramentas de estudo em desenvolvimento
          </div>
        </div>
        <div className="auth-form">
          <form
            className="auth-box"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit(new FormData(e.currentTarget));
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
              {authView === "login" ? "Bem-vinda de volta" : "Começa aqui"}
            </div>
            <h2>
              {authView === "login" ? "Entra na StudyAI" : "Cria a tua conta"}
            </h2>
            <p>
              {authView === "login"
                ? "Continua de onde ficaste."
                : "O teu espaço de estudo começa aqui."}
            </p>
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
            {!hasSupabase && (
              <div className="notice">
                Modo demonstração: usa um email e uma palavra-passe fictícios.
                Não introduzas credenciais reais.
              </div>
            )}
            <button className="primary" type="submit">
              {authView === "login" ? "Entrar" : "Criar conta"}{" "}
              <ArrowRight size={14} />
            </button>
            <p className="small-note" style={{ marginTop: 15 }}>
              {authView === "signup" ? (
                <>
                  A conta real requer confirmação do email. A reposição de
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
            {hasSupabase ? "Iniciar sessão" : "Entrar"}
          </button>
          <button className="primary" onClick={onDemo}>
            Experimentar <ArrowRight size={14} />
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
            <button className="primary" onClick={onDemo}>
              Experimentar a demonstração <ArrowRight size={15} />
            </button>
            <a href="#como-funciona" className="learn-link">
              <span>▶</span> Ver como funciona
            </a>
          </div>
          <div className="trustline">
            <span>Gratuita. Sem conta. Sem cartão.</span>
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
          <button className="primary" onClick={onDemo}>
            Experimentar a demonstração <ArrowRight size={14} />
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
              <b>Aprender com espírito crítico</b>
              <small>
                A IA é instruída a admitir dúvidas. Confirma os factos com os teus materiais.
              </small>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-pricing" id="precos">
        <div className="eyebrow">Planos</div>
        <h2>
          Experimenta primeiro.
          <br />
          Decide depois.
        </h2>
        <p>A demonstração é gratuita e não precisa de conta.</p>
        <div className="landing-plan-note">
          <div>
            <small>StudyAI Free</small>
            <b>Incluído na demonstração</b>
            <span>
              Assistente, resumos, tarefas, calendário, Pomodoro e currículo.
              Limites diários para um uso pessoal.
            </span>
          </div>
          <div className="landing-plan-action">
            <button className="primary" onClick={onDemo}>
              Experimentar a demonstração <ArrowRight size={14} />
            </button>
            <small>Sem conta. Sem cartão.</small>
          </div>
        </div>
        <div className="landing-footnote">
          O Premium está em validação e ainda não está disponível para
          subscrição. Não são aceites pagamentos nesta versão.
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
          <button className="quick-card" onClick={() => go("chat")}>
            <span className="quick-icon">
              <Sparkles />
            </span>
            <span className="quick-copy">
              <strong>Assistente</strong>
              <small>Explicações passo a passo</small>
            </span>
            <ChevronRight className="quick-arrow" />
          </button>
          <button className="quick-card" onClick={() => go("summaries")}>
            <span className="quick-icon green">
              <FileText />
            </span>
            <span className="quick-copy">
              <strong>Resumos</strong>
              <small>Criar a partir de apontamentos</small>
            </span>
            <ChevronRight className="quick-arrow" />
          </button>
          <button className="quick-card" onClick={() => go("subjects")}>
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
  state,
  subject,
  setSubject,
  busy,
  error,
  remaining,
  demoMode,
  send,
  scrollRef,
  assistantReady,
}: {
  state: SavedState;
  subject: string;
  setSubject: (s: string) => void;
  busy: boolean;
  error: string;
  remaining: number;
  demoMode: boolean;
  send: (text: string) => Promise<boolean>;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  assistantReady: boolean;
}) {
  const [draft, setDraft] = useState("");
  const lines = state.chats[subject] || [];
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    const message = draft;
    if (await send(message)) setDraft((current) => current === message ? "" : current);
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
        {assistantReady && (
          <span className="quota">
            <Zap size={12} /> {demoMode ? "Demonstração · uso limitado" : `${remaining} perguntas hoje`}
          </span>
        )}
      </div>
      <section className="chat-shell">
        <div className="chat-head">
          <div className="ai-avatar">
            <Sparkles />
          </div>
          <div>
            <strong>Assistente de estudo</strong>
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
            {state.subjects.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="chat-messages" ref={scrollRef} role="log" aria-label="Conversa com o assistente" aria-live="polite">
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
                {line.demo ? "Exemplo de conversa" : line.role === "assistant" ? "Assistente IA" : "Tu"}
              </div>
            </div>
          ))}
          {busy && (
            <div className="bubble ai-thinking">
              <span />
              <span />
              <span /> A pensar nos passos…
            </div>
          )}
        </div>
        <div className="chat-compose">
          {lines.length === 0 && <div className="suggestions">
            {[
              ["Exemplo resolvido", "Resolve uma equação do 2.º grau passo a passo e confirma a solução."],
              ["Revisão guiada", "Faz-me 3 perguntas sobre a Revolução Francesa, uma de cada vez, e explica os meus erros."],
              ["Plano semanal", "Ajuda-me a organizar 5 sessões para estudar Matemática A esta semana. Pergunta primeiro a data do teste."],
            ].map((s) => (
              <button
                key={s[0]}
                disabled={!assistantReady || busy}
                onClick={() => { void send(s[1]); }}
              >
                {s[0]}
              </button>
            ))}
          </div>}
          {error && <p className="chat-error" role="alert">{error} Podes tentar novamente.</p>}
          <form className="composer" onSubmit={submit}>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={!assistantReady}
              maxLength={5000}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void submit(e);
                }
              }}
              placeholder={
                assistantReady
                  ? "Escreve a tua pergunta… (Enter para enviar)"
                  : "Assistente indisponível: falta configurar a IA no servidor"
              }
              aria-label="Escreve a tua pergunta"
            />
            <button
              className="send-btn"
              type="submit"
              disabled={busy || !assistantReady}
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
    </>
  );
}

function SubjectsView({
  subjects,
  chats,
  go,
  setSubject,
}: {
  subjects: string[];
  chats: Record<string, ChatLine[]>;
  go: (v: View) => void;
  setSubject: (s: string) => void;
}) {
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Estudar</div>
          <h1 className="view-title">Disciplinas</h1>
          <p className="view-desc">
            Escolhe uma matéria para conversar com a IA e retomar uma conversa
            guardada.
          </p>
        </div>
      </div>
      <div className="subject-cards">
        {subjects.map((s, i) => (
          <button
            className="subject-large"
            key={s}
            onClick={() => {
              setSubject(s);
              go("chat");
            }}
          >
            <div
              className="subject-icon"
              style={{
                color: subjectColors[i % 6],
                background: `${subjectColors[i % 6]}18`,
              }}
            >
              <BookOpen />
            </div>
            <strong>{s}</strong>
            <small>
              {chats[s]?.filter((m) => m.role === "user").length || 0} perguntas
              guardadas
            </small>
            <span className="subject-card-foot">
              Abrir conversa <ArrowRight size={14} />
            </span>
          </button>
        ))}
      </div>
      {subjects.length === 0 && (
        <div className="panel empty">
          Adiciona as tuas disciplinas em Perfil para começares.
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
  onAdd: (title: string, date: string) => void;
}) {
  const [offset, setOffset] = useState(0);
  const [form, setForm] = useState(false);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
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
  const datedTasks = state.tasks.filter((task) => !task.done && (!selectedDate || task.date === selectedDate));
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
        <button className="primary" onClick={() => { if (!form && selectedDate) setDue(selectedDate); setForm(!form); }}>
          {form ? "Fechar" : "+"} Novo evento
        </button>
      </div>
      {form && (
        <form
          className="panel event-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || !due) return;
            onAdd(title.trim(), due);
            setTitle("");
            setDue("");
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
          <button className="icon-btn" onClick={() => { setOffset((o) => o - 1); setSelectedDate(null); }} aria-label="Mês anterior">
            <ChevronLeft />
          </button>
          <strong>
            {days.month.toLocaleDateString("pt-PT", {
              month: "long",
              year: "numeric",
            })}
          </strong>
          <button className="icon-btn" onClick={() => { setOffset((o) => o + 1); setSelectedDate(null); }} aria-label="Mês seguinte">
            <ChevronRight />
          </button>
          <button className="secondary" onClick={() => { setOffset(0); setSelectedDate(null); }}>
            Hoje
          </button>
        </div>
        <div className="calendar-grid weekdays">
          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="calendar-grid">
          {days.entries.map((day) => {
            if (!day.n) return <span className="calendar-day muted" key={day.key} aria-hidden="true" />;
            const date = `${days.month.getFullYear()}-${String(days.month.getMonth() + 1).padStart(2, "0")}-${String(day.n).padStart(2, "0")}`;
            return <button type="button" className={`calendar-day ${date === dayKey(new Date()) ? "today" : ""} ${selectedDate === date ? "selected" : ""}`} key={day.key} onClick={() => setSelectedDate(selectedDate === date ? null : date)} aria-label={`${day.n} de ${days.month.toLocaleDateString("pt-PT", { month: "long" })}: ver tarefas`} aria-pressed={selectedDate === date}>
              {day.n}{state.tasks.some((task) => task.date === date) && <i className="event-dot" />}
            </button>;
          })}
        </div>
      </section>
      <div className="section-head">
        <h2>{selectedDate ? `Prazos de ${selectedDate.split("-").reverse().join("/")}` : "Próximos prazos"}</h2>
        <span className="subtle">
          {datedTasks.length} tarefas{selectedDate && <button className="calendar-clear" onClick={() => setSelectedDate(null)}>Ver todos</button>}
        </span>
      </div>
      <section className="panel">
        {datedTasks.length ? (
          orderedTasks(datedTasks).map((task) => (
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
            {selectedDate ? "Não há prazos neste dia. Podes criar um evento para esta data." : "Ainda não há prazos. Cria um evento para começares."}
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
              <button className="task-remove" onClick={() => remove(task.id)} aria-label={`Eliminar tarefa: ${task.title}`} title="Eliminar tarefa"><X size={16} /></button>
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
}) {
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
            {assistantReady
              ? "Esta ferramenta envia o texto ao fornecedor de IA configurado quando pedes um resumo. Evita incluir dados pessoais."
              : "A geração por IA está indisponível. Este texto não será enviado nem transformado num resumo fictício. PDFs e imagens também não são suportados nesta versão."}
          </div>
          <button
            className="primary"
            disabled={!assistantReady || busy || text.trim().length < 40}
            onClick={generate}
          >
            {busy ? (
              <LoaderCircle className="spin" />
            ) : (
              <WandSparkles size={14} />
            )}{" "}
            {busy
              ? "A preparar o resumo…"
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
              {history.slice(0, 5).map((s, i) => (
                <button className="history-item" key={i} onClick={() => onSelectSummary(s)}>
                  <FileText size={13} />
                  <span>{s.split("\n").find((line) => line.trim())?.slice(0, 64) || `Resumo ${history.length - i}`}</span>
                </button>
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
  const update = (k: keyof CvProfile, v: string) => setForm({ ...form, [k]: v });
  const structured = cvHasContent(form);
  const contact = [form.location, form.phone, form.email, form.link].map((v) => v.trim()).filter(Boolean);
  const sections: { title: string; value: string; bullets?: boolean }[] = [
    { title: "Perfil", value: form.objective },
    { title: "Formação", value: form.education, bullets: true },
    { title: "Experiência", value: form.experience, bullets: true },
    { title: "Projetos e atividades", value: form.projects, bullets: true },
    { title: "Competências", value: form.skills, bullets: true },
    { title: "Idiomas", value: form.languages, bullets: true },
  ];
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Preparar</div>
          <h1 className="view-title">Currículo</h1>
          <p className="view-desc">
            Faz um CV claro, mesmo sem experiência profissional. O documento usa apenas os dados que escreveres.
          </p>
        </div>
      </div>
      <div className="career-grid">
        <section className="panel">
          <div className="panel-title">
            <h3>Os teus dados</h3>
            <span className="draft-status">RASCUNHO</span>
          </div>
          <div className="field">
            <label htmlFor="cv-name">Nome completo</label>
            <input
              id="cv-name"
              className="input"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="O teu nome"
              maxLength={100}
            />
          </div>
          <div className="cv-field-pair">
            <div className="field"><label htmlFor="cv-email">Email</label><input id="cv-email" className="input" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="tu@exemplo.pt" maxLength={120} /></div>
            <div className="field"><label htmlFor="cv-phone">Telemóvel (opcional)</label><input id="cv-phone" className="input" type="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="9xx xxx xxx" maxLength={30} /></div>
          </div>
          <div className="cv-field-pair">
            <div className="field"><label htmlFor="cv-location">Localidade</label><input id="cv-location" className="input" value={form.location} onChange={(e) => update("location", e.target.value)} placeholder="Ex.: Porto" maxLength={80} /></div>
            <div className="field"><label htmlFor="cv-link">Portefólio ou LinkedIn (opcional)</label><input id="cv-link" className="input" value={form.link} onChange={(e) => update("link", e.target.value)} placeholder="Endereço do perfil" maxLength={180} /></div>
          </div>
          <div className="field">
            <label htmlFor="cv-objective">Perfil e objetivo</label>
            <textarea
              id="cv-objective"
              className="input"
              value={form.objective}
              onChange={(e) => update("objective", e.target.value)}
              placeholder="Que oportunidade procuras e o que gostarias de aprender?"
              maxLength={500}
            />
          </div>
          <div className="field">
            <label htmlFor="cv-education">Formação</label>
            <textarea
              id="cv-education"
              className="input"
              value={form.education}
              onChange={(e) => update("education", e.target.value)}
              placeholder="Ano, escola, curso ou formação concluída. Uma entrada por linha."
              maxLength={1200}
            />
          </div>
          <div className="field">
            <label htmlFor="cv-experience">Experiência (opcional)</label>
            <textarea id="cv-experience" className="input" value={form.experience} onChange={(e) => update("experience", e.target.value)} placeholder="Trabalho, estágio ou voluntariado que realizaste. Se não tens, deixa vazio." maxLength={1200} />
          </div>
          <div className="field">
            <label htmlFor="cv-projects">Projetos e atividades</label>
            <textarea id="cv-projects" className="input" value={form.projects} onChange={(e) => update("projects", e.target.value)} placeholder="Clubes, trabalhos ou atividades concretas em que participaste. Uma por linha." maxLength={1200} />
          </div>
          <div className="field">
            <label htmlFor="cv-skills">Competências</label>
            <textarea
              id="cv-skills"
              className="input"
              value={form.skills}
              onChange={(e) => update("skills", e.target.value)}
              placeholder="Ferramentas e competências que consegues demonstrar. Uma por linha."
              maxLength={800}
            />
          </div>
          <div className="field"><label htmlFor="cv-languages">Idiomas (opcional)</label><textarea id="cv-languages" className="input" value={form.languages} onChange={(e) => update("languages", e.target.value)} placeholder="Ex.: Inglês — B2 (apenas se souberes o nível)" maxLength={400} /></div>
          <div className="notice">
            A pré-visualização atualiza enquanto escreves. Inclui apenas informação verdadeira e confirma a sincronização antes de mudares de dispositivo.
          </div>
          <button className="primary" onClick={create}>
            <Check size={14} /> Guardar versão de texto
          </button>
        </section>
        <section className="panel cv-preview">
          <div className="panel-title">
            <h3>Pré-visualização em direto</h3>
            <div className="cv-actions">
              <button className="secondary" onClick={download}>
                <FileText size={13} /> Transferir .txt
              </button>
              <button className="secondary" onClick={print}>
                <FileText size={13} /> Guardar como PDF
              </button>
            </div>
          </div>
          {structured ? (
            <article className="cv-sheet" aria-label="Pré-visualização do currículo">
              <div className="cv-sheet-head"><span>Curriculum Vitae</span><h2>{form.name.trim()}</h2>{contact.length > 0 && <p>{contact.join(" · ")}</p>}</div>
              {sections.filter((section) => section.value.trim()).map((section) => (
                <section className="cv-sheet-section" key={section.title}>
                  <h3>{section.title}</h3>
                  {section.bullets ? <ul>{section.value.split(/[\n;]/).map((v) => v.trim().replace(/^[•*-]\s*/, "")).filter(Boolean).map((v, i) => <li key={`${section.title}-${i}`}>{v}</li>)}</ul> : <p>{section.value.trim()}</p>}
                </section>
              ))}
            </article>
          ) : cv ? (
            <div className="cv-sheet cv-legacy"><h2>Rascunho anterior</h2><pre>{cv}</pre></div>
          ) : (
            <div className="cv-empty">
              <div>
                <BriefcaseBusiness />
              </div>
              <b>O teu CV vai aparecer aqui</b>
              <small>Escreve o teu nome e pelo menos uma secção com conteúdo real.</small>
            </div>
          )}
          {cv && !structured && <details className="cv-old-edit"><summary>Editar o rascunho anterior</summary><textarea aria-label="Editar rascunho anterior" className="input cv-edit" value={cv} onChange={(e) => setCv(e.target.value)} /></details>}
          <div className="coming-soon">
            <Sparkles size={14} /> Modelos, cartas de motivação e entrevistas
            estão planeados para a Fase 2.
          </div>
        </section>
      </div>
    </>
  );
}

function PremiumView() {
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Conta</div>
          <h1 className="view-title">Premium</h1>
          <p className="view-desc">
            Um plano futuro para quem quiser mais espaço de estudo. Ainda não
            está disponível.
          </p>
        </div>
      </div>
      <div className="premium-hero">
        <div className="premium-kicker">
          <Sparkles size={13} /> StudyAI Premium
        </div>
        <h2>Subscrições ainda não disponíveis.</h2>
        <p>
          O plano Premium e os respetivos recursos ainda estão em
          desenvolvimento. Esta página não inicia um checkout e não pode cobrar
          pagamentos.
        </p>
        <span className="safe-pill">
          <ShieldCheck size={12} /> Sem pagamentos ativos
        </span>
      </div>
      <section className="panel">
        <h3>O que está confirmado nesta versão</h3>
        <ul>
          <li>O Premium não pode ser subscrito neste site.</li>
          <li>Não há preços de venda confirmados.</li>
          <li>
            PDFs, imagens, voz, flashcards, quizzes, entrevistas e relatórios
            avançados ainda não estão implementados.
          </li>
          <li>
            Os limites previstos só podem ser aplicados depois de ativar contas
            e quotas no backend.
          </li>
        </ul>
        <p className="legal-note">
          O Premium está em validação e não é uma oferta comercial ativa. Não
          são aceites pagamentos nesta versão.
        </p>
      </section>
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
              {user.real
                ? `Plano ${plan === "premium" ? "Premium" : "Free"}`
                : "Demonstração local"}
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
          {user.real && (
            <div className="field">
              <label>Email</label>
              <input className="input" value={user.email} disabled />
            </div>
          )}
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
            {user.real
              ? "Os dados online só ficam guardados quando a aplicação confirma a sincronização."
              : "Os dados desta demonstração ficam no armazenamento local deste navegador. Não estão numa conta e não sincronizam para outros dispositivos."}
          </p>
          <p className="field-hint" role="status">
            {user.real
              ? syncStatus === "saved"
                ? "Sincronização confirmada."
                : syncStatus === "saving"
                  ? "A sincronizar…"
                  : syncStatus === "error"
                    ? "Erro de sincronização; as alterações locais não estão confirmadas."
                    : "Ainda não há sincronização online."
              : "Modo local; não há sincronização online."}
          </p>
          <button className="secondary settings-action" onClick={exportData}>
            <FileText size={15} /> Exportar estes dados
          </button>
          {user.real && (
            <button className="secondary settings-action" onClick={onBilling}>
              <Zap size={15} /> Consultar subscrição
            </button>
          )}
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
            <b>
              {user.real
                ? "Eliminar conta online"
                : "Apagar demonstração local"}
            </b>
            <p>
              {user.real
                ? "Pede a eliminação da conta e dos dados associados."
                : "Apaga os dados guardados neste navegador e termina a demonstração."}
            </p>
            <button className="danger-btn" onClick={deleteAccount}>
              {user.real
                ? "Eliminar a minha conta"
                : "Apagar os meus dados locais"}
            </button>
          </div>
        </section>
      </div>
      <div className="minor-note">
        Se és menor de idade, envolve o teu encarregado de educação na
        utilização e em qualquer compra. A demonstração não recolhe pagamentos
        nem sincroniza dados.
      </div>
    </>
  );
}

function PomodoroView({
  onComplete,
  sessions,
}: {
  onComplete: () => void;
  sessions: number;
}) {
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(25 * 60);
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
        setSeconds(kind === "focus" ? 5 * 60 : 25 * 60);
      }
    };
    tick();
    const timer = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [running, kind]);
  const changeKind = (next: "focus" | "break") => {
    deadlineRef.current = null;
    finishedRef.current = false;
    setRunning(false);
    setKind(next);
    setSeconds(next === "focus" ? 25 * 60 : 5 * 60);
  };
  const reset = () => {
    deadlineRef.current = null;
    finishedRef.current = false;
    setRunning(false);
    setSeconds(kind === "focus" ? 25 * 60 : 5 * 60);
  };
  const toggleRunning = () => {
    if (running) {
      if (deadlineRef.current !== null) setSeconds(secondsUntil(deadlineRef.current));
      deadlineRef.current = null;
      setRunning(false);
    } else {
      deadlineRef.current = Date.now() + seconds * 1000;
      finishedRef.current = false;
      setRunning(true);
    }
  };
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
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
          <div className="timer-ring">
            <div>
              <small>{kind === "focus" ? "Sessão de foco" : "Pausa"}</small>
              <strong>{clock}</strong>
              <span>
                {running
                  ? "Estás a fazer um bom trabalho."
                  : "Pronta quando estiveres."}
              </span>
            </div>
          </div>
          <div className="pom-actions">
            <button className="primary" onClick={toggleRunning}>
              {running ? "Pausar" : "Começar"} <ArrowRight size={14} />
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
              Escolhe uma tarefa pequena para esta sessão. Se a matéria parecer
              difícil, começa por escrever o que já sabes.
            </p>
          </div>
          <div className="pom-summary">
            <b>Hoje</b>
            <span>{sessions} sessões</span>
            <small>
              Continua ao teu ritmo — não há uma forma única de estudar.
            </small>
          </div>
        </section>
      </div>
    </>
  );
}
