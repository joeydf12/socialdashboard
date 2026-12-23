import { findTips, formatScore, PLATFORM_LABELS, summarise } from "./analyse.js";

export const CLUB = "vv Grensland";
export const PERIODS = [
  { days: 7, label: "7 dagen", long: "Afgelopen 7 dagen" },
  { days: 30, label: "30 dagen", long: "Afgelopen 30 dagen" },
  { days: 90, label: "90 dagen", long: "Afgelopen 90 dagen" },
  { days: 0, label: "Alles", long: "Alle posts" },
];

export const num = (n) => (n == null ? "–" : Math.round(n).toLocaleString("nl-NL"));
export const changeText = (c) => (c == null ? "" : Math.round(c) === 0 ? "gelijk" : `${c >= 0 ? "▲" : "▼"} ${Math.abs(Math.round(c))}%`);
export const dateText = (iso) => new Date(iso).toLocaleDateString("nl-NL", { day: "numeric", month: "short", timeZone: "Europe/Amsterdam" });

export function shorten(text, max) {
  const line = (text || "").replace(/\s+/g, " ").trim() || "(zonder tekst)";
  const chars = [...line];
  return chars.length > max ? `${chars.slice(0, max - 1).join("").trimEnd()}…` : line;
}

export function numbersOf(p) {
  const parts = [];
  if (p.reach != null) parts.push(`${num(p.reach)} bereik`);
  if (p.interactions != null) parts.push(`${num(p.interactions)} interacties`);
  return parts.join(" · ");
}

export function buildReport(scored, { days, platform, withWorst, now }) {
  const summary = summarise(scored, days, now);
  const period = PERIODS.find((p) => p.days === days);
  return {
    ...summary,
    title: period.long,
    channel: platform ? PLATFORM_LABELS[platform] : "Instagram en Facebook",
    worst: withWorst ? summary.worst : [],
    tip: findTips(scored).find((t) => t.good)?.text || null,
  };
}

// WhatsApp markup: *bold* and _italic_. Asterisks in captions would break it.
const plain = (caption, max) => shorten(caption, max).replace(/[*_~`]/g, "");

export function reportText(r) {
  const figure = (icon, label, f) => (f.value == null ? null : `${icon} ${label}: *${num(f.value)}*${f.change == null ? "" : ` (${changeText(f.change)})`}`);
  const post = (p, i) => [`${i + 1}. ${plain(p.caption, 70)}`, `    ${formatScore(p.score)} een gewone post · ${numbersOf(p)}`, p.permalink && `    ${p.permalink}`].filter(Boolean).join("\n");
  return [
    `*${CLUB} · social media*`,
    `_${r.title}, ${r.channel}_`,
    "",
    figure("👀", "Bereik", r.figures.reach),
    figure("❤️", "Interacties", r.figures.interactions),
    figure("📝", "Posts", r.figures.posts),
    ...(r.best.length ? ["", "🔥 *Best gescoord*", ...r.best.map(post)] : []),
    ...(r.worst.length ? ["", "📉 *Bleef achter*", ...r.worst.map(post)] : []),
    ...(r.tip ? ["", `💡 ${r.tip}`] : []),
  ].filter((l) => l !== null).join("\n");
}

export function postText(p) {
  return [
    `*${PLATFORM_LABELS[p.platform]}-post van ${dateText(p.created_at)}*`,
    plain(p.caption, 140),
    "",
    p.score != null && p.verdict !== "vers" ? `📊 *${formatScore(p.score)}* een gewone post` : null,
    numbersOf(p),
    p.permalink,
  ].filter((l) => l !== null && l !== undefined).join("\n");
}
