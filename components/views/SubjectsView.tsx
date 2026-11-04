"use client";

import { useMemo, useState } from "react";
import { BookOpen, CalendarDays, MessageCircle, Plus, Search, Settings2 } from "lucide-react";
import {
  subjectColors,
  type Conversation,
  type Task,
  type View,
} from "@/lib/app-types";
import { conversationCount, sortConversations } from "@/lib/chat-sessions.mjs";
import {
  dueLabel,
  nextTaskFor,
  sortByNextProof,
  taskDueTone,
} from "@/lib/date-utils";
import PageHeader from "@/components/PageHeader";
import { isAssessment } from "@/lib/tasks.mjs";

const PROOF_LABEL: Record<string, string> = {
  overdue: "Teste atrasado",
  today: "Teste hoje",
  soon: "Teste amanhã",
  "": "Próximo teste",
};

const DUE_LABEL: Record<string, string> = {
  overdue: "Prazo atrasado",
  today: "Prazo hoje",
  soon: "Prazo amanhã",
  "": "Próximo prazo",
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
        // Um teste ou exame tem prioridade sobre uma tarefa normal da mesma
        // disciplina, mesmo que a tarefa seja mais cedo.
        proof: nextTaskFor(tasks.filter(isAssessment), subject) || nextTaskFor(tasks, subject),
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

  return (
    <>
      <PageHeader
        title="Disciplinas"
        desc="Cada disciplina reúne as tuas conversas e os testes que tens pela frente."
        action={
          <button className="secondary" onClick={() => go("settings")}>
            <Settings2 size={18} /> Editar disciplinas
          </button>
        }
      />

      {subjects.length > 0 && (
        <div className="subjects-toolbar">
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
        {cards.map(({ subject, proof, openProofs, last, asked }, i) => {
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
                    {asked === 0
                      ? "Ainda sem perguntas"
                      : `${asked} ${asked === 1 ? "pergunta feita" : "perguntas feitas"}`}
                  </small>
                </div>
              </header>

              {proof ? (
                <div className={`next-proof${tone ? ` is-${tone}` : ""}`}>
                  <strong>{(isAssessment(proof) ? PROOF_LABEL : DUE_LABEL)[tone]}</strong>
                  <span>{proof.title}</span>
                  <small>
                    {dueLabel(proof)}
                    {openProofs > 1 ? ` · +${openProofs - 1} por fazer` : ""}
                  </small>
                </div>
              ) : (
                <div className="next-proof is-empty">
                  <strong>Sem testes marcados</strong>
                  <span>Adiciona o próximo teste no calendário.</span>
                </div>
              )}

              <div className="subject-actions">
                {last ? (
                  <button className="subject-open" onClick={() => onOpenConversation(last.id)}>
                    <MessageCircle size={15} /> Continuar conversa
                  </button>
                ) : (
                  <button className="subject-open" onClick={() => onNewChat(subject)}>
                    <Plus size={15} /> Começar a estudar
                  </button>
                )}
                <button className="subject-add-proof" onClick={() => go("calendar")}>
                  <CalendarDays size={13} /> Marcar teste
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
