"use client";

import { BookOpen, CalendarDays, ChevronRight, MessageCircle, Plus, Settings2 } from "lucide-react";
import { subjectColors, type Conversation, type Task, type View } from "@/lib/app-types";
import { conversationCount, conversationPreview, conversationTitle, sortConversations } from "@/lib/chat-sessions.mjs";
import { dueLabel, nextTaskFor, sortByNextProof, taskDueTone } from "@/lib/date-utils";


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
