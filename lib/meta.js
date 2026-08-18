// Server-only Meta Graph API helpers, shared by /api/social-data (dashboard
// reads) and /api/cron/snapshot (daily follower-count snapshot for Supabase).

const GRAPH_API_VERSION = "v21.0";
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

export function getMetaEnv() {
  const { FB_PAGE_ID, IG_BUSINESS_ID, FB_ACCESS_TOKEN } = process.env;
  if (!FB_PAGE_ID || !IG_BUSINESS_ID || !FB_ACCESS_TOKEN) {
    throw new Error(
      "Ontbrekende environment variables. Zet FB_PAGE_ID, IG_BUSINESS_ID en FB_ACCESS_TOKEN in .env.local (lokaal) of in de Vercel project settings (productie)."
    );
  }
  return { FB_PAGE_ID, IG_BUSINESS_ID, FB_ACCESS_TOKEN };
}

// Lightweight fetch used by the daily snapshot cron — only followers_count,
// so it doesn't burn API calls on posts/media/insights it doesn't need.
export async function fetchFollowerCounts(pageId, igId, token) {
  const [pageRes, igRes] = await Promise.all([
    fetch(`${GRAPH_BASE}/${pageId}?fields=followers_count&access_token=${token}`, { cache: "no-store" }),
    fetch(`${GRAPH_BASE}/${igId}?fields=followers_count&access_token=${token}`, { cache: "no-store" }),
  ]);
  const page = await pageRes.json();
  const ig = await igRes.json();
  if (page.error) throw new Error(`Facebook: ${page.error.message}`);
  if (ig.error) throw new Error(`Instagram: ${ig.error.message}`);
  return {
    facebook: page.followers_count ?? null,
    instagram: ig.followers_count ?? null,
  };
}

export async function fetchFacebookData(pageId, token) {
  const pageFields = [
    "name", "followers_count", "about", "category", "picture", "cover",
    "rating_count", "overall_star_rating", "talking_about_count",
  ].join(",");
  const pageUrl = `${GRAPH_BASE}/${pageId}?fields=${pageFields}&access_token=${token}`;
  // 25 posts, not 10: enough to cover "this month" for the calendar and give
  // the month-comparison/heatmap cards a meaningful sample once insights
  // works. Each post triggers its own insights call, so don't go much higher
  // without checking Graph API rate limits for your app.
  const postsUrl = `${GRAPH_BASE}/${pageId}/posts?fields=id,message,created_time,full_picture,permalink_url&limit=25&access_token=${token}`;

  const [pageRes, postsRes] = await Promise.all([
    fetch(pageUrl, { cache: "no-store" }),
    fetch(postsUrl, { cache: "no-store" }),
  ]);

  const page = await pageRes.json();
  const posts = await postsRes.json();

  if (page.error) throw new Error(`Facebook: ${page.error.message}`);
  if (posts.error) throw new Error(`Facebook posts: ${posts.error.message}`);

  const postsWithInsights = await Promise.all(
    (posts.data || []).map(async (p) => {
      // Post-level reach/engagement requires the page's read_insights
      // permission. If it's missing or the metric names have changed on
      // Meta's side, we fall back to null instead of failing the request.
      const insightsUrl = `${GRAPH_BASE}/${p.id}/insights?metric=post_impressions_unique,post_engaged_users&access_token=${token}`;
      try {
        const res = await fetch(insightsUrl, { cache: "no-store" });
        const json = await res.json();
        const values = {};
        (json.data || []).forEach((d) => {
          values[d.name] = d.values?.[0]?.value ?? null;
        });
        return {
          id: p.id,
          caption: p.message || "",
          createdAt: p.created_time,
          image: p.full_picture || null,
          permalink: p.permalink_url || null,
          reach: values.post_impressions_unique ?? null,
          interactions: values.post_engaged_users ?? null,
        };
      } catch {
        return {
          id: p.id,
          caption: p.message || "",
          createdAt: p.created_time,
          image: p.full_picture || null,
          permalink: p.permalink_url || null,
          reach: null,
          interactions: null,
        };
      }
    })
  );

  return {
    followers: page.followers_count ?? null,
    name: page.name ?? null,
    about: page.about ?? null,
    category: page.category ?? null,
    picture: page.picture?.data?.url ?? null,
    cover: page.cover?.source ?? null,
    ratingCount: page.rating_count ?? null,
    overallStarRating: page.overall_star_rating ?? null,
    talkingAboutCount: page.talking_about_count ?? null,
    posts: postsWithInsights,
  };
}

export async function fetchInstagramData(igId, token) {
  const accountFields = [
    "username", "followers_count", "follows_count", "media_count",
    "biography", "profile_picture_url", "website", "name",
  ].join(",");
  const accountUrl = `${GRAPH_BASE}/${igId}?fields=${accountFields}&access_token=${token}`;
  const mediaFields = [
    "id", "caption", "media_type", "media_product_type", "media_url",
    "permalink", "timestamp", "like_count", "comments_count",
  ].join(",");
  const mediaUrl = `${GRAPH_BASE}/${igId}/media?fields=${mediaFields}&limit=25&access_token=${token}`;

  const [accountRes, mediaRes] = await Promise.all([
    fetch(accountUrl, { cache: "no-store" }),
    fetch(mediaUrl, { cache: "no-store" }),
  ]);

  const account = await accountRes.json();
  const media = await mediaRes.json();

  if (account.error) throw new Error(`Instagram: ${account.error.message}`);
  if (media.error) throw new Error(`Instagram media: ${media.error.message}`);

  const mediaWithInsights = await Promise.all(
    (media.data || []).map(async (m) => {
      const metrics = m.media_type === "VIDEO" ? "plays,reach,total_interactions" : "reach,total_interactions";
      const insightsUrl = `${GRAPH_BASE}/${m.id}/insights?metric=${metrics}&access_token=${token}`;
      try {
        const res = await fetch(insightsUrl, { cache: "no-store" });
        const json = await res.json();
        const values = {};
        (json.data || []).forEach((d) => {
          values[d.name] = d.values?.[0]?.value ?? null;
        });
        return {
          id: m.id,
          caption: m.caption || "",
          mediaType: m.media_type,
          image: m.media_url || null,
          permalink: m.permalink || null,
          timestamp: m.timestamp,
          likeCount: m.like_count ?? null,
          commentsCount: m.comments_count ?? null,
          reach: values.reach ?? null,
          interactions: values.total_interactions ?? null,
        };
      } catch {
        return {
          id: m.id,
          caption: m.caption || "",
          mediaType: m.media_type,
          image: m.media_url || null,
          permalink: m.permalink || null,
          timestamp: m.timestamp,
          likeCount: m.like_count ?? null,
          commentsCount: m.comments_count ?? null,
          reach: null,
          interactions: null,
        };
      }
    })
  );

  return {
    followers: account.followers_count ?? null,
    follows: account.follows_count ?? null,
    mediaCount: account.media_count ?? null,
    username: account.username ?? null,
    biography: account.biography ?? null,
    profilePicture: account.profile_picture_url ?? null,
    website: account.website ?? null,
    media: mediaWithInsights,
  };
}
