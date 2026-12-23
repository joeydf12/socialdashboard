import { NextResponse } from "next/server";
import { readPosts, readState } from "@/lib/store";
import { syncNow } from "@/lib/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const FRESH_MS = 3 * 60 * 60 * 1000;

// Stored data opens instantly; Meta is only asked when that is over 3 hours
// old or someone presses "Ververs".
export async function GET(request) {
  const refresh = new URL(request.url).searchParams.has("refresh");
  let saved = null;
  try {
    const [posts, state] = await Promise.all([readPosts(), readState()]);
    saved = { posts, accounts: state?.accounts || {}, warnings: state?.warnings || [], syncedAt: state?.synced_at || null, stored: true };
  } catch {
    // No storage: syncNow reports why, next to the live numbers.
  }

  if (!refresh && saved?.syncedAt && Date.now() - Date.parse(saved.syncedAt) < FRESH_MS) {
    return NextResponse.json(saved);
  }
  try {
    return NextResponse.json(await syncNow());
  } catch (err) {
    if (saved) return NextResponse.json({ ...saved, warnings: [`Nieuwe cijfers ophalen lukt niet. ${err.message}`] });
    return NextResponse.json({ error: err.message }, { status: 502 });
  }
}
