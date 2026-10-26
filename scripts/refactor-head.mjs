import { readFileSync, writeFileSync } from "node:fs";

const path = "app/page.tsx";
const source = readFileSync(path, "utf8");
const lines = source.split("\n");

// 1-based, inclusive
const HEAD_START = 66;
const HEAD_END = 396;

const head = lines.slice(0, HEAD_START - 1);
const tail = lines.slice(HEAD_END);

const newHead = `import type {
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
} from "@/components/navigation";`.split("\n");

writeFileSync(path, [...head, ...newHead, "", ...tail].join("\n"), "utf8");
console.log("head replaced; new line count:", lines.length - (HEAD_END - HEAD_START + 1) + newHead.length + 1);
