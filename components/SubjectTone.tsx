"use client";

import { createContext, useContext } from "react";
import { subjectTone } from "@/lib/subjects.mjs";

/**
 * Lista de disciplinas do Perfil, para qualquer componente saber a cor de uma
 * disciplina sem a receber por props (a cor vem da posição nesta lista).
 */
const SubjectsContext = createContext<string[]>([]);

export const SubjectsProvider = SubjectsContext.Provider;

export function useSubjectTone(subject?: string): number | null {
  return subjectTone(subject, useContext(SubjectsContext));
}

/** Ponto com a cor da disciplina (decorativo: o nome está sempre ao lado). */
export function SubjectDot({ subject }: { subject?: string }) {
  const tone = useSubjectTone(subject);
  if (tone === null) return null;
  return <span className="subject-dot" data-tone={tone} aria-hidden="true" />;
}
