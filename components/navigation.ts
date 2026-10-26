"use client";

import {
  Activity,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  FileText,
  Home as HomeIcon,
  ListChecks,
  Settings2,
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
};

/** Estrutura da navegação lateral e do menu móvel. */
export const navigation: NavItem[] = [
  { id: "overview", label: "Hoje", icon: HomeIcon, group: "Início" },
  { id: "chat", label: "Assistente", icon: Sparkles, group: "Estudar" },
  { id: "subjects", label: "Disciplinas", icon: BookOpen, group: "Estudar" },
  { id: "summaries", label: "Resumos", icon: FileText, group: "Estudar" },
  { id: "tasks", label: "Tarefas", icon: ListChecks, group: "Organizar" },
  {
    id: "calendar",
    label: "Calendário",
    icon: CalendarDays,
    group: "Organizar",
  },
  { id: "pomodoro", label: "Pomodoro", icon: Timer, group: "Organizar" },
  {
    id: "career",
    label: "Currículo",
    icon: BriefcaseBusiness,
    group: "Mais",
  },
  { id: "premium", label: "Premium", icon: Zap, group: "Mais" },
  { id: "settings", label: "Perfil", icon: Settings2, group: "Mais" },
];

export const navGroups = ["Início", "Estudar", "Organizar", "Mais"];

export const mobileDrawerGroups = ["Estudar", "Organizar", "Mais"];

export const mobileTabs: View[] = ["overview", "chat", "tasks"];
