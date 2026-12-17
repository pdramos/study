import { NextResponse } from "next/server";
import { z } from "zod";
import { getAiConfig } from "@/lib/ai";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanLimits } from "@/lib/plans.mjs";
import { buildStudySystemPrompt } from "@/lib/study-prompt.mjs";
import { normalizeStudyAnswer } from "@/lib/answer-format.mjs";
import { buildGuardReply } from "@/lib/answer-guards.mjs";

const schema = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          content: z.string().min(1).max(5000),
        }),
      )
      .min(1)
      .max(30),
    year: z.string().max(30).optional(),
    subject: z.string().max(50).optional(),
  })
  .superRefine((value, context) => {
    if (
      value.messages.reduce(
        (total, message) => total + message.content.length,
        0,
      ) > 18000
    ) {
      context.addIssue({
        code: "custom",
        message: "The conversation exceeds the allowed text limit.",
      });
    }
  });

async function refundQuestion(plan: string, userId: string) {
  if (plan === "premium") return;
  const admin = createAdminClient();
  if (!admin) return;
  const { error } = await admin.rpc("refund_ai_quota", { p_user_id: userId });
  if (error) console.error("StudyAI refund_ai_quota", error.message);
}

async function authorizeAndCount() {
  const supabase = await createClient();
  if (!supabase) {
    return {
      error: "Online accounts are not configured on this server yet.",
      status: 503 as const,
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user)
    return {
      error: "Sign in to use the assistant.",
      status: 401 as const,
    };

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

  // O Premium não consome quota: perguntas e resumos são ilimitados.
  if (plan === "premium") return { plan, userId: user.id };

  const admin = createAdminClient();
  if (!admin) {
    return {
      error:
        "The assistant is unavailable right now. Please try again later.",
      status: 503 as const,
    };
  }

  const isGuest = user.is_anonymous === true;
  const limit = getPlanLimits(isGuest ? "guest" : plan).questionsPerDay;
  if (limit === null)
    return {
      error: "Could not verify your plan limit.",
      status: 503 as const,
    };

  const { data: allowed, error: quotaError } = await admin.rpc(
    "consume_ai_quota",
    {
      p_user_id: user.id,
      p_limit: limit,
    },
  );
  if (quotaError)
    return {
      error: "Could not verify the daily limit. Please try again.",
      status: 503 as const,
    };
  if (!allowed) {
    return {
      error: isGuest
        ? `Guest sessions get ${limit} questions per day. Create a free account for more.`
        : "You have reached today's question limit on the Free plan. Premium has no such limit.",
      status: 429 as const,
    };
  }

  return { plan, userId: user.id };
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request. Check your message and try again." },
      { status: 400 },
    );
  }

  const ai = getAiConfig();
  if (!ai) {
    return NextResponse.json(
      {
        error:
          "The real AI is not configured on this server yet. No demo reply will be shown as an AI reply.",
      },
      { status: 503 },
    );
  }

  const auth = await authorizeAndCount();
  if ("error" in auth)
    return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { messages, year, subject } = parsed.data;
  const guard = buildGuardReply(messages);
  if (guard) {
    // Um aviso automático não é uma resposta da IA, por isso não gasta quota.
    await refundQuestion(auth.plan, auth.userId);
    return NextResponse.json(
      { answer: normalizeStudyAnswer(guard), mode: "guard" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const completion = await ai.client.chat.completions.create({
      model: ai.model,
      messages: [
        { role: "system", content: buildStudySystemPrompt({ year, subject }) },
        ...messages,
      ],
      max_completion_tokens: 2400,
      temperature: 0.2,
    });
    const answer = normalizeStudyAnswer(
      completion.choices[0]?.message?.content,
    );
    if (!answer) {
      await refundQuestion(auth.plan, auth.userId);
      return NextResponse.json(
        { error: "The AI did not produce a reply. Try rephrasing your question." },
        { status: 502 },
      );
    }
    return NextResponse.json(
      { answer, mode: "live" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("StudyAI chat error", error);
    await refundQuestion(auth.plan, auth.userId);
    return NextResponse.json(
      {
        error:
          "The assistant is temporarily unavailable. Please try again in a moment.",
      },
      { status: 502 },
    );
  }
}
