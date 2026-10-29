"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  LoaderCircle,
  NotebookPen,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import type { ChatLine, Conversation } from "@/lib/app-types";
import { CHAT_SUGGESTIONS } from "@/lib/copy";
import {
  conversationCount,
  conversationPreview,
  conversationTitle,
  sortConversations,
} from "@/lib/chat-sessions.mjs";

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
  const [historyOpen, setHistoryOpen] = useState(true);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const draftRef = useRef<HTMLTextAreaElement>(null);

  const active = conversations.find((item) => item.id === activeId);
  const canAsk = assistantReady && (remaining === null || remaining > 0);
  const ordered = sortConversations(conversations);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return ordered;
    return ordered.filter(
      (item) =>
        conversationTitle(item).toLowerCase().includes(query) ||
        conversationPreview(item).toLowerCase().includes(query) ||
        (item.subject || "").toLowerCase().includes(query),
    );
  }, [ordered, search]);
  const grouped = useMemo(() => groupConversations(filtered), [filtered]);

  useEffect(() => {
    const el = draftRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(168, el.scrollHeight)}px`;
  }, [draft]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !canAsk || busy) return;
    const message = draft;
    if (await send(message)) {
      setDraft((current) => (current === message ? "" : current));
    }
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
            className="primary chat-new"
            onClick={() => onNewChat(subject)}
            disabled={busy}
          >
            <Plus size={15} /> Nova conversa
          </button>
        </div>
      </div>

      <div className={`chat-layout${historyOpen ? "" : " is-collapsed"}`}>
        <aside className="chat-history" aria-label="Histórico de conversas">
          <div className="chat-history-head">
            <div>
              <strong>Conversas</strong>
              <small>
                {conversations.length}{" "}
                {conversations.length === 1 ? "guardada" : "guardadas"}
              </small>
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

          <label className="chat-search">
            <Search size={14} aria-hidden="true" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Procurar conversa…"
              aria-label="Procurar conversa"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Limpar procura"
              >
                <X size={13} />
              </button>
            )}
          </label>

          <div
            id="chat-history-list"
            className={`chat-history-list${historyOpen ? " is-open" : ""}`}
          >
            {grouped.length === 0 && (
              <div className="chat-history-empty">
                <BookOpen size={18} />
                <p>
                  {search
                    ? "Nenhuma conversa corresponde à procura."
                    : "Ainda não há conversas. Começa uma nova."}
                </p>
              </div>
            )}
            {grouped.map((group) => (
              <div className="chat-history-group" key={group.label}>
                <span className="chat-history-group-label">{group.label}</span>
                {group.items.map((conversation) => {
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
                          <button
                            className="icon-btn icon-btn-sm"
                            type="submit"
                            aria-label="Guardar título"
                          >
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
                            <i>{conversation.subject || "Geral"}</i>
                            {conversationCount(conversation) > 0 &&
                              ` · ${conversationCount(conversation)} perguntas`}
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
                          className="chat-tool chat-tool-danger"
                          onClick={() => onDeleteConversation(conversation.id)}
                          aria-label={`Eliminar a conversa ${conversationTitle(conversation)}`}
                          title="Eliminar conversa"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>

        <section className="chat-shell">
          <div className="chat-head">
            <div className="ai-avatar">
              <Sparkles />
            </div>
            <div className="chat-head-copy">
              <strong>
                {active ? conversationTitle(active) : "Assistente de estudo"}
              </strong>
              <small>
                <i className={assistantReady ? "online" : ""} />{" "}
                {assistantReady
                  ? "IA configurada · responde em português de Portugal"
                  : "Assistente indisponível de momento"}
              </small>
            </div>
            <select
              className="select chat-subject"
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
              <div className="chat-welcome">
                <div className="chat-welcome-icon">
                  <Sparkles />
                </div>
                <h2>
                  {assistantReady
                    ? "O que queres perceber hoje?"
                    : "Assistente indisponível"}
                </h2>
                <p>
                  {assistantReady
                    ? "Escreve a tua dúvida, cola um exercício ou escolhe uma sugestão. Explico passo a passo e digo-te quando não sei."
                    : "Ainda não há uma ligação de IA ativa para esta conta. As mensagens não serão enviadas nem respondidas com texto fictício."}
                </p>
                {assistantReady && (
                  <div className="chat-welcome-cards">
                    {CHAT_SUGGESTIONS.map(([label, prompt]) => (
                      <button
                        key={label}
                        disabled={busy}
                        onClick={() => {
                          void send(prompt);
                        }}
                      >
                        <b>{label}</b>
                        <small>{prompt}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {lines.map((line, i) => (
              <div
                key={i}
                className={`chat-row ${line.role === "user" ? "is-user" : "is-ai"}`}
              >
                {line.role === "assistant" && (
                  <div className="chat-avatar">
                    <Sparkles size={14} />
                  </div>
                )}
                <div className="chat-bubble-wrap">
                  <div className={`bubble ${line.role === "user" ? "user" : ""}`}>
                    {line.content}
                  </div>
                  <div className="chat-row-tools">
                    <span>
                      {line.role === "user"
                        ? "Tu"
                        : line.notice
                          ? "Aviso automático (não é resposta da IA)"
                          : "Assistente"}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyMessage(i, line.content)}
                      aria-label="Copiar mensagem"
                      title="Copiar"
                    >
                      {copied === i ? <Check size={12} /> : <Copy size={12} />}
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {busy && (
              <div className="chat-row is-ai">
                <div className="chat-avatar">
                  <Sparkles size={14} />
                </div>
                <div className="ai-thinking" role="status">
                  <span className="dot" />
                  <span>A pensar nos próximos passos…</span>
                </div>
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
            {error && (
              <p className="chat-error" role="alert">
                {error} Podes tentar novamente.
              </p>
            )}
            <form className="composer" onSubmit={submit}>
              <textarea
                ref={draftRef}
                rows={1}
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
                      : "Escreve a tua pergunta… (Enter envia, Shift+Enter muda de linha)"
                }
                maxLength={5000}
                aria-label="Escreve a tua pergunta"
              />
              <div className="composer-foot">
                <span className="composer-count">{draft.length} / 5000</span>
                <button
                  className="send-btn"
                  type="submit"
                  disabled={busy || !canAsk}
                  aria-label="Enviar pergunta"
                >
                  {busy ? <LoaderCircle className="spin" /> : <ArrowUp />}
                </button>
              </div>
            </form>
            <div className="hint">
              <RotateCcw size={11} /> A IA pode cometer erros. Confirma sempre os
              factos importantes com os teus materiais e professores.
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
