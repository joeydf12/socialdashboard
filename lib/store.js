import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { mergePosts } from "@/lib/posts";

// Supabase returns at most 1000 rows per request; that is years of club posts.
const MAX_POSTS = 1000;

function check({ data, error }) {
  if (!error) return data;
  const missing = ["42P01", "PGRST205", "PGRST106"].includes(error.code);
  throw new Error(missing
    ? "De tabellen voor posts bestaan nog niet in Supabase. Voer supabase/schema.sql uit."
    : error.message);
}

export async function readPosts() {
  return check(await getSupabaseAdmin().from("posts").select("*").order("created_at", { ascending: false }).limit(MAX_POSTS));
}

export async function readState() {
  return check(await getSupabaseAdmin().from("sync_state").select("*").eq("id", 1).maybeSingle());
}

export async function savePosts(incoming) {
  const merged = mergePosts(await readPosts(), incoming);
  const ids = new Set(incoming.map((p) => p.id));
  const now = new Date().toISOString();
  const rows = merged.filter((p) => ids.has(p.id)).map((p) => ({ ...p, updated_at: now }));
  if (rows.length) check(await getSupabaseAdmin().from("posts").upsert(rows, { onConflict: "id" }));
  return merged;
}

export async function saveState(accounts, warnings) {
  const synced_at = new Date().toISOString();
  check(await getSupabaseAdmin().from("sync_state").upsert({ id: 1, synced_at, accounts, warnings }));
  return synced_at;
}

export async function saveFollowers(accounts) {
  const captured_at = new Date().toISOString().slice(0, 10);
  const rows = Object.entries(accounts)
    .filter(([, a]) => a.followers != null)
    .map(([platform, a]) => ({ platform, followers: a.followers, captured_at }));
  if (rows.length) check(await getSupabaseAdmin().from("follower_snapshots").upsert(rows, { onConflict: "platform,captured_at" }));
  return rows;
}
