import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

mkdirSync("components", { recursive: true });
mkdirSync("components/views", { recursive: true });

const path = "app/page.tsx";
const lines = readFileSync(path, "utf8").split("\n");

function findLine(predicate, from = 0) {
  for (let i = from; i < lines.length; i++) if (predicate(lines[i])) return i;
  throw new Error("linha não encontrada");
}

// --- 1. Home (o componente de topo) -----------------------------------------
const homeStart = findLine((l) => l.startsWith("export default function Home()"));
const homeEnd = findLine((l) => l.startsWith("function AuthOrLanding("), homeStart);
const homeBlock = lines.slice(homeStart, homeEnd);

// --- 2. AuthOrLanding (landing + formulário) -------------------------------
const authEnd = findLine((l) => l.startsWith("function Dashboard("), homeStart);
const authBlock = lines.slice(homeEnd, authEnd);

// --- 3. Vistas -------------------------------------------------------------
const dashEnd = findLine((l) => l.startsWith("function StudyBars("), authEnd);
const dashboardBlock = lines.slice(authEnd, dashEnd);

const chatEnd = findLine((l) => l.startsWith("function SubjectsView("), dashEnd);
const chatBlock = lines.slice(dashEnd, chatEnd);

const subjectsEnd = findLine((l) => l.startsWith("function CalendarView("), chatEnd);
const subjectsBlock = lines.slice(chatEnd, subjectsEnd);

const calendarEnd = findLine((l) => l.startsWith("function TasksView("), subjectsEnd);
const calendarBlock = lines.slice(subjectsEnd, calendarEnd);

const tasksEnd = findLine((l) => l.startsWith("function SummariesView("), calendarEnd);
const tasksBlock = lines.slice(calendarEnd, tasksEnd);

const summariesEnd = findLine((l) => l.startsWith("function CareerView("), tasksEnd);
const summariesBlock = lines.slice(tasksEnd, summariesEnd);

const careerEnd = findLine((l) => l.startsWith("function PremiumView("), summariesEnd);
const careerBlock = lines.slice(summariesEnd, careerEnd);

const premiumEnd = findLine((l) => l.startsWith("function SettingsView("), careerEnd);
const premiumBlock = lines.slice(careerEnd, premiumEnd);

const settingsEnd = findLine((l) => l.startsWith("function PomodoroView("), premiumEnd);
const settingsBlock = lines.slice(premiumEnd, settingsEnd);

const pomodoroBlock = lines.slice(settingsEnd);

function write(file, imports, body) {
  writeFileSync(file, ['"use client";', "", ...imports, "", ...body].join("\n"), "utf8");
}

write("components/Home.tsx", [
  'import type { AuthNotice } from "@/lib/app-types";',
  'import AuthOrLanding from "./views/AuthOrLanding";',
], homeBlock);

write("components/views/AuthOrLanding.tsx", [
  'import { useEffect, useRef, useState } from "react";',
  'import { ArrowRight, LoaderCircle, Menu } from "lucide-react";',
  'import { Brand } from "@/components/Brand";',
  'import type { AuthNotice } from "@/lib/app-types";',
], authBlock);

write("components/views/Dashboard.tsx", [
  'import { ArrowRight, BookOpen, Check, ChevronRight, Clock3, FileText, Sparkles } from "lucide-react";',
  'import { STUDY_SUGGESTION_COPY } from "./_shared";',
], dashboardBlock);

write("components/views/ChatView.tsx", [], chatBlock);
write("components/views/SubjectsView.tsx", [], subjectsBlock);
write("components/views/CalendarView.tsx", [], calendarBlock);
write("components/views/TasksView.tsx", [], tasksBlock);
write("components/views/SummariesView.tsx", [], summariesBlock);
write("components/views/CareerView.tsx", [], careerBlock);
write("components/views/PremiumView.tsx", [], premiumBlock);
write("components/views/SettingsView.tsx", [], settingsBlock);
write("components/views/PomodoroView.tsx", [], pomodoroBlock);

console.log("blocos separados");
