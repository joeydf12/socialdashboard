// Pure helpers shared by server, browser and tests.

export const METRICS = ["reach", "views", "likes", "comments", "shares", "saves", "clicks"];

// A missing number never erases a known one, and API details (exact time,
// thumbnail) win over a CSV import of the same post.
export function mergePosts(existing, incoming) {
  const byId = new Map(existing.map((p) => [p.id, p]));
  for (const post of incoming) {
    const old = byId.get(post.id);
    if (!old) {
      byId.set(post.id, post);
      continue;
    }
    const base = old.source === "api" && post.source === "csv" ? { ...post, ...old } : { ...old, ...post };
    for (const m of METRICS) base[m] = post[m] ?? old[m] ?? null;
    for (const f of ["image", "permalink", "caption"]) base[f] = base[f] || post[f] || old[f] || (f === "caption" ? "" : null);
    byId.set(post.id, base);
  }
  return [...byId.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
}
