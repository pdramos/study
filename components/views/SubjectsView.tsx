"use client";

import { useMemo, useState } from "react";
import { ArrowRight, CalendarPlus, Search, Settings2 } from "lucide-react";
import type { Conversation, Task, View } from "@/lib/app-types";
import { conversationCount, studyConversationFor } from "@/lib/chat-sessions.mjs";
import { dueLabel, hasDueInfo, nextTaskFor, sortByNextProof, taskDueTone } from "@/lib/date-utils";
import PageHeader from "@/components/PageHeader";
import SubjectPicker from "@/components/SubjectPicker";
import { isAssessment } from "@/lib/tasks.mjs";
import { subjectTone } from "@/lib/subjects.mjs";

/** "Próximo teste" / "Próximo prazo"; em atraso deixa de ser "próximo". */
function proofLabel(task: Task, overdue: boolean) {
  const assessment = isAssessment(task);
  if (!hasDueInfo(task)) return assessment ? "Test (no date)" : "To do";
  if (overdue) return assessment ? "Test" : "Deadline";
  return assessment ? "Next test" : "Next deadline";
}

/** A procura só aparece quando há disciplinas suficientes para precisar dela. */
const SEARCH_FROM = 8;

/**
 * Disciplinas como separadores de um caderno: cada cartão tem a cor da
 * disciplina (a mesma em todas as abas), o próximo teste numa linha e um
 * toque abre o estudo dessa disciplina.
 */
export default function SubjectsView({
  subjects,
  conversations,
  tasks,
  go,
  onStudy,
  onMarkTest,
  year,
  onSaveSubjects,
}: {
  subjects: string[];
  conversations: Conversation[];
  tasks: Task[];
  go: (v: View) => void;
  /** Abre a última conversa da disciplina (ou começa uma). */
  onStudy: (subject: string) => void;
  /** Abre o Calendário com o formulário de teste já nesta disciplina. */
  onMarkTest: (subject: string) => void;
  /** Ano escolar, para sugerir as disciplinas certas. */
  year: string;
  onSaveSubjects: (subjects: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  // Editar aqui mesmo, com toques (sem ir ao Perfil nem escrever vírgulas).
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string[]>(subjects);
  function startEditing() {
    setDraft(subjects);
    setEditing(true);
  }
  const showSearch = subjects.length >= SEARCH_FROM;

  const cards = useMemo(() => {
    const entries = subjects.map((subject) => {
      return {
        subject,
        tone: subjectTone(subject, subjects),
        // Um teste ou exame tem prioridade sobre uma tarefa normal da mesma
        // disciplina, mesmo que a tarefa seja mais cedo.
        proof: nextTaskFor(tasks.filter(isAssessment), subject) || nextTaskFor(tasks, subject),
        // A mesma conversa que onStudy abre (Home.startStudy).
        hasConversation: conversationCount(studyConversationFor(conversations, subject)) > 0,
      };
    });
    const ordered = sortByNextProof(entries.map((entry) => ({ s: entry.subject, proof: entry.proof }))).map(
      ({ s }) => entries.find((entry) => entry.subject === s)!,
    );
    const needle = showSearch ? query.trim().toLocaleLowerCase("en-US") : "";
    return needle ? ordered.filter((entry) => entry.subject.toLocaleLowerCase("en-US").includes(needle)) : ordered;
  }, [subjects, conversations, tasks, query, showSearch]);

  return (
    <>
      <PageHeader
        title="Subjects"
        desc="The next test and conversations for each subject."
        action={
          <button
            className="secondary"
            onClick={() => (editing ? setEditing(false) : startEditing())}
            aria-expanded={editing}
            aria-controls="subjects-editor"
          >
            <Settings2 size={18} /> {editing ? "Close" : "Edit subjects"}
          </button>
        }
      />

      {editing && (
        <section id="subjects-editor" className="panel subjects-editor" aria-label="Choose subjects">
          <SubjectPicker value={draft} onChange={setDraft} year={year} legend="Tap your subjects" />
          <div className="subjects-editor-actions">
            <button
              type="button"
              className="primary"
              onClick={() => {
                onSaveSubjects(draft);
                setEditing(false);
              }}
            >
              Save subjects
            </button>
            <button type="button" className="secondary" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </section>
      )}

      {showSearch && (
        <div className="subjects-toolbar">
          <label className="subjects-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search subjects…"
              aria-label="Search subjects"
            />
          </label>
        </div>
      )}

      {cards.length > 0 && (
        <ul className="subject-tabs" role="list" aria-label="Your subjects">
          {cards.map(({ subject, tone, proof, hasConversation }, index) => {
            const dueTone = proof ? taskDueTone(proof) : "";
            const titleId = `subject-tab-${index}`;
            const cta = hasConversation ? "Continue conversation" : "Start studying";
            return (
              <li key={subject}>
                <article className="subject-tab" data-tone={tone ?? undefined} aria-labelledby={titleId}>
                  <h2 id={titleId} className="subject-tab-name">
                    {subject}
                  </h2>
                  {proof && (
                    <p className={`subject-tab-next${dueTone ? ` is-${dueTone}` : ""}`}>
                      <span className="subject-tab-when">
                        <strong>{proofLabel(proof, dueTone === "overdue")}</strong>
                        {hasDueInfo(proof) && (
                          <>
                            {" · "}
                            <span className="subject-tab-date">{dueLabel(proof)}</span>
                          </>
                        )}
                      </span>
                      <span className="subject-tab-title">{proof.title}</span>
                    </p>
                  )}
                  {/* O botão principal cobre o cartão todo (sem botões dentro de botões). */}
                  <button
                    type="button"
                    className="subject-tab-cta"
                    onClick={() => onStudy(subject)}
                    aria-label={`${cta}: ${subject}`}
                  >
                    {cta} <ArrowRight size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn subject-tab-test"
                    onClick={() => onMarkTest(subject)}
                    aria-label={`Add a test for ${subject}`}
                    title={`Add a test for ${subject}`}
                  >
                    <CalendarPlus size={20} aria-hidden="true" />
                  </button>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {subjects.length > 0 && cards.length === 0 && (
        <div className="panel empty">No subjects match your search.</div>
      )}

      {subjects.length === 0 && !editing && (
        <div className="panel empty subjects-empty">
          <p>You have no subjects yet. Pick them and each one gets its own tab here.</p>
          <button className="primary" onClick={startEditing}>
            Choose subjects
          </button>
        </div>
      )}
    </>
  );
}
