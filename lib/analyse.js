// Turns raw post numbers into "scoort dit bij ons of niet".
// A score is always relative to the club's own normal on that platform:
// 2 means twice as good as a typical post, 0.5 half as good.

const DAY = 864e5;
export const MIN_AGE_DAYS = 2;     // younger posts are still collecting views
export const MIN_BASELINE = 5;     // fewer posts than this say nothing about "normal"
export const MIN_GROUP = 3;
const BASELINE_DAYS = 180;
const TOP = 1.5;
const WEAK = 0.67;

export const TYPE_LABELS = { foto: "Foto", carrousel: "Fotoserie", reel: "Reel", video: "Video", link: "Link", tekst: "Alleen tekst" };
export const PLATFORM_LABELS = { instagram: "Instagram", facebook: "Facebook" };

const THEMES = [
  ["Uitslag & wedstrijdverslag", /\b(uitslag\w*|eindstand|gewonnen|verloren|gelijkspel|winst|overwinning|nederlaag|wedstrijdverslag|(?:de )?drie punten|\d{1,2}\s?[-–]\s?\d{1,2}(?!\s?[-–/]\s?\d))\b/i],
  ["Wedstrijdaankondiging", /\b(matchday|wedstrijddag|programma|aftrap|speelt? (?:thuis|uit)|komt? op bezoek|derby|opstelling)\b/i],
  ["Jeugd", /\b([jm]?o\s?-?\d{1,2}(?:-\d)?|jeugd\w*|pupil\w*|mini'?s|kabouter\w*)\b/i],
  ["Sponsors", /\b(sponsor\w*|partner\w*|mede mogelijk)\b/i],
  ["Vrijwilligers & leden", /\b(vrijwilliger\w*|jubilar\w*|jubileum|lid van verdienste|in memoriam|bedankt|felicit\w*|gefeliciteerd)\b/i],
  ["Activiteiten", /\b(feest\w*|toernooi\w*|bingo|quiz|kantine|loterij|activiteit\w*|evenement\w*|dart\w*|kamp|open dag)\b/i],
  ["Selectie & transfers", /\b(nieuwe (?:trainer|speler|aanwinst)|transfer\w*|verlengt|contract\w*|selectie|welkom)\b/i],
  ["Oproep", /\b(gezocht|oproep|meld je aan|aanmelden|inschrijv\w*|wij zoeken|we zoeken)\b/i],
];

export function themeOf(caption = "") {
  return THEMES.find(([, re]) => re.test(caption))?.[0] || "Overig";
}

export function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function interactions(post) {
  const parts = [post.likes, post.comments, post.shares, post.saves].filter((v) => v != null);
  return parts.length ? parts.reduce((a, b) => a + b, 0) : null;
}

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", weekday: "short", hour: "2-digit", hourCycle: "h23" });
const DAYS = { Mon: "Maandag", Tue: "Dinsdag", Wed: "Woensdag", Thu: "Donderdag", Fri: "Vrijdag", Sat: "Zaterdag", Sun: "Zondag" };

function moment(iso) {
  const parts = Object.fromEntries(clock.formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
  const h = Number(parts.hour);
  const slot = h < 6 ? "Nacht (0-6 uur)" : h < 12 ? "Ochtend (6-12 uur)" : h < 17 ? "Middag (12-17 uur)" : "Avond (17-24 uur)";
  return { weekday: DAYS[parts.weekday], slot };
}

export function scorePosts(posts, now = Date.now()) {
  const age = (p) => (now - Date.parse(p.created_at)) / DAY;
  const rows = posts.map((p) => ({ ...p, interactions: interactions(p), theme: themeOf(p.caption), ...moment(p.created_at) }));

  const normal = {};
  for (const platform of new Set(rows.map((p) => p.platform))) {
    const mature = rows.filter((p) => p.platform === platform && age(p) >= MIN_AGE_DAYS);
    const recent = mature.filter((p) => age(p) <= BASELINE_DAYS);
    const base = recent.length >= MIN_BASELINE ? recent : mature;
    normal[platform] = {};
    for (const key of ["reach", "interactions"]) {
      const values = base.map((p) => p[key]).filter((v) => v != null);
      const m = values.length >= MIN_BASELINE ? median(values) : null;
      normal[platform][key] = m > 0 ? m : null;
    }
  }

  return rows.map((p) => {
    const n = normal[p.platform];
    const ratios = ["reach", "interactions"].filter((k) => n[k] && p[k] != null).map((k) => p[k] / n[k]);
    const score = ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : null;
    const verdict = age(p) < MIN_AGE_DAYS ? "vers"
      : score == null ? "onbekend"
      : score >= TOP ? "topper"
      : score <= WEAK ? "zwak" : "normaal";
    return { ...p, score, verdict };
  });
}

export function inPeriod(posts, days, now = Date.now(), offset = 0) {
  if (!days) return offset ? [] : posts;
  const end = now - offset * days * DAY;
  const start = end - days * DAY;
  return posts.filter((p) => { const t = Date.parse(p.created_at); return t > start && t <= end; });
}

const total = (posts, key) => {
  const values = posts.map((p) => p[key]).filter((v) => v != null);
  return values.length ? values.reduce((a, b) => a + b, 0) : null;
};

const change = (now, prev) => (now != null && prev ? ((now - prev) / prev) * 100 : null);

export function summarise(scored, days, now = Date.now()) {
  const current = inPeriod(scored, days, now);
  const previous = inPeriod(scored, days, now, 1);

  // Only compare when the history really reaches back that far on every platform.
  const oldest = {};
  for (const p of scored) {
    const t = Date.parse(p.created_at);
    oldest[p.platform] = Math.min(oldest[p.platform] ?? Infinity, t);
  }
  const comparable = Boolean(days) && previous.length > 0
    && Object.values(oldest).every((t) => t <= now - 2 * days * DAY);

  const figures = {};
  for (const key of ["reach", "interactions"]) {
    figures[key] = { value: total(current, key), change: comparable ? change(total(current, key), total(previous, key)) : null };
  }
  figures.posts = { value: current.length, change: comparable ? change(current.length, previous.length) : null };

  const ranked = current.filter((p) => p.score != null && p.verdict !== "vers").sort((a, b) => b.score - a.score);
  return {
    current, figures,
    best: ranked.filter((p) => p.score >= 1).slice(0, 3),
    worst: ranked.filter((p) => p.score < 1).reverse().slice(0, 3),
  };
}

export function groupBy(scored, key) {
  const groups = {};
  for (const p of scored) {
    if (p.score == null || p.verdict === "vers") continue;
    // The time zone in Meta's CSV export is undocumented, so don't trust it here.
    if ((key === "weekday" || key === "slot") && p.source === "csv") continue;
    (groups[p[key]] ||= []).push(p);
  }
  return Object.entries(groups)
    .map(([name, posts]) => ({ name, count: posts.length, score: median(posts.map((p) => p.score)), enough: posts.length >= MIN_GROUP }))
    .sort((a, b) => b.enough - a.enough || b.score - a.score);
}

const nf = (n, d = 1) => n.toLocaleString("nl-NL", { minimumFractionDigits: d, maximumFractionDigits: d });
export const formatScore = (score) => `${nf(score)}×`;

export function findTips(scored) {
  const tips = [];
  const describe = {
    theme: (g) => `Posts over "${g.name}"`,
    type: (g) => `Posts van het type "${TYPE_LABELS[g.name] || g.name}"`,
    weekday: (g) => `Posts op ${g.name.toLowerCase()}`,
    slot: (g) => `Posts in de ${g.name.split(" ")[0].toLowerCase()}`,
  };
  for (const key of Object.keys(describe)) {
    const groups = groupBy(scored, key).filter((g) => g.enough && g.name !== "Overig");
    if (groups.length < 2) continue;
    const best = groups[0];
    const worst = groups[groups.length - 1];
    if (best.score >= 1.2) tips.push({ good: true, weight: best.score, text: `${describe[key](best)} scoren ${formatScore(best.score)} zo hoog als een gewone post (${best.count} posts).` });
    if (worst.score <= 0.8) tips.push({ good: false, weight: 1 / Math.max(worst.score, 0.05), text: `${describe[key](worst)} halen maar ${formatScore(worst.score)} een gewone post (${worst.count} posts).` });
  }
  return tips.sort((a, b) => b.weight - a.weight);
}
