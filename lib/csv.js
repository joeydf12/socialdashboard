import { facebookKey, instagramKey } from "./keys.js";

// Reads the "Content" export of Meta Business Suite (Facebook or Instagram).

export function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, "").replace(/^sep=.\r?\n/i, "");
  const firstLine = clean.slice(0, clean.search(/\r?\n|$/));
  const sep = [",", ";", "\t"].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim()));
}

// Exports are UTF-8 or UTF-16LE depending on the screen they came from.
export function decodeCsv(buffer) {
  const b = new Uint8Array(buffer);
  return new TextDecoder(b[0] === 0xff && b[1] === 0xfe ? "utf-16le" : "utf-8").decode(b);
}

const COLUMNS = {
  id: ["post id"], permalink: ["permalink"], published: ["publish time", "post date"],
  title: ["title", "post text"], description: ["description"], type: ["post type"],
  reach: ["reach", "viewers"], views: ["views", "impressions"],
  likes: ["reactions", "likes", "likes and reactions"], comments: ["comments"], shares: ["shares"], saves: ["saves"],
  clicks: ["total clicks"], period: ["date"],
  igAccount: ["account username"], fbPage: ["page name", "page id"],
};

const TYPES = [[/carousel|album/i, "carrousel"], [/reel/i, "reel"], [/video|live/i, "video"], [/photo|image/i, "foto"], [/link/i, "link"], [/text|status/i, "tekst"]];

function number(value) {
  const v = (value || "").trim();
  return /^\d+$/.test(v) ? Number(v) : /^\d{1,3}([.,]\d{3})+$/.test(v) ? Number(v.replace(/[.,]/g, "")) : /^\d+\.0+$/.test(v) ? parseInt(v, 10) : null;
}

function dateParser(values) {
  const parts = values.map((v) => v.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[ ,T]+(\d{1,2}):(\d{2}))?/));
  // Meta writes month first; only a value above 12 in front proves otherwise.
  const dayFirst = parts.some((m) => m && Number(m[1]) > 12);
  return (value) => {
    const m = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[ ,T]+(\d{1,2}):(\d{2}))?/);
    let d;
    if (m) {
      const [day, month] = dayFirst ? [+m[1], +m[2]] : [+m[2], +m[1]];
      if (month > 12 || day > 31) return null;
      d = new Date(Date.UTC(+m[3], month - 1, day, +(m[4] ?? 12), +(m[5] ?? 0)));
    } else d = /^\d{4}-\d{2}-\d{2}/.test(value) ? new Date(value) : new Date(NaN);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  };
}

export function postsFromCsv(text) {
  const [header, ...rows] = parseCsv(text);
  if (!header) throw new Error("Dit bestand is leeg.");
  const names = header.map((h) => h.trim().toLowerCase());
  const col = Object.fromEntries(Object.entries(COLUMNS).map(([k, options]) => [k, options.map((o) => names.indexOf(o)).find((i) => i >= 0) ?? -1]));
  const get = (row, k) => (col[k] >= 0 ? (row[col[k]] || "").trim() : "");

  if (col.published < 0 || (col.id < 0 && col.permalink < 0)) {
    throw new Error('Dit lijkt geen export van losse posts. Kies in Meta Business Suite bij Statistieken → Content voor "Exporteren", met de taal op Engels.');
  }
  if (rows.some((r) => /\d/.test(get(r, "period")))) {
    throw new Error('Deze export heeft een regel per dag. Kies bij het exporteren voor "Lifetime" in plaats van "Daily".');
  }

  const parseDate = dateParser(rows.map((r) => get(r, "published")));
  const posts = new Map();
  let skipped = 0;
  for (const r of rows) {
    const created_at = parseDate(get(r, "published"));
    const permalink = /^https:\/\//.test(get(r, "permalink")) ? get(r, "permalink") : null;
    const rawId = get(r, "id");
    // Excel turns long ids into 1,22E+17; those would collide.
    const id = /^[\d_]+$/.test(rawId) ? rawId : permalink;
    if (!created_at || !id || /story|stories/i.test(get(r, "type"))) { skipped++; continue; }
    const platform = col.igAccount >= 0 || /instagram\.com/.test(permalink || "") ? "instagram" : "facebook";
    const key = platform === "instagram" ? instagramKey(permalink, id) : facebookKey(id);
    posts.set(key, {
      id: key, platform, source: "csv", created_at,
      caption: get(r, "description") || get(r, "title"),
      type: TYPES.find(([re]) => re.test(get(r, "type")))?.[1] || "foto",
      permalink, image: null,
      ...Object.fromEntries(["reach", "views", "likes", "comments", "shares", "saves", "clicks"].map((k) => [k, number(get(r, k))])),
    });
  }
  if (!posts.size) throw new Error("Geen bruikbare posts gevonden in dit bestand.");
  return { posts: [...posts.values()], skipped };
}
