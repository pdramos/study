import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local") && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(".env.local");
}

const [email, requestedPlan = "premium"] = process.argv.slice(2);
const plan = requestedPlan.toLowerCase();
if (!email || !["premium", "free"].includes(plan)) {
  console.error("Uso: npm run set-plan -- email@exemplo.pt premium|free");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error(
    "Define NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no .env.local ou no ambiente.",
  );
  process.exit(1);
}

const admin = createClient(url, secret, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let user = null;
for (let page = 1; page <= 100 && !user; page += 1) {
  const { data, error } = await admin.auth.admin.listUsers({
    page,
    perPage: 1000,
  });
  if (error) {
    console.error(`Não foi possível listar utilizadores: ${error.message}`);
    process.exit(1);
  }
  user =
    data.users.find(
      (candidate) =>
        candidate.email?.toLowerCase() === email.trim().toLowerCase(),
    ) || null;
  if (data.users.length < 1000) break;
}

if (!user) {
  console.error(`Não encontrei nenhuma conta com o email ${email}.`);
  process.exit(1);
}

const { data: updated, error } = await admin
  .from("profiles")
  .update({
    plan,
    subscription_status: plan === "premium" ? "active" : "inactive",
    updated_at: new Date().toISOString(),
  })
  .eq("id", user.id)
  .select("id")
  .maybeSingle();

if (error) {
  console.error(`Não foi possível atualizar o plano: ${error.message}`);
  process.exit(1);
}
if (!updated) {
  console.error(
    "A conta existe, mas não tem perfil. A migração SQL foi aplicada?",
  );
  process.exit(1);
}

console.log(
  plan === "premium"
    ? `Premium ativado para ${email}. Perguntas e resumos ficam sem limite.`
    : `Conta ${email} reposta no plano Free (10 perguntas/dia, 12 resumos/mês).`,
);
