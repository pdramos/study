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
          "Enter text with at least 40 characters (maximum 18,000).",
      },
      { status: 400 },
    );
  }

  const ai = getAiConfig();
  if (!ai) {
    return NextResponse.json(
      {
        error:
          "The real AI is not configured on this server yet. No fake summary will be created.",
      },
      { status: 503 },
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "Online accounts are not configured on this server yet.",
      },
      { status: 503 },
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json(
      { error: "Sign in to create summaries." },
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
          error: "Summaries are unavailable right now. Please try again later.",
        },
        { status: 503 },
      );
    }
    const isGuest = user.is_anonymous === true;
    const limit = getPlanLimits(isGuest ? "guest" : plan).summariesPerMonth;
    if (limit === null) {
      return NextResponse.json(
        { error: "Could not verify your plan limit." },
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
          error: "Could not verify the monthly limit. Please try again.",
        },
        { status: 503 },
      );
    }
    if (!ok) {
      return NextResponse.json(
        {
          error: isGuest
            ? `Guest sessions get ${limit} summaries per month. Create a free account for more.`
            : "You have reached the monthly summary limit on the Free plan. Premium has no such limit.",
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
            "The AI did not produce a summary. Try again with more complete notes.",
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
      { error: "Could not create the summary right now." },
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
