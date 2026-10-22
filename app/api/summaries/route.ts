import { NextResponse } from "next/server";
import { z } from "zod";
import { getAiConfig } from "@/lib/ai";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanLimits } from "@/lib/plans.mjs";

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
          error: "Configura a chave privada Supabase para proteger os limites.",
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
        {
          role: "system",
          content: `Cria um resumo de estudo rigoroso, claro e adequado a um aluno do ${parsed.data.year || "secundário"} ano, em português europeu, para ${parsed.data.subject || "a disciplina indicada"}. Organiza em: ideia principal, conceitos-chave e 3 perguntas de revisão. Não inventes factos.`,
        },
        { role: "user", content: parsed.data.text },
      ],
      max_tokens: 1200,
    });
    return NextResponse.json({
      summary:
        result.choices[0]?.message?.content ||
        "Não foi possível gerar o resumo.",
      mode: "live",
    });
  } catch (error) {
    console.error("StudyAI summary error", error);
    return NextResponse.json(
      { error: "Não foi possível criar o resumo agora." },
      { status: 502 },
    );
  }
}
