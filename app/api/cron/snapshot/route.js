import { NextResponse } from "next/server";
import { syncNow } from "@/lib/sync";

// Runs daily through Vercel Cron (vercel.json). Vercel sends
// "Authorization: Bearer $CRON_SECRET" once that variable is set.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { posts, warnings, stored } = await syncNow();
    return NextResponse.json({ ok: stored, posts: posts.length, warnings }, { status: stored ? 200 : 502 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 });
  }
}
