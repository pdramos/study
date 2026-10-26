import { readFileSync, writeFileSync } from "node:fs";

/** Substitui o primeiro bloco de imports de UI (react + lucide + libs) por um bloco organizado. */
function replaceImports(path, remove, replacement) {
  const src = readFileSync(path, "utf8");
  const lines = src.split("\n");
  const head = lines.findIndex((l) => l.trim() === '"use client";');
  const bodyStart = lines.findIndex((l, i) => i > head && l.trim() !== "" && !l.startsWith("import"));
  const top = lines.slice(0, bodyStart - 1);
  const body = lines.slice(bodyStart - 1);
  const kept = top.filter((line) => !remove.some((needle) => line.includes(needle)));
  writeFileSync(path, [...kept, ...replacement, ...body].join("\n"), "utf8");
}

replaceImports(
  "components/Home.tsx",
  ['import type { AuthNotice }', 'import AuthOrLanding from "./views/AuthOrLanding"'],
  [
    'import { useCallback, useEffect, useRef, useState } from "react";',
    'import type { User as SupabaseUser } from "@supabase/supabase-js";',
    'import { Bell, Check, LoaderCircle, LogOut, Menu, Moon, MoreHorizontal, Plus, Sparkles, Sun, X, ArrowRight } from "lucide-react";',
    'import { createClient } from "@/lib/supabase/client";',
    'import { accountStateFromCloud } from "@/lib/account-state.mjs";',
    'import { selectConversationContext } from "@/lib/study-prompt.mjs";',
    'import { cvHasContent, formatCvText } from "@/lib/cv.mjs";',
    'import {',
    '  conversationFor,',
    '  migrateChatsToConversations,',
    '  newConversation,',
    '  sortConversations,',
    '} from "@/lib/chat-sessions.mjs";',
    'import type { AuthNotice, Conversation, SavedState, User, View } from "@/lib/app-types";',
    'import { emptyState, freeLimits, SCHOOL_YEARS } from "@/lib/app-types";',
    'import { authMessage } from "@/lib/auth-messages";',
    'import { dayKey } from "@/lib/date-utils";',
    'import { Brand } from "@/components/Brand";',
    'import { NavButton } from "@/components/NavButton";',
    'import { mobileDrawerGroups, mobileTabs, navGroups, navigation } from "@/components/navigation";',
    'import AuthOrLanding from "@/components/views/AuthOrLanding";',
    'import Dashboard from "@/components/views/Dashboard";',
    'import ChatView from "@/components/views/ChatView";',
    'import SubjectsView from "@/components/views/SubjectsView";',
    'import CalendarView from "@/components/views/CalendarView";',
    'import TasksView from "@/components/views/TasksView";',
    'import SummariesView from "@/components/views/SummariesView";',
    'import CareerView from "@/components/views/CareerView";',
    'import PremiumView from "@/components/views/PremiumView";',
    'import SettingsView from "@/components/views/SettingsView";',
    'import PomodoroView from "@/components/views/PomodoroView";',
  ],
);

console.log("imports do Home organizados");
