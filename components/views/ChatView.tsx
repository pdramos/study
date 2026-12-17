"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  Info,
  Lightbulb,
  LoaderCircle,
  MessagesSquare,
  NotebookPen,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { ChatLine, Conversation } from "@/lib/app-types";
import { chatSuggestions } from "@/lib/copy";
import {
  conversationCount,
  conversationTitle,
  sortConversations,
} from "@/lib/chat-sessions.mjs";
import PageHeader from "@/components/PageHeader";
import ReadAloudButton from "@/components/ReadAloudButton";
import VoiceInputButton from "@/components/VoiceInputButton";
import { SIMPLIFY_PROMPT } from "@/lib/a11y-prefs.mjs";

/** Agrupa conversas em Hoje / Ontem / Últimos 7 dias / Mais antigas. */
function groupConversations(conversations: Conversation[]) {
  const today = new Date();
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  ).getTime();
  const groups: { label: string; items: Conversation[] }[] = [
    { label: "Hoje", items: [] },
    { label: "Ontem", items: [] },
    { label: "Últimos 7 dias", items: [] },
    { label: "Mais antigas", items: [] },
  ];
  for (const conversation of conversations) {
    const time = new Date(conversation.updatedAt || conversation.createdAt).getTime();
    const days = Math.floor((startOfToday - time) / 86400000);
    if (days <= 0) groups[0].items.push(conversation);
    else if (days === 1) groups[1].items.push(conversation);
    else if (days <= 6) groups[2].items.push(conversation);
    else groups[3].items.push(conversation);
  }
  return groups.filter((group) => group.items.length > 0);
}

function remainingLabel(remaining: number | null) {
  if (remaining === null) return "Sem limite de perguntas";
  if (remaining === 0) return "Sem perguntas por hoje";
  return remaining === 1 ? "Resta 1 pergunta hoje" : `Restam ${remaining} perguntas hoje`;
}

/**
 * Assistente: no computador, lista de conversas à esquerda e conversa à
 * direita. No telemóvel a conversa ocupa o ecrã todo, com a caixa de escrita
 * sempre à vista, e a lista abre numa gaveta.
 */
