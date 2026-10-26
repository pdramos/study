import { readFileSync, writeFileSync } from "node:fs";

const path = "app/page.tsx";
let s = readFileSync(path, "utf8");

s = s.replace('import { getPlanLimits } from "@/lib/plans.mjs";\n', "");
s = s.replace('import type { User as SupabaseUser } from "@supabase/supabase-js";\n', "");
s = 'import type { User as SupabaseUser } from "@supabase/supabase-js";\n' + s;
// remove a importação da marca/nav que passaram para components (as antigas ficam no fim do ficheiro)
writeFileSync(path, s, "utf8");
console.log("ok");
