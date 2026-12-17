import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPlanLimits } from "@/lib/plans.mjs";

export async function GET() {
  const supabase = await createClient();
  if (!supabase)
    return NextResponse.json(
      {
        error:
          "Usage limits are unavailable without a configured online account.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const { data: profile } = await supabase
    .from("profiles")
    .select("plan,subscription_status")
    .eq("id", user.id)
    .maybeSingle();
  const plan =
    profile?.plan === "premium" &&
    ["active", "trialing"].includes(profile.subscription_status || "")
      ? "premium"
      : "free";
  const day = new Date().toISOString().slice(0, 10);
  const month = `${day.slice(0, 7)}-01`;
  const [{ data: daily }, { data: monthly }] = await Promise.all([
    supabase
      .from("ai_usage")
      .select("questions")
      .eq("user_id", user.id)
      .eq("usage_date", day)
      .maybeSingle(),
    supabase
      .from("summary_usage")
      .select("summaries")
      .eq("user_id", user.id)
      .eq("month_start", month)
      .maybeSingle(),
  ]);
  const limits = getPlanLimits(
    plan === "free" && user.is_anonymous === true ? "guest" : plan,
  );
  return NextResponse.json(
    {
      plan,
      questions: daily?.questions ?? 0,
      questionLimit: limits.questionsPerDay,
      summaries: monthly?.summaries ?? 0,
      summaryLimit: limits.summariesPerMonth,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
