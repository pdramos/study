"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, LoaderCircle, NotebookPen, Plus, Send, Sparkles, X, Zap } from "lucide-react";
import type { ChatLine, Conversation } from "@/lib/app-types";
import { CHAT_SUGGESTIONS } from "@/lib/copy";
import { conversationCount, conversationPreview, conversationTitle, sortConversations } from "@/lib/chat-sessions.mjs";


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
