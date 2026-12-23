// Server-only Meta Graph API client. Every read is independent: one missing
// permission or retired metric must never blank the whole dashboard.

import { facebookKey, instagramKey } from "./keys.js";

const VERSION = process.env.META_GRAPH_VERSION || "v25.0";
const BASE = `${process.env.META_GRAPH_BASE || "https://graph.facebook.com"}/${VERSION}`;
const PAGE_SIZE = 50;
const CONCURRENCY = 6;

export class MetaError extends Error {
  constructor(error = {}) {
    super(error.message || "Onbekende fout van Meta");
    this.code = error.code;
    this.subcode = error.error_subcode;
  }
}

// Plain-Dutch explanation of what went wrong and who can fix it.
export function explainMetaError(err) {
  if (err.code === 190) return "De toegangssleutel (token) is verlopen of ongeldig. Maak een nieuwe aan, zie het tabblad Koppeling.";
  if (err.code === 10 || (err.code >= 200 && err.code < 300)) return `De token mist een toestemming (Meta: ${err.message})`;
  if ([4, 17, 32, 613].includes(err.code)) return "Meta laat tijdelijk geen verzoeken meer toe. Probeer het over een uur opnieuw.";
  if (err.name === "TimeoutError") return "Meta reageerde niet op tijd. Probeer het zo opnieuw.";
  return err.message;
}

export function getMetaEnv(env = process.env) {
  const { FB_PAGE_ID, IG_BUSINESS_ID, FB_ACCESS_TOKEN } = env;
  const missing = Object.entries({ FB_PAGE_ID, FB_ACCESS_TOKEN }).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) throw new Error(`Nog niet ingesteld in Vercel: ${missing.join(" en ")}.`);
  return { pageId: FB_PAGE_ID, igId: IG_BUSINESS_ID || null, token: FB_ACCESS_TOKEN };
}

export async function graph(path, params, token) {
  const query = new URLSearchParams({ ...params, access_token: token });
  const res = await fetch(`${BASE}/${path}?${query}`, { cache: "no-store", signal: AbortSignal.timeout(15000) });
  const json = await res.json().catch(() => ({}));
  if (json.error || !res.ok) throw new MetaError(json.error || { message: `Meta gaf status ${res.status}` });
  return json;
}

// Page posts and post insights need a *Page* token. A system-user or user
// token can look its Page token up; a Page token simply returns itself.
export async function getPageToken({ pageId, token }) {
  try {
    const json = await graph(pageId, { fields: "access_token" }, token);
    return json.access_token || token;
  } catch (err) {
    if (err.code === 190) throw err;
    return token;
  }
}

async function mapLimit(items, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  }));
  return out;
}

function readValues(json) {
  const values = {};
  for (const item of json.data || []) {
    const v = item.values?.[0]?.value ?? item.total_value?.value;
    if (typeof v === "number") values[item.name] = v;
  }
  return values;
}

// Meta rejects the entire request when one metric is unknown or unsupported
// for this media type, so on failure each metric is retried on its own.
export async function fetchInsights(id, metrics, token, edge = "insights") {
  const get = async (list) => readValues(await graph(`${id}/${edge}`, { metric: list.join(","), period: "lifetime" }, token));
  try {
    return { values: await get(metrics) };
  } catch (err) {
    if (err.code !== 100) return { values: {}, error: err };
    const parts = await Promise.all(metrics.map((m) => get([m]).catch(() => ({}))));
    return { values: Object.assign({}, ...parts), error: err };
  }
}

const FB_TYPES = { photo: "foto", album: "carrousel", video: "video", video_inline: "video", link: "link", share: "link" };
const FB_FIELDS = "id,message,created_time,full_picture,permalink_url";

async function facebookPosts(pageId, token) {
  // Comment counts can need an extra permission; ask for less when refused.
  const attempts = [
    ",shares,attachments{media_type,target{id}},reactions.limit(0).summary(true),comments.limit(0).summary(true)",
    ",shares,attachments{media_type,target{id}},reactions.limit(0).summary(true)",
    "",
  ];
  let last;
  for (const extra of attempts) {
    try {
      return await graph(`${pageId}/posts`, { fields: FB_FIELDS + extra, limit: PAGE_SIZE }, token);
    } catch (err) {
      if (err.code === 190) throw err;
      last = err;
    }
  }
  throw last;
}

export async function fetchFacebook({ pageId }, pageToken) {
  const [page, list] = await Promise.all([
    graph(pageId, { fields: "name,followers_count" }, pageToken),
    facebookPosts(pageId, pageToken),
  ]);

  let insightError = null;
  const posts = await mapLimit(list.data || [], async (p) => {
    const attachment = p.attachments?.data?.[0];
    const type = FB_TYPES[attachment?.media_type] || (p.full_picture ? "foto" : "tekst");
    const { values, error } = await fetchInsights(p.id, ["post_media_view", "post_total_media_view_unique", "post_clicks"], pageToken);
    let reach = values.post_total_media_view_unique ?? null;
    let views = values.post_media_view ?? null;

    if (type === "video" && reach == null && attachment?.target?.id) {
      const video = await graph(`${attachment.target.id}/video_insights`, {}, pageToken).then(readValues).catch(() => ({}));
      reach = video.post_impressions_unique ?? null;
      views = views ?? video.fb_reels_total_plays ?? video.blue_reels_play_count ?? null;
    }
    if (reach == null && error) insightError = error;

    return {
      id: facebookKey(p.id), platform: "facebook", source: "api",
      created_at: new Date(p.created_time).toISOString(),
      caption: p.message || "", type,
      permalink: p.permalink_url || null, image: p.full_picture || null,
      reach, views,
      likes: p.reactions?.summary?.total_count ?? null,
      comments: p.comments?.summary?.total_count ?? null,
      // Facebook leaves "shares" out entirely when nobody shared the post.
      shares: p.reactions ? p.shares?.count ?? 0 : null,
      saves: null,
      clicks: values.post_clicks ?? null,
    };
  });

  return { name: page.name ?? null, followers: page.followers_count ?? null, posts, insightError };
}

