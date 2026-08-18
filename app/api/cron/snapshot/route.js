import { NextResponse } from "next/server";
import { getMetaEnv, fetchFollowerCounts } from "@/lib/meta";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

// Triggered daily by Vercel Cron (see vercel.json). Vercel automatically
// sends "Authorization: Bearer $CRON_SECRET" when that env var is set, so we
// verify it here to stop anyone else from calling this endpoint.
export const dynamic = "force-dynamic";

export async function GET(request) {
  const authHeader = request.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let env;
  try {
    env = getMetaEnv();
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }

  try {
    const counts = await fetchFollowerCounts(env.FB_PAGE_ID, env.IG_BUSINESS_ID, env.FB_ACCESS_TOKEN);
    const today = new Date().toISOString().slice(0, 10);

    const rows = [
      { platform: "facebook", followers: counts.facebook, captured_at: today },
      { platform: "instagram", followers: counts.instagram, captured_at: today },
    ].filter((r) => r.followers != null);

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("follower_snapshots")
      .upsert(rows, { onConflict: "platform,captured_at" });

    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true, date: today, rows });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Onbekende fout bij het opslaan van de snapshot." },
      { status: 502 }
    );
  }
}
