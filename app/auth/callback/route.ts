import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNextPath(request.nextUrl.searchParams.get("next"), request.url);
  if (code) {
    const supabase = await createClient();
    if (supabase) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (error || !data.session) {
        return NextResponse.redirect(
          new URL("/?auth=confirm-error", request.url),
        );
      }
      return NextResponse.redirect(new URL(next, request.url));
    }
  }
  return NextResponse.redirect(new URL("/?auth=confirm-error", request.url));
}

// Só aceita caminhos do próprio site. "/\evil.com" passava no teste antigo
// porque o parser de URL trata "\" como "/".
function safeNextPath(value: string | null, base: string) {
  if (!value) return "/";
  try {
    const origin = new URL(base).origin;
    const target = new URL(value, origin);
    if (target.origin !== origin) return "/";
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/";
  }
}
