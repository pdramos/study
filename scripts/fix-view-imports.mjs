import { readFileSync, writeFileSync } from "node:fs";

function addImports(path, imports) {
  const lines = readFileSync(path, "utf8").split("\n");
  const index = lines.findIndex((line) => line.trim() === '"use client";');
  lines.splice(index + 1, 0, "", ...imports);
  writeFileSync(path, lines.join("\n"), "utf8");
}

function ensure(path, line, after) {
  const src = readFileSync(path, "utf8");
  if (src.includes(line)) return;
  let next = src.replace(after, `${after}\n${line}`);
  if (next === src) next = `${line}\n${src}`;
  writeFileSync(path, next, "utf8");
}

// Home: tipos e utilitários que ainda faltavam.
ensure("components/Home.tsx", 'import { useMemo } from "react";', 'import { useCallback, useEffect, useRef, useState } from "react";');
writeFileSync(
  "components/Home.tsx",
  readFileSync("components/Home.tsx", "utf8")
    .replace(
      'import { useCallback, useEffect, useRef, useState } from "react";',
      'import { useCallback, useEffect, useMemo, useRef, useState } from "react";',
    )
    .replace(
      'import type { AuthNotice, Conversation, SavedState, User, View } from "@/lib/app-types";',
      'import type {\n  AuthNotice,\n  ChatLine,\n  Conversation,\n  CvProfile,\n  RuntimeStatus,\n  SavedState,\n  Task,\n  User,\n  View,\n} from "@/lib/app-types";',
    )
    .replace(
      'import { emptyState, freeLimits, SCHOOL_YEARS } from "@/lib/app-types";',
      'import { emptyCvProfile, emptyState, freeLimits, SCHOOL_YEARS } from "@/lib/app-types";',
    )
    .replace(
      'import { dayKey } from "@/lib/date-utils";',
      'import { dayKey, formatDueDisplay } from "@/lib/date-utils";',
    ),
  "utf8",
);

addImports("components/views/AuthOrLanding.tsx", [
  'import { ArrowRight, BriefcaseBusiness, Check, ListChecks, LoaderCircle, Menu, ShieldCheck, Sparkles, Target, Users } from "lucide-react";',
  'import { freeLimits, SCHOOL_YEARS } from "@/lib/app-types";',
]);

console.log("imports corrigidos");
