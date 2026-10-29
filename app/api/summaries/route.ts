import { NextResponse } from "next/server";
import { z } from "zod";
import { getAiConfig } from "@/lib/ai";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanLimits } from "@/lib/plans.mjs";
import { buildSummarySystemPrompt } from "@/lib/study-prompt.mjs";
import { normalizeStudyAnswer } from "@/lib/answer-format.mjs";

const schema = z.object({
  text: z.string().min(40).max(18000),
  year: z.string().max(30).optional(),
  subject: z.string().max(50).optional(),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Introduz um texto com pelo menos 40 caracteres (máximo de 18 000).",
      },
      { status: 400 },
    );
  }

  const ai = getAiConfig();
  if (!ai) {
    return NextResponse.json(
      {
        error:
          "A IA real ainda não está configurada neste servidor. Não será criado um resumo fictício.",
      },
      { status: 503 },
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "As contas online ainda não estão configuradas neste servidor.",
      },
      { status: 503 },
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json(
      { error: "Inicia sessão para criar resumos." },
      { status: 401 },
    );

  const { data: profile } = await supabase
    .from("profiles")
    .select("plan,subscription_status")
    .eq("id", user.id)
    .maybeSingle();
  const plan =
    profile?.plan === "premium" &&
    ["active", "trialing"].includes(profile.subscription_status ?? "")
      ? "premium"
      : "free";

  if (plan !== "premium") {
    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json(
        {
          error: "Os resumos estão indisponíveis neste momento. Tenta mais tarde.",
        },
        { status: 503 },
      );
    }
    const limit = getPlanLimits(plan).summariesPerMonth;
    if (limit === null) {
      return NextResponse.json(
        { error: "Não foi possível confirmar o limite do plano." },
        { status: 503 },
      );
    }
    const { data: ok, error: quotaError } = await admin.rpc(
      "consume_summary_quota",
      {
        p_user_id: user.id,
        p_limit: limit,
      },
    );
    if (quotaError) {
      return NextResponse.json(
        {
          error: "Não foi possível confirmar o limite mensal. Tenta novamente.",
        },
        { status: 503 },
      );
    }
    if (!ok) {
      return NextResponse.json(
        {
          error:
            "Atingiste o limite mensal de resumos do plano Free. O Premium não tem este limite.",
        },
        { status: 429 },
      );
    }
  }

  try {
    const result = await ai.client.chat.completions.create({
      model: ai.model,
      messages: [
        { role: "system", content: buildSummarySystemPrompt(parsed.data) },
        { role: "user", content: parsed.data.text },
      ],
      max_completion_tokens: 2200,
      temperature: 0.2,
    });
    const summary = normalizeStudyAnswer(result.choices[0]?.message?.content);
    if (!summary) {
      await refundSummary(plan, user.id);
      return NextResponse.json(
        {
          error:
            "A IA não produziu um resumo. Tenta novamente com apontamentos mais completos.",
        },
        { status: 502 },
      );
    }
    return NextResponse.json(
      { summary, mode: "live" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("StudyAI summary error", error);
    await refundSummary(plan, user.id);
    return NextResponse.json(
      { error: "Não foi possível criar o resumo agora." },
      { status: 502 },
    );
  }
}

async function refundSummary(plan: string, userId: string) {
  if (plan === "premium") return;
  const admin = createAdminClient();
  if (!admin) return;
  const { error } = await admin.rpc("refund_summary_quota", { p_user_id: userId });
  if (error) console.error("StudyAI refund_summary_quota", error.message);
}
