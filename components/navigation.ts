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
  /** Short name for the bottom bar on very narrow screens (< 340 px). */
  shortLabel?: string;
  /** Views that also count as this destination (e.g. Planner = List, Week and Month). */
  matches?: View[];
};

/**
 * Six destinations and a "More" group with the CV and the plan. The Profile
 * opens from the avatar (top bar, sidebar and menu).
 */
export const navigation: NavItem[] = [
  { id: "overview", label: "Today", icon: HomeIcon, group: "Home" },
  { id: "chat", label: "Assistant", shortLabel: "AI", icon: Sparkles, group: "Study" },
  { id: "subjects", label: "Subjects", icon: BookOpen, group: "Study" },
  { id: "summaries", label: "Summaries", icon: FileText, group: "Study" },
  { id: "agenda", label: "Planner", icon: CalendarDays, group: "Organize", matches: ["tasks", "calendar"] },
  { id: "pomodoro", label: "Focus", icon: Timer, group: "Organize" },
  { id: "career", label: "CV", icon: BriefcaseBusiness, group: "More" },
  { id: "premium", label: "Premium", icon: Zap, group: "More" },
];

/** The active destination for a view (the Planner covers Tasks and Calendar). */
export function isNavActive(item: NavItem, view: View) {
  return item.id === view || Boolean(item.matches?.includes(view));
}

/** View name for the browser tab title. */
export function viewLabel(view: View) {
  if (view === "settings") return "Profile";
  return navigation.find((item) => isNavActive(item, view))?.label || "Today";
}

export const navGroups = ["Home", "Study", "Organize", "More"];

/** On mobile: four tabs and "More" with the rest. */
export const mobileTabs: View[] = ["overview", "chat", "agenda", "pomodoro"];

export const mobileDrawerGroups = ["Study", "More"];
