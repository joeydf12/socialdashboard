"use client";

import { formatScore, PLATFORM_LABELS } from "./analyse";
import { changeText, CLUB, dateText, num, numbersOf, shorten } from "./report";

const W = 1080;
const PAD = 64;
const COLORS = { bg: "#0D1F19", panel: "#16332A", text: "#F6F4EC", soft: "#B9C4BC", gold: "#E9C878", good: "#8FD19E", bad: "#F0A08A" };

// Draws the report as a portrait PNG. Post thumbnails are left out on purpose:
// Meta's image servers block reuse on a canvas.
export async function reportImage(r) {
  await document.fonts.ready;
  const css = getComputedStyle(document.documentElement);
  const body = css.getPropertyValue("--font-barlow") || "sans-serif";
  const display = css.getPropertyValue("--font-barlow-condensed") || body;
  // allSettled: load() rejects when a fallback font is missing on the device,
  // even though the real font loaded fine.
  await Promise.allSettled([`800 80px ${display}`, `700 40px ${display}`, `400 32px ${body}`, `600 32px ${body}`].map((f) => document.fonts.load(f)));

  const sections = [["Best gescoord", r.best, COLORS.good], ["Bleef achter", r.worst, COLORS.bad]].filter(([, posts]) => posts.length);
  const tipLines = [];
  const canvas = document.createElement("canvas");
  const c = canvas.getContext("2d");

  if (r.tip) {
    c.font = `600 32px ${body}`;
    let line = "";
    for (const word of `Tip: ${r.tip}`.split(" ")) {
      if (line && c.measureText(`${line} ${word}`).width > W - 2 * PAD - 64) { tipLines.push(line); line = word; }
      else line = line ? `${line} ${word}` : word;
    }
    tipLines.push(line);
  }

  const listHeight = sections.reduce((h, [, posts]) => h + 90 + posts.length * 126, 0);
  canvas.width = W;
  canvas.height = 470 + listHeight + (tipLines.length ? 90 + tipLines.length * 44 : 0) + 50;

  c.fillStyle = COLORS.bg;
  c.fillRect(0, 0, W, canvas.height);
  c.textBaseline = "alphabetic";
  const write = (text, x, y, font, color, align = "left") => {
    c.font = font; c.fillStyle = color; c.textAlign = align; c.fillText(text, x, y);
  };
  const panel = (x, y, w, h) => { c.fillStyle = COLORS.panel; c.beginPath(); c.roundRect(x, y, w, h, 20); c.fill(); };
  const fit = (text, font, width) => {
    c.font = font;
    let max = [...text].length;
    let out = text;
    while (c.measureText(out).width > width && max > 4) out = shorten(text, --max);
    return out;
  };

  write(CLUB, PAD, 100, `700 40px ${display}`, COLORS.gold);
  write(r.title, PAD, 180, `800 80px ${display}`, COLORS.text);
  write(r.channel, PAD, 228, `400 32px ${body}`, COLORS.soft);

  const figures = [["Bereik", r.figures.reach], ["Interacties", r.figures.interactions], ["Posts", r.figures.posts]];
  const cw = (W - 2 * PAD - 2 * 20) / 3;
  figures.forEach(([label, f], i) => {
    const x = PAD + i * (cw + 20);
    panel(x, 268, cw, 170);
    write(label, x + 28, 314, `400 28px ${body}`, COLORS.soft);
    write(num(f.value), x + 28, 380, `800 68px ${display}`, COLORS.text);
    if (f.change != null) write(changeText(f.change), x + 28, 418, `600 26px ${body}`, f.change >= 0 ? COLORS.good : COLORS.bad);
  });

  let y = 470;
  for (const [title, posts, color] of sections) {
    write(title, PAD, y + 56, `700 44px ${display}`, color);
    y += 90;
    for (const p of posts) {
      write(formatScore(p.score), PAD, y + 56, `800 60px ${display}`, color);
      const x = PAD + 170;
      const font = `600 32px ${body}`;
      write(fit(shorten(p.caption, 80), font, W - x - PAD), x, y + 34, font, COLORS.text);
      write(`${PLATFORM_LABELS[p.platform]}, ${dateText(p.created_at)} · ${numbersOf(p)}`, x, y + 76, `400 27px ${body}`, COLORS.soft);
      y += 126;
    }
  }
  if (tipLines.length) {
    panel(PAD, y + 20, W - 2 * PAD, 40 + tipLines.length * 44);
    tipLines.forEach((l, i) => write(l, PAD + 32, y + 72 + i * 44, `600 32px ${body}`, COLORS.gold));
  }

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  return new File([blob], "social-media-rapport.png", { type: "image/png" });
}
