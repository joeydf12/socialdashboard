import test from "node:test";
import assert from "node:assert/strict";
import { findTips, groupBy, scorePosts, summarise, themeOf } from "../lib/analyse.js";
import { mergePosts } from "../lib/posts.js";
import { decodeCsv, postsFromCsv } from "../lib/csv.js";
import { buildReport, reportText } from "../lib/report.js";
import { fetchAll, fetchInsights } from "../lib/meta.js";

const NOW = Date.parse("2026-12-23T12:00:00Z");
const post = (n, over = {}) => ({
  id: `ig:${n}`, platform: "instagram", source: "api", created_at: new Date(NOW - n * 864e5).toISOString(),
  caption: `post ${n}`, type: "foto", permalink: null, image: null, reach: 100, views: null, likes: 10, comments: 0, shares: 0, saves: 0, clicks: null, ...over,
});

test("score is relative to the median of the same platform", () => {
  const posts = [3, 4, 5, 6, 7].map((n) => post(n));
  posts.push(post(8, { reach: 300, likes: 30 }), post(9, { reach: 50, likes: 5 }), post(1, { reach: 1 }));
  const by = Object.fromEntries(scorePosts(posts, NOW).map((p) => [p.id, p]));
  assert.equal(by["ig:8"].score, 3);
  assert.equal(by["ig:8"].verdict, "topper");
  assert.equal(by["ig:9"].verdict, "zwak");
  assert.equal(by["ig:3"].verdict, "normaal");
  assert.equal(by["ig:1"].verdict, "vers");
});

test("no score below the minimum baseline, no crash without numbers", () => {
  const r = scorePosts([post(3), post(4, { reach: null, likes: null, comments: null, shares: null, saves: null })], NOW);
  assert.ok(r.every((p) => p.score === null && p.verdict === "onbekend"));
  assert.deepEqual(findTips(r), []);
  assert.equal(summarise([], 30, NOW).figures.reach.value, null);
});

test("change is hidden until history covers the previous period", () => {
  const short = scorePosts([3, 10, 40].map((n) => post(n)), NOW);
  assert.equal(summarise(short, 30, NOW).figures.reach.change, null);
  const long = scorePosts([3, 10, 40, 70].map((n) => post(n)), NOW);
  assert.equal(summarise(long, 30, NOW).figures.reach.change, 100);
});

test("themes", () => {
  assert.equal(themeOf("Eindstand 3-1 tegen DVC!"), "Uitslag & wedstrijdverslag");
  assert.equal(themeOf("Zondag aftrap om 14:00"), "Wedstrijdaankondiging");
  assert.equal(themeOf("Trainen met de JO11-2"), "Jeugd");
  assert.equal(themeOf("Noteer 12-12-2026"), "Overig");
  assert.equal(themeOf(""), "Overig");
});

test("csv times are left out of weekday stats", () => {
  const rows = scorePosts([3, 4, 5, 6, 7].map((n) => post(n, { source: "csv" })), NOW);
  assert.equal(groupBy(rows, "weekday").length, 0);
  assert.equal(groupBy(rows, "type")[0].count, 5);
});

test("merge keeps known numbers and API details", () => {
  const api = post(1, { image: "x.jpg" });
  const csv = post(1, { source: "csv", reach: 250, likes: null, image: null, created_at: "2026-01-01T00:00:00.000Z" });
  const [m] = mergePosts([api], [csv]);
  assert.deepEqual([m.reach, m.likes, m.image, m.source, m.created_at], [250, 10, "x.jpg", "api", api.created_at]);
  const [n] = mergePosts([csv], [{ ...api, reach: null }]);
  assert.deepEqual([n.reach, n.source, n.created_at], [250, "api", api.created_at]);
});

