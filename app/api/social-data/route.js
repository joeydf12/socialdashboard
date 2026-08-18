import { NextResponse } from "next/server";
import { getMetaEnv, fetchFacebookData, fetchInstagramData } from "@/lib/meta";

// Server-only: this file never ships to the browser, so it's safe to read
// FB_ACCESS_TOKEN etc. here. Never prefix these with NEXT_PUBLIC_.
export const dynamic = "force-dynamic";

export async function GET() {
  let env;
  try {
    env = getMetaEnv();
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }

  try {
    const [facebook, instagram] = await Promise.all([
      fetchFacebookData(env.FB_PAGE_ID, env.FB_ACCESS_TOKEN),
      fetchInstagramData(env.IG_BUSINESS_ID, env.FB_ACCESS_TOKEN),
    ]);

    return NextResponse.json({
      facebook,
      instagram,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Onbekende fout bij het ophalen van Meta-data." },
      { status: 502 }
    );
  }
}
