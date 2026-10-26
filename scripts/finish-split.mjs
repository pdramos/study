import { readFileSync, writeFileSync } from "node:fs";

// --- StudyBars: vive com o Dashboard, não com o chat --------------------
const chatPath = "components/views/ChatView.tsx";
let chat = readFileSync(chatPath, "utf8").split("\n");
const barsStart = chat.findIndex((l) => l.startsWith("function StudyBars("));
const chatStart = chat.findIndex((l) => l.startsWith("function ChatView("));
if (barsStart === -1 || chatStart === -1) throw new Error("StudyBars/ChatView não encontrados");
const barsBlock = chat.slice(barsStart, chatStart);
chat = chat.slice(0, barsStart).concat(chat.slice(chatStart));
writeFileSync(chatPath, chat.join("\n"), "utf8");

const dashPath = "components/views/Dashboard.tsx";
let dash = readFileSync(dashPath, "utf8").split("\n");
// Junta ao fim do ficheiro do dashboard.
dash = dash.concat(barsBlock);
writeFileSync(dashPath, dash.join("\n"), "utf8");

// --- Cada vista passa a exportar o seu componente -----------------------
import { readdirSync } from "node:fs";
const views = readdirSync("components/views").filter((f) => f.endsWith(".tsx"));
for (const file of views) {
  const full = `components/views/${file}`;
  const name = file.replace(".tsx", "");
  let src = readFileSync(full, "utf8");
  src = src.replace(new RegExp(`^function ${name}\\(`, "m"), `export default function ${name}(`);
  writeFileSync(full, src, "utf8");
}

// Home também é exportado por omissão.
const homePath = "components/Home.tsx";
let home = readFileSync(homePath, "utf8");
home = home.replace("^export default function Home()", "export default function Home()");
writeFileSync(homePath, home, "utf8");

console.log("StudyBars movido; vistas exportadas como default");
