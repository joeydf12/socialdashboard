import { getMetaEnv, fetchAll } from "@/lib/meta";
import { saveFollowers, savePosts, saveState } from "@/lib/store";

// Fetch from Meta, then store. Storage problems become warnings: fresh data
// that could not be saved is still worth showing.
export async function syncNow() {
  const { accounts, posts, warnings } = await fetchAll(getMetaEnv());
  const result = { accounts, posts, warnings, syncedAt: new Date().toISOString(), stored: true };
  try {
    await saveFollowers(accounts);
    result.posts = await savePosts(posts);
    result.syncedAt = await saveState(accounts, warnings);
  } catch (err) {
    result.stored = false;
    result.warnings = [...warnings, `Opslaan lukt niet: ${err.message}`];
  }
  return result;
}