export async function fetchInstagram({ pageId, igId, token }, pageToken) {
  let id = igId;
  if (!id) {
    const page = await graph(pageId, { fields: "instagram_business_account" }, pageToken);
    id = page.instagram_business_account?.id;
    if (!id) throw new Error("Er is geen zakelijk Instagram-account aan de Facebook-pagina gekoppeld.");
  }

  const fields = "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count";
  const [account, list] = await Promise.all([
    graph(id, { fields: "username,followers_count" }, token),
    graph(`${id}/media`, { fields, limit: PAGE_SIZE }, token),
  ]);

  let insightError = null;
  const posts = await mapLimit(list.data || [], async (m) => {
    const { values, error } = await fetchInsights(m.id, ["reach", "views", "saved", "shares"], token);
    if (values.reach == null && error) insightError = error;
    const type = m.media_product_type === "REELS" ? "reel"
      : m.media_type === "CAROUSEL_ALBUM" ? "carrousel"
      : m.media_type === "VIDEO" ? "video" : "foto";
    return {
      id: instagramKey(m.permalink, m.id), platform: "instagram", source: "api",
      created_at: new Date(m.timestamp).toISOString(),
      caption: m.caption || "", type,
      permalink: m.permalink || null,
      image: m.thumbnail_url || (m.media_type === "VIDEO" ? null : m.media_url) || null,
      reach: values.reach ?? null, views: values.views ?? null,
      likes: m.like_count ?? null, comments: m.comments_count ?? null,
      shares: values.shares ?? null, saves: values.saved ?? null, clicks: null,
    };
  });

  return { name: account.username ?? null, followers: account.followers_count ?? null, posts, insightError };
}

export async function fetchAll(env) {
  const pageToken = await getPageToken(env).catch((err) => { throw new Error(explainMetaError(err)); });
  const [fb, ig] = await Promise.allSettled([fetchFacebook(env, pageToken), fetchInstagram(env, pageToken)]);
  const result = { accounts: {}, posts: [], warnings: [] };

  for (const [platform, label, r] of [["facebook", "Facebook", fb], ["instagram", "Instagram", ig]]) {
    if (r.status === "rejected") {
      result.warnings.push(`${label}: ${explainMetaError(r.reason)}`);
      continue;
    }
    const { posts, name, followers, insightError } = r.value;
    result.accounts[platform] = { name, followers };
    result.posts.push(...posts);
    const without = posts.filter((p) => p.reach == null).length;
    if (without && insightError) {
      result.warnings.push(`${label}: geen bereik voor ${without} van de ${posts.length} posts. ${explainMetaError(insightError)}`);
    }
  }
  if (!Object.keys(result.accounts).length) throw new Error(result.warnings.join(" "));
  return result;
}

// Result per step, so the Koppeling tab can point at the exact missing piece.
export async function diagnose(env) {
  const checks = [];
  const run = async (label, fix, fn) => {
    try {
      checks.push({ label, ok: true, detail: (await fn()) || "In orde" });
      return true;
    } catch (err) {
      checks.push({ label, ok: false, detail: explainMetaError(err), fix });
      return false;
    }
  };

  let pageToken = env.token;
  const valid = await run("Toegangssleutel (token)", "Maak een nieuwe token aan met de stappen hieronder.", async () => {
    pageToken = await getPageToken(env);
    await graph(env.pageId, { fields: "name" }, pageToken);
    const info = await graph("debug_token", { input_token: env.token }, env.token).then((j) => j.data).catch(() => null);
    if (!info) return "Werkt";
    if (!info.expires_at) return "Werkt en verloopt niet";
    const days = Math.round((info.expires_at * 1000 - Date.now()) / 864e5);
    return `Werkt, maar verloopt over ${days} dagen. Maak een permanente token aan.`;
  });
  if (!valid) return checks;

  let fbPost;
  await run("Facebook-posts", "Geef de token pages_show_list en pages_read_engagement.", async () => {
    const list = await graph(`${env.pageId}/posts`, { fields: "id", limit: 1 }, pageToken);
    fbPost = list.data?.[0]?.id;
  });
  if (fbPost) {
    await run("Facebook-bereik", "Geef de token read_insights.", async () => {
      await graph(`${fbPost}/insights`, { metric: "post_total_media_view_unique", period: "lifetime" }, pageToken);
    });
  }

  let igPost;
  await run("Instagram-posts", "Geef de token instagram_basic en controleer IG_BUSINESS_ID.", async () => {
    const igId = env.igId || (await graph(env.pageId, { fields: "instagram_business_account" }, pageToken)).instagram_business_account?.id;
    if (!igId) throw new Error("Er is geen zakelijk Instagram-account aan de Facebook-pagina gekoppeld.");
    igPost = (await graph(`${igId}/media`, { fields: "id", limit: 1 }, env.token)).data?.[0]?.id;
  });
  if (igPost) {
    await run("Instagram-bereik", "Geef de token instagram_manage_insights.", async () => {
      await graph(`${igPost}/insights`, { metric: "reach" }, env.token);
    });
  }
  return checks;
}

