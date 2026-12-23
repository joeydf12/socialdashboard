import { NextResponse } from "next/server";
import { diagnose, getMetaEnv } from "@/lib/meta";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { readState } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const checks = [];
  try {
    checks.push(...(await diagnose(getMetaEnv())));
  } catch (err) {
    checks.push({ label: "Koppeling met Meta", ok: false, detail: err.message, fix: "Zet de ontbrekende waarden in Vercel en deploy opnieuw." });
  }

  try {
    const state = await readState();
    checks.push({ label: "Opslag van posts", ok: true, detail: state ? "In orde" : "Klaar voor gebruik, nog niets opgeslagen" });
  } catch (err) {
    checks.push({ label: "Opslag van posts", ok: false, detail: err.message, fix: "Zonder opslag bouwt het dashboard geen geschiedenis op." });
  }

  let last = null;
  try {
    const { data } = await getSupabaseAdmin().from("follower_snapshots").select("captured_at").order("captured_at", { ascending: false }).limit(1);
    last = data?.[0]?.captured_at || null;
  } catch {
    // Already reported by the storage check.
  }
  const recent = last && Date.now() - Date.parse(last) < 2 * 864e5;
  checks.push({
    label: "Dagelijkse meting",
    ok: Boolean(process.env.CRON_SECRET && recent),
    detail: `${last ? `Laatste meting: ${last}` : "Nog nooit gemeten"}${process.env.CRON_SECRET ? "" : ". CRON_SECRET ontbreekt in Vercel"}`,
    fix: process.env.CRON_SECRET ? "Druk op Ververs. Morgen hoort hier een nieuwe datum te staan." : "Zet CRON_SECRET in Vercel op een zelfbedachte lange tekst en deploy opnieuw.",
  });
  return NextResponse.json({ checks });
}