test("facebook and instagram exports", () => {
  const fb = postsFromCsv('\uFEFFPost ID,Page ID,Page name,Title,Description,Publish time,Permalink,Post type,Date,Views,Reach,Reactions,Comments,Shares,Total clicks\r\n122,9,Club,"Hoi, ""allemaal""\nregel 2",,12/20/2026 19:30,https://www.facebook.com/1/posts/2,Photos,Lifetime,"1,200",900,40,5,2,60\r\n').posts[0];
  assert.deepEqual([fb.id, fb.created_at, fb.reach, fb.views, fb.likes, fb.type, fb.caption], ["fb:122", "2026-12-20T19:30:00.000Z", 900, 1200, 40, "foto", 'Hoi, "allemaal"\nregel 2']);
  const ig = postsFromCsv("Post ID;Account username;Description;Publish time;Permalink;Post type;Reach;Likes;Saves\n1.8E+16;club;x;01/02/2026 10:00;https://www.instagram.com/reel/AbC_1/;IG reel;50;4;1\n2;club;y;01/02/2026 10:00;https://www.instagram.com/stories/x/2;IG story;5;0;0\n");
  assert.equal(ig.skipped, 1);
  assert.deepEqual([ig.posts[0].id, ig.posts[0].platform, ig.posts[0].type, ig.posts[0].created_at], ["ig:AbC_1", "instagram", "reel", "2026-01-02T10:00:00.000Z"]);
  assert.throws(() => postsFromCsv("a,b\n1,2"), /geen export/);
  assert.throws(() => postsFromCsv("Post ID,Publish time,Date\n1,12/20/2026,12/20/2026"), /per dag/);
  assert.equal(decodeCsv(Buffer.from("\uFEFFhé", "utf16le")), "hé");
});

test("report text is safe for WhatsApp markup", () => {
  const posts = scorePosts([3, 4, 5, 6, 7, 8].map((n) => post(n, n === 8 ? { reach: 400, caption: "*WINST* _mooi_" } : {})), NOW);
  const text = reportText(buildReport(posts, { days: 30, platform: "", withWorst: true, now: NOW }));
  assert.match(text, /Best gescoord/);
  assert.match(text, /1\. WINST mooi/);
  assert.doesNotMatch(text, /null|undefined|NaN/);
});

function mockGraph(handler) {
  globalThis.fetch = async (url) => {
    const u = new URL(url);
    const body = handler(u.pathname.replace(/^\/v[\d.]+\//, ""), u.searchParams);
    return new Response(JSON.stringify(body), { status: body.error ? 400 : 200 });
  };
}

test("one retired metric does not wipe out the others", async () => {
  mockGraph((_, q) => (q.get("metric").includes("oud") ? { error: { code: 100, message: "invalid metric" } } : { data: [{ name: q.get("metric"), values: [{ value: 7 }] }] }));
  assert.deepEqual((await fetchInsights("1", ["reach", "oud"], "t")).values, { reach: 7 });
});

test("Instagram keeps working when Facebook fails, Page token is used for the Page", async () => {
  mockGraph((path, q) => {
    if (path === "P" && q.get("fields") === "access_token") return { access_token: "PAGE" };
    if (path === "P") { assert.equal(q.get("access_token"), "PAGE"); return { name: "Club", followers_count: 9 }; }
    if (path === "P/posts") return { error: { code: 10, message: "permission" } };
    if (path === "I") return { username: "club", followers_count: 330 };
    if (path === "I/media") return { data: [{ id: "5", media_type: "IMAGE", timestamp: "2026-12-01T10:00:00+0000", permalink: "https://www.instagram.com/p/ZZ/", like_count: 3 }] };
    return { data: [{ name: "reach", values: [{ value: 80 }] }] };
  });
  const r = await fetchAll({ pageId: "P", igId: "I", token: "SYS" });
  assert.equal(r.posts[0].id, "ig:ZZ");
  assert.equal(r.posts[0].reach, 80);
  assert.equal(r.accounts.instagram.followers, 330);
  assert.match(r.warnings[0], /^Facebook: .*toestemming/);
});

test("expired token gives a clear message", async () => {
  mockGraph(() => ({ error: { code: 190, message: "expired" } }));
  await assert.rejects(fetchAll({ pageId: "P", igId: "I", token: "x" }), /verlopen/);
});
