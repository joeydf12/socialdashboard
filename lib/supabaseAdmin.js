import { createClient } from "@supabase/supabase-js";

// Server-only: uses the service_role key, which bypasses row-level security.
// Never import this from a "use client" component.
export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Ontbrekende NEXT_PUBLIC_SUPABASE_URL of SUPABASE_SERVICE_ROLE_KEY environment variable.");
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false },
    // Next.js caches fetch responses by default, which froze the numbers at
    // whatever the first request after a deploy returned.
    global: { fetch: (url, options) => fetch(url, { ...options, cache: "no-store" }) },
    // follower_snapshots lives in the "socialmedia" schema, not "public".
    db: { schema: "socialmedia" },
  });
}
