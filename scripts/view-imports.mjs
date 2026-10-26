import { readFileSync, writeFileSync } from "node:fs";

/** Acrescenta imports a um ficheiro, logo depois da linha "use client". */
function addImports(file, imports) {
  const source = readFileSync(file, "utf8");
  const lines = source.split("\n");
  const index = lines.findIndex((line) => line.trim() === '"use client";');
  const at = index === -1 ? 0 : index + 1;
  const block = at === 0 ? imports : ["", ...imports];
  lines.splice(at, 0, ...block);
  writeFileSync(file, lines.join("\n"), "utf8");
}

addImports("components/views/ChatView.tsx", [
  'import { useEffect, useRef, useState } from "react";',
  'import { Check, ChevronDown, LoaderCircle, NotebookPen, Plus, Send, Sparkles, X, Zap } from "lucide-react";',
  'import type { ChatLine, Conversation } from "@/lib/app-types";',
  'import { CHAT_SUGGESTIONS } from "@/lib/copy";',
  'import { conversationCount, conversationPreview, conversationTitle, sortConversations } from "@/lib/chat-sessions.mjs";',
]);

addImports("components/views/SubjectsView.tsx", [
  'import { BookOpen, CalendarDays, ChevronRight, MessageCircle, Plus, Settings2 } from "lucide-react";',
  'import { subjectColors, type Conversation, type Task, type View } from "@/lib/app-types";',
  'import { conversationCount, conversationPreview, conversationTitle, sortConversations } from "@/lib/chat-sessions.mjs";',
  'import { dueLabel, nextTaskFor, sortByNextProof, taskDueTone } from "@/lib/date-utils";',
]);

addImports("components/views/CalendarView.tsx", [
  'import { useMemo, useState } from "react";',
  'import { ChevronLeft, ChevronRight, Clock3 } from "lucide-react";',
  'import type { SavedState } from "@/lib/app-types";',
  'import { dayKey, dueClass, dueLabel, formatDueDisplay, orderedTasks, taskDateKey } from "@/lib/date-utils";',
]);

addImports("components/views/TasksView.tsx", [
  'import { useState } from "react";',
  'import { Check, Clock3, Plus, X } from "lucide-react";',
  'import type { Task } from "@/lib/app-types";',
  'import { dayKey, daysBetweenKeys, dueClass, dueLabel, orderedTasks, taskDateKey } from "@/lib/date-utils";',
]);

addImports("components/views/SummariesView.tsx", [
  'import { FileText, LoaderCircle, WandSparkles, Zap } from "lucide-react";',
  'import { SCHOOL_YEARS } from "@/lib/app-types";',
]);

addImports("components/views/CareerView.tsx", [
  'import { BriefcaseBusiness, FileText, Sparkles, WandSparkles } from "lucide-react";',
  'import type { CvProfile } from "@/lib/app-types";',
]);

addImports("components/views/SettingsView.tsx", [
  'import { useState } from "react";',
  'import { FileText, ShieldCheck, Zap } from "lucide-react";',
  'import { SCHOOL_YEARS, type SavedState, type User } from "@/lib/app-types";',
]);

addImports("components/views/PremiumView.tsx", [
  'import { ShieldCheck, Sparkles, Zap } from "lucide-react";',
  'import { freeLimits } from "@/lib/app-types";',
]);

addImports("components/views/PomodoroView.tsx", [
  'import { useEffect, useRef, useState } from "react";',
  'import { ArrowRight, Lightbulb } from "lucide-react";',
  'import { secondsUntil } from "@/lib/timer.mjs";',
  'import { dayKey } from "@/lib/date-utils";',
]);

console.log("imports acrescentados");
