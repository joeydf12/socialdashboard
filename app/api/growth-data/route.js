import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function GET() {
  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }

  const { data, error } = await supabase
    .from("follower_snapshots")
    .select("platform, followers, captured_at")
    .order("captured_at", { ascending: false })
    .limit(1000);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 502 });
  }

  // One row per date, one column per platform — matches what the growth
  // chart expects.
  const byDate = {};
  (data || []).forEach((row) => {
    if (!byDate[row.captured_at]) byDate[row.captured_at] = { date: row.captured_at };
    byDate[row.captured_at][row.platform] = row.followers;
  });

  const history = Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));

  return NextResponse.json({ history });
}