export default function ChatView({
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
  initialDraft = "",
  onDraftUsed,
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
  /** Texto para pôr na caixa ao abrir (ex.: "Pedir ajuda" na página Hoje). */
  initialDraft?: string;
  onDraftUsed?: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const draftRef = useRef<HTMLTextAreaElement>(null);
  const sheetCloseRef = useRef<HTMLButtonElement>(null);
  const sheetOpenerRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLElement>(null);

  const active = conversations.find((item) => item.id === activeId);
  const canAsk = assistantReady && (remaining === null || remaining > 0);
  const ordered = sortConversations(conversations);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return ordered;
    return ordered.filter(
      (item) =>
        conversationTitle(item).toLowerCase().includes(query) ||
        (item.subject || "").toLowerCase().includes(query) ||
        (item.messages || []).some((message: ChatLine) => message.content.toLowerCase().includes(query)),
    );
  }, [ordered, search]);
  const grouped = useMemo(() => groupConversations(filtered), [filtered]);
  const suggestions = chatSuggestions(subject);

  // Um rascunho vindo de outra página entra na caixa (sem ser enviado) e o
  // cursor fica no fim, pronto para o aluno completar.
  useEffect(() => {
    if (!initialDraft) return;
    setDraft(initialDraft);
    onDraftUsed?.();
    window.requestAnimationFrame(() => {
      const el = draftRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(initialDraft.length, initialDraft.length);
    });
  }, [initialDraft, onDraftUsed]);

  useEffect(() => {
    const el = draftRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(168, el.scrollHeight)}px`;
  }, [draft]);

  // Gaveta das conversas (telemóvel): Escape fecha e o foco volta ao botão.
  useEffect(() => {
    if (!sheetOpen) return;
    sheetCloseRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeSheet();
        return;
      }
      if (event.key !== "Tab") return;
      // Tab e Shift+Tab ficam dentro da gaveta enquanto ela está aberta.
      const focusable = [
        ...(sheetRef.current?.querySelectorAll<HTMLElement>("button, input, [href], [tabindex]:not([tabindex='-1'])") || []),
      ].filter((el) => !el.hasAttribute("disabled"));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 901px)");
    const onResize = () => {
      if (desktop.matches) setSheetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
    };
  }, [sheetOpen]);

  function closeSheet() {
    setSheetOpen(false);
    sheetOpenerRef.current?.focus();
  }

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!draft.trim() || !canAsk || busy) return;
    const message = draft;
    if (await send(message)) {
      setDraft((current) => (current === message ? "" : current));
    }
  }

  function applySuggestion(prompt: string) {
    // Não apaga o que o aluno já escreveu: acrescenta a sugestão no fim.
    setDraft((current) => (current.trim() ? `${current.trimEnd()}

${prompt}` : prompt));
    window.requestAnimationFrame(() => {
      const el = draftRef.current;
      if (!el) return;
      el.focus();
      // Cursor no fim do texto todo (pode já haver um rascunho antes).
      const end = el.value.length;
      el.setSelectionRange(end, end);
    });
  }

  async function copyMessage(index: number, content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(index);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
    }
  }

  const history = (
    <>
      <div className="chat-history-head">
        <h2 id="chat-history-title">
          Conversas <span>{conversations.length}</span>
        </h2>
        <button
          ref={sheetCloseRef}
          className="icon-btn chat-sheet-close"
          onClick={closeSheet}
          aria-label="Fechar conversas"
        >
          <X size={18} />
        </button>
      </div>

      <label className="chat-search">
        <Search size={16} aria-hidden="true" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Procurar conversa…"
          aria-label="Procurar conversa"
        />
        {search && (
          <button type="button" onClick={() => setSearch("")} aria-label="Limpar procura">
            <X size={14} />
          </button>
        )}
      </label>

      <div className="chat-history-list">
        {grouped.length === 0 && (
          <div className="chat-history-empty">
            <BookOpen size={20} aria-hidden="true" />
            <p>
              {search
                ? "Nenhuma conversa corresponde à procura."
                : "Ainda não há conversas. Começa uma nova."}
            </p>
          </div>
        )}
        {grouped.map((group) => (
          <div className="chat-history-group" key={group.label}>
            <h3 className="chat-history-group-label">{group.label}</h3>
            {group.items.map((conversation) => {
              const isActive = conversation.id === activeId;
              const count = conversationCount(conversation);
              const title = conversationTitle(conversation);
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
                        aria-label="Novo nome da conversa"
                      />
                      <button className="icon-btn" type="submit" aria-label="Guardar nome">
                        <Check size={16} />
                      </button>
                    </form>
                  ) : (
                    <button
                      className="chat-history-open"
                      onClick={() => {
                        onOpenConversation(conversation.id);
                        setSheetOpen(false);
                        window.requestAnimationFrame(() => draftRef.current?.focus());
                      }}
                      aria-current={isActive ? "true" : undefined}
                    >
                      <span className="chat-history-title">{title}</span>
                      <span className="chat-history-meta">
                        {conversation.subject || "Geral"}
                        {count > 0 && `, ${count} ${count === 1 ? "pergunta" : "perguntas"}`}
                      </span>
                    </button>
                  )}
                  {editingId !== conversation.id && <div className="chat-history-tools">
                    <button
                      className="chat-tool"
                      onClick={() => {
                        setEditingId(conversation.id);
                        setEditTitle(title);
                      }}
                      aria-label={`Mudar o nome da conversa ${title}`}
                      title="Mudar o nome"
                    >
                      <NotebookPen size={15} />
                    </button>
                    <button
                      className="chat-tool chat-tool-danger"
                      onClick={() => onDeleteConversation(conversation.id)}
                      aria-label={`Eliminar a conversa ${title}`}
                      title="Eliminar conversa"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );

  return (
    <div className="chat-view">
      <PageHeader
        className="chat-view-head"
        title="Assistente"
        desc="Uma explicação de cada vez. O importante é perceberes o caminho."
        action={
        <div className="chat-head-actions">
          <button
            ref={sheetOpenerRef}
            className="secondary chat-sheet-btn"
            onClick={() => setSheetOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            aria-controls="chat-history"
            aria-label={`Conversas (${conversations.length})`}
          >
            <MessagesSquare size={18} aria-hidden="true" />
            <span className="chat-sheet-label">Conversas</span>
            <span className="chat-sheet-count" aria-hidden="true">
              {conversations.length}
            </span>
          </button>
          <button
            className="primary chat-new"
            onClick={() => {
              onNewChat(subject);
              setSheetOpen(false);
              window.requestAnimationFrame(() => draftRef.current?.focus());
            }}
            disabled={busy}
            aria-label="Nova conversa"
          >
            <Plus size={18} />
            <span className="chat-new-label">Nova conversa</span>
          </button>
        </div>
        }
      />

      <div className="chat-layout">
        {sheetOpen && (
          <div className="chat-sheet-scrim" aria-hidden="true" onClick={closeSheet} />
        )}
        <aside
          ref={sheetRef}
          id="chat-history"
          className={`chat-history${sheetOpen ? " is-sheet-open" : ""}`}
          aria-labelledby="chat-history-title"
          role={sheetOpen ? "dialog" : undefined}
          aria-modal={sheetOpen ? true : undefined}
        >
          {history}
        </aside>

        <section className="chat-shell" aria-label="Conversa">
          <header className="chat-head">
            <div className="chat-head-copy">
              <h2>{active ? conversationTitle(active) : "Nova conversa"}</h2>
              <p className={`chat-status${assistantReady ? " is-ready" : ""}`}>
                <i aria-hidden="true" />
                {assistantReady ? "Pronto para ajudar" : "Assistente em pausa neste momento"}
              </p>
            </div>
            <select
              className="select chat-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-label="Disciplina da conversa"
            >
              <option>Geral</option>
              {subjects.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </header>

          <div className="chat-messages" ref={scrollRef}>
            {lines.length === 0 ? (
              <div className="chat-welcome">
                <h2>
                  {assistantReady ? "O que queres perceber hoje?" : "O Assistente está em pausa"}
                </h2>
                <p>
                  {assistantReady
                    ? "Escreve a tua dúvida ou cola um exercício. Explico passo a passo e digo-te quando não sei."
                    : "Neste momento não há ligação à IA. Nada do que escreveres será respondido com texto inventado. A Agenda e o Foco continuam a funcionar."}
                </p>
                {assistantReady && (
                  <div className="chat-suggestions" aria-label="Sugestões para começar">
                    {suggestions.map(([label, prompt]) => (
                      <button key={label} type="button" disabled={busy || !canAsk} onClick={() => applySuggestion(prompt)}>
                        <b>{label}</b>
                        <span>{prompt}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div key={activeId} className="chat-thread" role="log" aria-label="Mensagens da conversa">
                {lines.map((line, i) => {
                  const author =
                    line.role === "user" ? "Tu" : line.notice ? "Aviso automático" : "Assistente";
                  return (
                    <div
                      key={i}
                      className={`chat-row ${line.role === "user" ? "is-user" : "is-ai"}${line.notice ? " is-notice" : ""}`}
                    >
                      <div className="chat-bubble">
                        {line.notice && (
                          <p className="chat-notice-label">
                            <Info size={15} aria-hidden="true" /> Aviso automático, não é uma resposta da IA
                          </p>
                        )}
                        {line.content}
                      </div>
                      <div className="chat-meta">
                        <span>{author}</span>
                        <button
                          type="button"
                          className="chat-copy"
                          onClick={() => copyMessage(i, line.content)}
                          aria-label={`Copiar a mensagem ${i + 1} (${author})`}
                          title="Copiar"
                        >
                          {copied === i ? <Check size={15} /> : <Copy size={15} />}
                        </button>
                        {line.role === "assistant" && !line.notice && (
                          <ReadAloudButton text={line.content} label={`Ouvir a mensagem ${i + 1}`} />
                        )}
                        {line.role === "assistant" && !line.notice && i === lines.length - 1 && (
                          <button
                            type="button"
                            className="chat-simplify"
                            onClick={() => void send(SIMPLIFY_PROMPT)}
                            disabled={busy || !canAsk}
                          >
                            <Lightbulb size={14} aria-hidden="true" /> Explica mais simples
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {busy && (
                  <div className="chat-row is-ai">
                    <div className="chat-thinking">
                      <span className="chat-thinking-dot" aria-hidden="true" />
                      A pensar…
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="chat-compose">
            {assistantReady && remaining === 0 && (
              <p className="chat-limit">
                Já usaste as perguntas de hoje do plano Free. Amanhã há mais; o
                Premium não tem este limite.
              </p>
            )}
            {error && (
              <div className="chat-error" role="alert">
                <p>{error}</p>
                {draft.trim() && canAsk && (
                  <button type="button" className="secondary" onClick={() => void submit()} disabled={busy}>
                    <RotateCcw size={16} /> Tentar de novo
                  </button>
                )}
              </div>
            )}
            <form className="composer" onSubmit={submit}>
              <textarea
                ref={draftRef}
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={!canAsk}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !(e.nativeEvent as KeyboardEvent).isComposing) {
                    e.preventDefault();
                    void submit(e);
                  }
                }}
                placeholder={
                  !assistantReady
                    ? "O Assistente está em pausa"
                    : remaining === 0
                      ? "Sem perguntas por hoje"
                      : "Escreve a tua pergunta…"
                }
                maxLength={5000}
                aria-label="A tua pergunta"
                aria-describedby="chat-compose-help"
              />
              <VoiceInputButton
                disabled={!canAsk}
                onText={(text) =>
                  setDraft((current) => (current.trim() ? `${current.trimEnd()} ${text}` : text))
                }
              />
              <button
                className="send-btn"
                type="submit"
                disabled={busy || !canAsk || !draft.trim()}
                aria-label="Enviar pergunta"
              >
                {busy ? <LoaderCircle className="spin" /> : <ArrowUp />}
              </button>
            </form>
            <div className="chat-compose-foot" id="chat-compose-help">
              {assistantReady && <span className="chat-quota">{remainingLabel(remaining)}</span>}
              {draft.length > 4000 && <span>{draft.length} de 5000 caracteres</span>}
              <span className="chat-keys">Enter envia, Shift+Enter muda de linha</span>
            </div>
            <p className="chat-disclaimer">
              <Sparkles size={14} aria-hidden="true" /> A IA pode errar. Confirma o que é
              importante com os teus materiais e professores.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
