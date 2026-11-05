"use client";

import {
  Activity,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  FileText,
  Home as HomeIcon,
  Sparkles,
  Timer,
  Zap,
} from "lucide-react";
import type { View } from "@/lib/app-types";

export type NavItem = {
  id: View;
  label: string;
  icon: typeof Activity;
  group: string;
  /** Nome curto para a barra inferior em ecrãs muito estreitos (< 340 px). */
  shortLabel?: string;
  /** Vistas que também contam como este destino (ex.: Agenda = Lista, Semana e Mês). */
  matches?: View[];
};

/**
 * Seis destinos e um grupo "Mais" com o Currículo e o plano. O Perfil abre-se
 * pelo avatar (barra de topo, barra lateral e menu).
 */
export const navigation: NavItem[] = [
  { id: "overview", label: "Hoje", icon: HomeIcon, group: "Início" },
  { id: "chat", label: "Assistente", shortLabel: "IA", icon: Sparkles, group: "Estudar" },
  { id: "subjects", label: "Disciplinas", icon: BookOpen, group: "Estudar" },
  { id: "summaries", label: "Resumos", icon: FileText, group: "Estudar" },
  { id: "agenda", label: "Agenda", icon: CalendarDays, group: "Organizar", matches: ["tasks", "calendar"] },
  { id: "pomodoro", label: "Foco", icon: Timer, group: "Organizar" },
  { id: "career", label: "Currículo", icon: BriefcaseBusiness, group: "Mais" },
  { id: "premium", label: "Premium", icon: Zap, group: "Mais" },
];

/** O destino ativo para uma vista (a Agenda cobre Tarefas e Calendário). */
export function isNavActive(item: NavItem, view: View) {
  return item.id === view || Boolean(item.matches?.includes(view));
}

/** Nome da vista para o título do separador do browser. */
export function viewLabel(view: View) {
  if (view === "settings") return "Perfil";
  return navigation.find((item) => isNavActive(item, view))?.label || "Hoje";
}

export const navGroups = ["Início", "Estudar", "Organizar", "Mais"];

/** No telemóvel: quatro separadores e "Mais" com o resto. */
export const mobileTabs: View[] = ["overview", "chat", "agenda", "pomodoro"];

export const mobileDrawerGroups = ["Estudar", "Mais"];
