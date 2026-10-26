"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  MessageCircle,
  Plus,
  Search,
  Settings2,
  Sparkles,
} from "lucide-react";
import {
  subjectColors,
  type Conversation,
  type Task,
  type View,
} from "@/lib/app-types";
import {
  conversationCount,
  conversationPreview,
  conversationTitle,
  sortConversations,
} from "@/lib/chat-sessions.mjs";
import {
  dueLabel,
  nextTaskFor,
  sortByNextProof,
  taskDueTone,
} from "@/lib/date-utils";

const PROOF_LABEL: Record<string, string> = {
  overdue: "Prova atrasada",
  today: "Prova hoje",
  soon: "Prova amanhã",
  "": "Próxima prova",
};

export default function SubjectsView({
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
  const [query, setQuery] = useState("");

  const cards = useMemo(() => {
    const entries = subjects.map((subject) => {
      const subjectConversations = sortConversations(
        conversations.filter(
          (conversation) => (conversation.subject || "Geral") === subject,
        ),
      );
      const asked = subjectConversations.reduce(
        (total, conversation) => total + conversationCount(conversation),
        0,
      );
      const openProofs = tasks.filter(
        (task) => task.subject === subject && !task.done,
      ).length;
      return {
        subject,
        proof: nextTaskFor(tasks, subject),
        openProofs,
        conversations: subjectConversations,
        last: subjectConversations[0],
        asked,
      };
    });
    const ordered = sortByNextProof(
      entries.map((entry) => ({ s: entry.subject, proof: entry.proof })),
    ).map(({ s }) => entries.find((entry) => entry.subject === s)!);
    const needle = query.trim().toLowerCase();
    return needle
      ? ordered.filter((entry) => entry.subject.toLowerCase().includes(needle))
      : ordered;
  }, [subjects, conversations, tasks, query]);

  const withProof = subjects.filter((subject) => nextTaskFor(tasks, subject)).length;
  const totalConversations = conversations.filter((conversation) =>
    subjects.includes(conversation.subject || "Geral"),
  ).length;

  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Estudar</div>
          <h1 className="view-title">Disciplinas</h1>
          <p className="view-desc">
            Cada disciplina reúne as tuas conversas e as provas que tens pela frente.
          </p>
        </div>
        <button className="secondary" onClick={() => go("settings")}>
          <Settings2 size={14} /> Editar disciplinas
        </button>
      </div>

      {subjects.length > 0 && (
        <div className="subjects-toolbar">
          <div className="subjects-stats">
            <span>
              <strong>{subjects.length}</strong>{" "}
              {subjects.length === 1 ? "disciplina" : "disciplinas"}
            </span>
            <span>
              <strong>{withProof}</strong> com prova
            </span>
            <span>
              <strong>{totalConversations}</strong>{" "}
              {totalConversations === 1 ? "conversa" : "conversas"}
            </span>
          </div>
          <label className="subjects-search">
            <Search size={14} aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Procurar disciplina…"
              aria-label="Procurar disciplina"
            />
          </label>
        </div>
      )}

      <div className="subject-cards">
        {cards.map(({ subject, proof, openProofs, last, asked, conversations: list }, i) => {
          const tone = proof ? taskDueTone(proof) : "";
          const color = subjectColors[i % subjectColors.length];
          return (
            <article className="subject-large" key={subject}>
              <header className="subject-top">
                <div
                  className="subject-icon"
                  style={{ color, background: `${color}18` }}
                >
                  <BookOpen />
                </div>
                <div className="subject-title">
                  <strong>{subject}</strong>
                  <small>
                    {list.length === 0
                      ? "Ainda sem conversas"
                      : `${list.length} ${list.length === 1 ? "conversa" : "conversas"} · ${asked} ${asked === 1 ? "pergunta" : "perguntas"}`}
                  </small>
                </div>
                <span className="subject-spark" style={{ color }} aria-hidden="true">
                  <Sparkles size={15} />
                </span>
              </header>

              {proof ? (
                <div className={`next-proof${tone ? ` is-${tone}` : ""}`}>
                  <strong>{PROOF_LABEL[tone]}</strong>
                  <span>{proof.title}</span>
                  <small>
                    {dueLabel(proof)}
                    {openProofs > 1 ? ` · +${openProofs - 1} por fazer` : ""}
                  </small>
                </div>
              ) : (
                <div className="next-proof is-empty">
                  <strong>Sem provas marcadas</strong>
                  <span>Adiciona a próxima prova no calendário.</span>
                </div>
              )}

              {last ? (
                <button
                  className="subject-last"
                  onClick={() => onOpenConversation(last.id)}
                >
                  <MessageCircle size={14} />
                  <span>
                    <b>{conversationTitle(last)}</b>
                    <small>{conversationPreview(last)}</small>
                  </span>
                  <ChevronRight size={14} />
                </button>
              ) : (
                <p className="subject-blank">
                  Começa uma conversa para teres explicações ligadas a esta matéria.
                </p>
              )}

              <div className="subject-actions">
                <button className="subject-open" onClick={() => onNewChat(subject)}>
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

      {subjects.length > 0 && cards.length === 0 && (
        <div className="panel empty">Nenhuma disciplina corresponde à procura.</div>
      )}

      {subjects.length === 0 && (
        <div className="panel empty">
          Ainda não tens disciplinas. Adiciona-as no Perfil para começares.
          <br />
          <button
            className="secondary"
            style={{ marginTop: 10 }}
            onClick={() => go("settings")}
          >
            Ir para o Perfil
          </button>
        </div>
      )}
    </>
  );
}
