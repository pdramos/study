import { readFileSync, writeFileSync } from "node:fs";
const path = "app/page.tsx";
let s = readFileSync(path, "utf8");
s = s.replace('import { useCallback, useEffect, useMemo, useRef, useState } from "react";\n',
  'import { useCallback, useEffect, useMemo, useRef, useState } from "react";\nimport type { User as SupabaseUser } from "@supabase/supabase-js";\n');
s = s.replace("  LoaderCircle,\n  LogOut,", "  LoaderCircle,\n  LogOut,\n  Target,\n  Users,");
writeFileSync(path, s, "utf8");
console.log("imports repostos");
