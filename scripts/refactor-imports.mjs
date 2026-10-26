import { readFileSync, writeFileSync } from "node:fs";

const path = "app/page.tsx";
let source = readFileSync(path, "utf8");

const startMarker = 'import type { User as SupabaseUser } from "@supabase/supabase-js";';
const start = source.indexOf(startMarker);
if (start === -1) throw new Error("marcador inicial não encontrado");

const endMarker = "export default function Home() {";
const end = source.indexOf(endMarker);
if (end === -1) throw new Error("Home não encontrada");

// Mantém as importações já existentes (do topo até antes do marcador) e
// injeta o bloco novo imediatamente antes de Home.
const header = source.slice(0, start);
const newImports = `import type {
  AuthNotice,
  ChatLine,
  Conversation,
  CvProfile,
  RuntimeStatus,
  SavedState,
  Task,
  User,
  View,
} from "@/lib/app-types";
import {
  emptyCvProfile,
  emptyState,
  freeLimits,
  SCHOOL_YEARS,
  subjectColors,
} from "@/lib/app-types";
import { authMessage } from "@/lib/auth-messages";
import { CHAT_SUGGESTIONS } from "@/lib/copy";
import {
  dayKey,
  dueClass,
  dueLabel,
  formatDueDisplay,
  formatFullDate,
  nextTaskFor,
  orderedTasks,
  sortByNextProof,
  taskDateKey,
  taskDueTone,
} from "@/lib/date-utils";
import { Brand } from "@/components/Brand";
import { NavButton } from "@/components/NavButton";
import {
  mobileDrawerGroups,
  mobileTabs,
  navGroups,
  navigation,
} from "@/components/navigation";
import type { User as SupabaseUser } from "@supabase/supabase-js";

`;

// Remove, no header, a importação antiga das chat-sessions (passa a vir de app-types/date-utils).
const chatSessionsImport = /import \{\s*conversationCount,[\s\S]*?\} from "@\/lib\/chat-sessions\.mjs";\n/;
if (chatSessionsImport.test(header)) {
  source = header.replace(chatSessionsImport, "") + newImports + source.slice(end);
} else {
  source = header + newImports + source.slice(end);
}

writeFileSync(path, source, "utf8");
console.log("imports preparados");
