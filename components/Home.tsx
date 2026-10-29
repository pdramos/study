"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { Check, LoaderCircle, LogOut, Menu, Moon, MoreHorizontal, Plus, Sparkles, Sun, X, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { accountStateFromCloud } from "@/lib/account-state.mjs";
import { selectConversationContext } from "@/lib/study-prompt.mjs";
import { cvHasContent, formatCvText } from "@/lib/cv.mjs";
import { mergeStates, studyStreak, trimState, withDeleted } from "@/lib/state-sync.mjs";
import {
  migrateChatsToConversations,
  newConversation,
  sortConversations,
} from "@/lib/chat-sessions.mjs";
import type {
  AuthNotice,
  Conversation,
  CvProfile,
  RuntimeStatus,
  SavedState,
  User,
  View,
} from "@/lib/app-types";
import { emptyCvProfile, emptyState, freeLimits } from "@/lib/app-types";
import { authMessage } from "@/lib/auth-messages";
import { addDaysToKey, dayKey, formatDueDisplay } from "@/lib/date-utils";
import { Brand } from "@/components/Brand";
import { NavButton } from "@/components/NavButton";
import { mobileDrawerGroups, mobileTabs, navGroups, navigation } from "@/components/navigation";
import AuthOrLanding from "@/components/views/AuthOrLanding";
import Dashboard from "@/components/views/Dashboard";
import ChatView from "@/components/views/ChatView";
import SubjectsView from "@/components/views/SubjectsView";
import CalendarView from "@/components/views/CalendarView";
import TasksView from "@/components/views/TasksView";
import SummariesView from "@/components/views/SummariesView";
import CareerView from "@/components/views/CareerView";
import PremiumView from "@/components/views/PremiumView";
import SettingsView from "@/components/views/SettingsView";
import PomodoroView from "@/components/views/PomodoroView";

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
  // Sincronização: versão do servidor em que o estado local se baseia, se há
  // alterações por enviar e o estado mais recente (para callbacks assíncronos).
  const baseVersionRef = useRef<string | null>(null);
  const dirtyRef = useRef(false);
  const skipSaveRef = useRef(false);
  const pushingRef = useRef(false);
  const pushAgainRef = useRef(false);
  const stateRef = useRef<SavedState>(emptyState);
  const canSyncRef = useRef(false);
  const toastTimerRef = useRef<number | undefined>(undefined);
  canSyncRef.current = canSync;

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 3000);
  }, []);

  const refreshUsage = useCallback(async () => {
    try {
      const response = await fetch("/api/usage", { cache: "no-store" });
      if (!response.ok) return;
      const usage = await response.json();
      setAiCount(usage.questions || 0);
      setSummaryCount(usage.summaries || 0);
      if (usage.plan) setPlan(usage.plan);
    } catch {}
  }, []);

  // Aplica o estado vindo do servidor. Se houver alterações locais por enviar,
  // funde as duas versões em vez de substituir.
  const applyServerState = useCallback(
    (cloud: Partial<SavedState> | null, updatedAt: string | null) => {
      baseVersionRef.current = updatedAt;
      const current = stateRef.current;
      if (dirtyRef.current) {
        setAppState(
          migrateChatsToConversations(
            mergeStates(cloud || {}, current, emptyState),
          ) as SavedState,
        );
      } else {
        skipSaveRef.current = true;
        setAppState(
          migrateChatsToConversations({
            ...emptyState,
            ...(cloud || {}),
            name: current.name,
            year: current.year,
            subjects: current.subjects,
          }) as SavedState,
        );
      }
    },
    [],
  );

  const pushState = useCallback(async () => {
    if (pushingRef.current) {
      pushAgainRef.current = true;
      return;
    }
    pushingRef.current = true;
    try {
      const snapshot = stateRef.current;
      const { state, removed } = trimState(snapshot);
      if (removed) {
        skipSaveRef.current = true;
        setAppState(state as SavedState);
        notify(
          `Removemos ${removed} conversa${removed === 1 ? "" : "s"} antiga${removed === 1 ? "" : "s"} para os teus dados caberem na conta.`,
        );
      }
      const response = await fetch("/api/state", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ state, baseUpdatedAt: baseVersionRef.current }),
      });
      const body = await response.json().catch(() => ({}));
      if (response.status === 409) {
        // Outro dispositivo guardou primeiro: fundir e voltar a guardar.
        baseVersionRef.current = body.updatedAt ?? null;
        setAppState(
          migrateChatsToConversations(
            mergeStates(body.state || {}, stateRef.current, emptyState),
          ) as SavedState,
        );
        return;
      }
      if (!response.ok) throw new Error("Sync failed");
      baseVersionRef.current = body.updatedAt ?? baseVersionRef.current;
      if (stateRef.current === snapshot || stateRef.current === state)
        dirtyRef.current = false;
      setSyncStatus(dirtyRef.current ? "saving" : "saved");
    } catch {
      setSyncStatus("error");
    } finally {
      pushingRef.current = false;
      if (pushAgainRef.current) {
        pushAgainRef.current = false;
        void pushState();
      }
    }
  }, [notify]);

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
        const stateBody = stateResponse.ok
          ? await stateResponse.json().catch(() => null)
          : null;
        const cloud = stateBody?.state ?? null;
        if (requestId !== accountLoadRef.current) return;
        const stateLoaded = Boolean(stateResponse.ok && stateBody);
        baseVersionRef.current = stateBody?.updatedAt ?? null;
        dirtyRef.current = false;
        skipSaveRef.current = true;
        const profile = profileResult.data;
        const next = accountStateFromCloud({
          empty: emptyState,
          cloud,
          profile,
          metadata: current.user_metadata,
        }) as SavedState;
        setAppState(migrateChatsToConversations(next) as SavedState);
        setSummaryYear(next.year);
        setCanSync(stateLoaded);
        setSyncStatus(stateLoaded ? "saved" : "error");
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
    // Versões antigas guardavam o estado da conta no navegador. Já não se usa;
    // apaga-se para não deixar dados em computadores partilhados.
    localStorage.removeItem("studyai_state_v1");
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
            baseVersionRef.current = null;
            dirtyRef.current = false;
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
    stateRef.current = appState;
    if (!loaded || !user) return;
    if (skipSaveRef.current) {
      skipSaveRef.current = false;
      return;
    }
    dirtyRef.current = true;
    if (!canSync) return;
    setSyncStatus("saving");
    const timer = window.setTimeout(() => void pushState(), 600);
    return () => window.clearTimeout(timer);
  }, [appState, loaded, user, canSync, pushState]);

  // Depois de uma falha, volta a tentar: primeiro carregar (se nunca carregou),
  // depois enviar o que ficou por guardar.
  useEffect(() => {
    if (!loaded || !user || syncStatus !== "error") return;
    const timer = window.setInterval(async () => {
      if (!canSyncRef.current) {
        try {
          const response = await fetch("/api/state", { cache: "no-store" });
          if (!response.ok) return;
          const body = await response.json();
          applyServerState(body.state, body.updatedAt ?? null);
          setCanSync(true);
          setSyncStatus(dirtyRef.current ? "saving" : "saved");
        } catch {}
      } else if (dirtyRef.current) {
        void pushState();
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [loaded, user, syncStatus, applyServerState, pushState]);

  // Ao voltar ao separador, trazer o que mudou noutro dispositivo e a quota
  // atual; ao sair, tentar enviar o que falta.
  useEffect(() => {
    if (!loaded || !user) return;
    const flush = () => {
      if (!dirtyRef.current || !canSyncRef.current) return;
      const body = JSON.stringify({
        state: stateRef.current,
        baseUpdatedAt: baseVersionRef.current,
      });
      // keepalive só aceita corpos pequenos (cerca de 64 KB).
      if (body.length > 60000) return;
      fetch("/api/state", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    };
    const refresh = async () => {
      void refreshUsage();
      if (!canSyncRef.current || pushingRef.current) return;
      try {
        const response = await fetch("/api/state", { cache: "no-store" });
        if (!response.ok) return;
        const body = await response.json();
        if ((body.updatedAt ?? null) !== baseVersionRef.current)
          applyServerState(body.state, body.updatedAt ?? null);
      } catch {}
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      else void refresh();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loaded, user, applyServerState, refreshUsage]);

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
  }, [appState.conversations, activeChatId, chatBusy]);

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
      activeAccountRef.current = null;
      baseVersionRef.current = null;
      dirtyRef.current = false;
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

  // Mudar de disciplina numa conversa vazia muda-a; numa conversa com
  // mensagens abre uma nova, para o contexto da IA não ficar misturado.
  function changeChatSubject(subject: string) {
    setChatSubject(subject);
    const current = conversationFor(activeChatId);
    if (!current || current.subject === subject) return;
    if (!current.messages?.length) {
      patchConversation(current.id, (item) => ({ ...item, subject }));
      return;
    }
    newChat(subject);
  }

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
      deletedIds: withDeleted(prev, id),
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
      // Reaproveita uma conversa ainda vazia em vez de acumular "Nova conversa".
      const empty = sortConversations(appState.conversations).find(
        (conversation) => !conversation.messages?.length,
      );
      if (empty) {
        setActiveChatId(empty.id);
        return;
      }
      const conversation = newConversation(chatSubject);
      setAppState((prev) => ({
        ...prev,
        conversations: [conversation, ...prev.conversations],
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
    let response: Response;
    try {
      response = await fetch("/api/account", { method: "DELETE" });
    } catch {
      notify("Sem ligação. A conta não foi eliminada; tenta novamente.");
      return;
    }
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
          notify("Não foi possível guardar o perfil. Tenta novamente.");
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
      const data = await response.json().catch(() => ({}));
      if (response.status === 429 && plan === "free")
        setAiCount(Number(freeLimits.questionsPerDay));
      if (!response.ok || !data.answer)
        throw new Error(
          data.error ||
            "O assistente está indisponível. Tenta novamente dentro de momentos.",
        );
      // Um aviso automático do servidor não é uma resposta da IA nem gasta quota.
      const notice = data.mode === "guard";
      patchConversation(conversation.id, (item) => ({
        ...item,
        messages: [
          ...next,
          { role: "assistant", content: data.answer, ...(notice ? { notice: true } : {}) },
        ],
        updatedAt: new Date().toISOString(),
      }));
      if (!notice) setAiCount((value) => value + 1);
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erro inesperado.";
      setChatError(message);
      void refreshUsage();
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
      const data = await response.json().catch(() => ({}));
      if (response.status === 429 && plan === "free")
        setSummaryCount(Number(freeLimits.summariesPerMonth));
      if (!response.ok || !data.summary) {
        void refreshUsage();
        throw new Error(data.error || "Não foi possível gerar o resumo. Tenta novamente.");
      }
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
    const subject = "Geral";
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
      deletedIds: withDeleted(prev, id),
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
  const streak = studyStreak(appState.studyLog, dayKey(new Date()));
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
            Sem ligação à cloud. As alterações ficam nesta página e voltamos a
            tentar automaticamente. Não feches o separador até ver que guardou.
          </div>
        )}
        {view === "overview" && (
          <Dashboard
            state={{ ...appState, streak }}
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
            setSubject={changeChatSubject}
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
            conversations={appState.conversations}
            onOpenConversation={openConversation}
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
            streak={streak}
            weeklyMinutes={Object.entries(appState.studyLog)
              .filter(([date]) => date >= addDaysToKey(dayKey(new Date()), -6))
              .reduce((total, [, minutes]) => total + minutes, 0)}
            onComplete={() => {
              const today = dayKey(new Date());
              setAppState((prev) => ({
                ...prev,
                pomodoroSessions: prev.pomodoroSessions + 1,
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
