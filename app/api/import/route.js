import { NextResponse } from "next/server";
import { postsFromCsv } from "@/lib/csv";
import { savePosts } from "@/lib/store";

export const dynamic = "force-dynamic";

// The file is parsed again here, so the browser can't write arbitrary rows.
export async function POST(request) {
  let parsed;
  try {
    parsed = postsFromCsv(await request.text());
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
  try {
    await savePosts(parsed.posts);
    return NextResponse.json({ imported: parsed.posts.length, skipped: parsed.skipped });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 });
  }
}
