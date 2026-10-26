import { readFileSync, writeFileSync } from "node:fs";
const path = "components/views/SettingsView.tsx";
let s = readFileSync(path, "utf8");
s = s.replace(`              {[
                "7.º ano",
                "8.º ano",
                "9.º ano",
                "10.º ano",
                "11.º ano",
                "12.º ano",
                "Ensino superior",
              ].map((v) => (`, `              {SCHOOL_YEARS.map((v) => (`);
writeFileSync(path, s, "utf8");

const sp = "components/views/SummariesView.tsx";
let t = readFileSync(sp, "utf8");
t = t.replace(`                {[
                  "7.º ano",
                  "8.º ano",
                  "9.º ano",
                  "10.º ano",
                  "11.º ano",
                  "12.º ano",
                  "Ensino superior",
                ].map((s) => (`, `                {SCHOOL_YEARS.map((s) => (`);
writeFileSync(sp, t, "utf8");
console.log("anos escolares centralizados");
