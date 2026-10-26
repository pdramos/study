import { readFileSync, writeFileSync } from "node:fs";

const path = "app/page.tsx";
const lines = readFileSync(path, "utf8").split("\n");

// Remove a linha do import type do Supabase que ficou antes de "use client" (CRLF-safe).
const supabaseImport = lines.findIndex((l) => l.includes('from "@supabase/supabase-js"'));
if (supabaseImport !== -1) lines.splice(supabaseImport, 1);

// Repõe o "use client" como primeira linha.
const useClient = lines.findIndex((l) => l.trim() === '"use client";');
if (useClient === -1) lines.unshift('"use client";', "");
else lines.splice(useClient, 1);

// Remove ícones não utilizados da lista de imports do lucide.
const unused = [
  "Activity",
  "ArrowDownRight",
  "ArrowUpRight",
  "Atom",
  "CheckCircle2",
  "Command",
  "GraduationCap",
  "Hash",
  "Home as HomeIcon",
  "Info",
  "SquareCheckBig",
  "Target",
  "TrendingUp",
  "Users",
];

const start = lines.findIndex((l) => l.includes("from \"lucide-react\""));
let end = start;
while (end >= 0 && lines[end].trim() !== "} from \"lucide-react\";") end--;

const kept = lines.slice(0, end + 1).filter((line) => {
  const name = line.trim().replace(/,$/, "");
  return !unused.includes(name);
});
const rest = lines.slice(end + 1);

writeFileSync(path, [...kept, ...rest].join("\n"), "utf8");
console.log("limpeza concluída");
