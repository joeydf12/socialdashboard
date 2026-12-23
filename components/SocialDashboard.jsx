"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, ExternalLink, Facebook, Instagram, Lightbulb, LogOut, RefreshCw, Share2, TrendingDown, TrendingUp } from "lucide-react";
import { useSocialData } from "@/lib/useSocialData";
import { useGrowthData } from "@/lib/useGrowthData";
import { getSupabaseBrowser } from "@/lib/supabaseBrowser";
import { findTips, formatScore, groupBy, MIN_BASELINE, MIN_GROUP, PLATFORM_LABELS, scorePosts, summarise, TYPE_LABELS } from "@/lib/analyse";
import { buildReport, changeText, CLUB, dateText, num, PERIODS, postText, reportText, shorten } from "@/lib/report";
import { reportImage } from "@/lib/shareImage";
import ShareDialog from "@/components/ShareDialog";
import ConnectionTab from "@/components/ConnectionTab";

const TABS = [["overzicht", "Overzicht"], ["posts", "Alle posts"], ["werkt", "Wat werkt"], ["groei", "Volgers"], ["koppeling", "Koppeling"]];
const VERDICTS = { topper: "Topper", normaal: "Normaal", zwak: "Bleef achter", vers: "Nog te vers", onbekend: "Te weinig cijfers" };
const PLATFORM_ICONS = { instagram: Instagram, facebook: Facebook };
const LINE_COLORS = { instagram: "#B9770E", facebook: "#2F6F9F" };

function PostRow({ post, onShare }) {
  const [broken, setBroken] = useState(false);
  const Icon = PLATFORM_ICONS[post.platform];
  const details = [
    ["bereik", post.reach], ["likes", post.likes], ["reacties", post.comments],
    ["gedeeld", post.shares], ["bewaard", post.saves], ["kliks", post.clicks],
  ].filter(([, v]) => v != null);
  return (
    <li className="post">
      <div className="thumb">
        {post.image && !broken ? <img src={post.image} alt="" loading="lazy" onError={() => setBroken(true)} /> : <Icon size={22} />}
      </div>
      <div className="post-main">
        <p className="caption">{shorten(post.caption, 110)}</p>
        <p className="muted small"><Icon size={13} aria-hidden /> {PLATFORM_LABELS[post.platform]}, {dateText(post.created_at)} · {TYPE_LABELS[post.type] || post.type}</p>
        <p className="small numbers">{details.length ? details.map(([label, v]) => <span key={label}><b>{num(v)}</b> {label}</span>) : "Geen cijfers"}</p>
      </div>
      <div className="post-side">
        <span className={`verdict ${post.verdict}`}>
          {post.score != null && post.verdict !== "vers" && <b>{formatScore(post.score)}</b>}
          {VERDICTS[post.verdict]}
        </span>
        <span className="row">
          {post.permalink && <a className="icon-btn" href={post.permalink} target="_blank" rel="noreferrer" aria-label="Post openen"><ExternalLink size={17} /></a>}
          <button className="icon-btn" onClick={() => onShare(post)} aria-label="Post delen"><Share2 size={17} /></button>
        </span>
      </div>
    </li>
  );
}

function Figure({ label, value, change }) {
  return (
    <div className="card figure">
      <span className="muted">{label}</span>
      <strong>{num(value)}</strong>
      {change != null && <span className={change >= 0 ? "good-text" : "bad-text"}>{changeText(change)} <span className="muted wide">t.o.v. vorige periode</span></span>}
    </div>
  );
}

function Overview({ posts, days, accounts, platform, onShare }) {
  const s = useMemo(() => summarise(posts, days), [posts, days]);
  const tips = useMemo(() => findTips(posts).slice(0, 3), [posts]);
  const followers = Object.entries(accounts).filter(([k, a]) => a.followers != null && (!platform || k === platform));
  return (
    <div className="stack">
      <div className="figures">
        <Figure label="Bereik (alle posts opgeteld)" {...s.figures.reach} />
        <Figure label="Interacties" {...s.figures.interactions} />
        <Figure label="Posts" {...s.figures.posts} />
        {followers.map(([k, a]) => <Figure key={k} label={`Volgers ${PLATFORM_LABELS[k]}`} value={a.followers} />)}
      </div>
      <div className="columns">
        <section className="card">
          <h2><TrendingUp size={18} className="good-text" /> Best gescoord</h2>
          {s.best.length ? <ul className="posts">{s.best.map((p) => <PostRow key={p.id} post={p} onShare={onShare} />)}</ul> : <p className="muted">Geen posts boven normaal in deze periode.</p>}
        </section>
        <section className="card">
          <h2><TrendingDown size={18} className="bad-text" /> Bleef achter</h2>
          {s.worst.length ? <ul className="posts">{s.worst.map((p) => <PostRow key={p.id} post={p} onShare={onShare} />)}</ul> : <p className="muted">Geen posts onder normaal in deze periode.</p>}
        </section>
      </div>
      {tips.length > 0 && (
        <section className="card">
          <h2><Lightbulb size={18} className="gold-text" /> Wat opvalt</h2>
          <ul className="tips">{tips.map((t) => <li key={t.text}>{t.text}</li>)}</ul>
        </section>
      )}
    </div>
  );
}

// Posts without a verdict yet go last, whichever way the score is sorted.
const judged = (p, missing) => (p.score == null || p.verdict === "vers" ? missing : p.score);
const SORTS = {
  nieuw: ["Nieuwste eerst", (a, b) => b.created_at.localeCompare(a.created_at)],
  score: ["Beste score", (a, b) => judged(b, -1) - judged(a, -1)],
  laag: ["Laagste score", (a, b) => judged(a, 1e9) - judged(b, 1e9)],
  bereik: ["Meeste bereik", (a, b) => (b.reach ?? -1) - (a.reach ?? -1)],
  interacties: ["Meeste interacties", (a, b) => (b.interactions ?? -1) - (a.interactions ?? -1)],
};

function Posts({ posts, days, onShare }) {
  const [sort, setSort] = useState("score");
  const [verdict, setVerdict] = useState("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(30);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return summarise(posts, days).current
      .filter((p) => (!verdict || p.verdict === verdict) && (!q || p.caption.toLowerCase().includes(q)))
      .sort(SORTS[sort][1]);
  }, [posts, days, sort, verdict, query]);
  return (
    <section className="card">
      <div className="filters">
        <input type="search" placeholder="Zoek op team, sponsor…" aria-label="Zoek in posts" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Sorteren" value={sort} onChange={(e) => setSort(e.target.value)}>{Object.entries(SORTS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}</select>
        <select aria-label="Resultaat" value={verdict} onChange={(e) => setVerdict(e.target.value)}>
          <option value="">Alle resultaten</option>
          {Object.entries(VERDICTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
      </div>
      <p className="muted small">{list.length} posts</p>
      <ul className="posts">{list.slice(0, limit).map((p) => <PostRow key={p.id} post={p} onShare={onShare} />)}</ul>
      {list.length > limit && <button className="btn" onClick={() => setLimit(limit + 30)}>Meer tonen</button>}
    </section>
  );
}

function Groups({ title, posts, field }) {
  const groups = useMemo(() => groupBy(posts, field), [posts, field]);
  const max = Math.max(2, ...groups.map((g) => g.score));
  return (
    <section className="card">
      <h2>{title}</h2>
      {!groups.length && <p className="muted">Nog te weinig cijfers.</p>}
      <ul className="bars" style={{ "--normal": `${100 / max}%` }}>
        {groups.map((g) => (
          <li key={g.name} className={g.enough ? "" : "thin"}>
            <span className="bar-label">{TYPE_LABELS[g.name] || g.name} <span className="muted small">{g.count} {g.count === 1 ? "post" : "posts"}{!g.enough && ", te weinig"}</span></span>
            <span className="track"><span className={`fill ${g.score >= 1.1 ? "up" : g.score <= 0.9 ? "down" : ""}`} style={{ width: `${(g.score / max) * 100}%` }} /></span>
            <b>{formatScore(g.score)}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

function WhatWorks({ posts }) {
  return (
    <div className="stack">
      <p className="muted">Het streepje bij 1× is een gewone post bij ons. Alle bewaarde posts tellen mee, ongeacht de gekozen periode. Onder de {MIN_GROUP} posts zegt een balk nog weinig.</p>
      <div className="columns">
        <Groups title="Onderwerp" posts={posts} field="theme" />
        <Groups title="Soort post" posts={posts} field="type" />
        <Groups title="Dag" posts={posts} field="weekday" />
        <Groups title="Moment van de dag" posts={posts} field="slot" />
      </div>
    </div>
  );
}

function FollowerChart({ history, platform }) {
  const rows = history.filter((h) => h[platform] != null);
  const first = rows[0];
  const last = rows.at(-1);
  const diff = rows.length > 1 ? last[platform] - first[platform] : null;
  const day = (d) => new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "short" });
  return (
    <section className="card">
      <h2>{PLATFORM_LABELS[platform]}</h2>
      {last && <p><strong className="big">{num(last[platform])}</strong> {diff != null && <span className="muted">{diff >= 0 ? "+" : "−"}{num(Math.abs(diff))} sinds {day(first.date)}</span>}</p>}
      {rows.length < 2 ? <p className="muted">Er {rows.length ? "is pas 1 meting" : "zijn nog geen metingen"}. De lijn verschijnt vanaf 2 dagen.</p> : (
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={rows.map((r) => ({ ...r, t: Date.parse(r.date) }))} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#E7E3D6" vertical={false} />
            <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={day} tick={{ fontSize: 12, fill: "#5C6B62" }} tickLine={false} axisLine={{ stroke: "#DAD6C7" }} minTickGap={40} />
            <YAxis domain={["auto", "auto"]} allowDecimals={false} tick={{ fontSize: 12, fill: "#5C6B62" }} tickLine={false} axisLine={false} width={44} />
            <Tooltip labelFormatter={day} formatter={(v) => [num(v), "Volgers"]} />
            <Line dataKey={platform} stroke={LINE_COLORS[platform]} strokeWidth={2} dot={rows.length < 15} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </section>
  );
}

function ReportDialog({ posts, days, platform, onClose }) {
  const [withWorst, setWithWorst] = useState(true);
  const report = useMemo(() => buildReport(posts, { days, platform, withWorst }), [posts, days, platform, withWorst]);
  const makeImage = useCallback(() => reportImage(report), [report]);
  return (
    <ShareDialog title={`Rapport delen: ${report.title.toLowerCase()}`} text={reportText(report)} makeImage={makeImage} onClose={onClose}>
      <label className="check"><input type="checkbox" checked={withWorst} onChange={(e) => setWithWorst(e.target.checked)} /> Ook laten zien wat achterbleef</label>
    </ShareDialog>
  );
}

export default function SocialDashboard() {
  const [tab, setTab] = useState("overzicht");
  const [days, setDays] = useState(30);
  const [platform, setPlatform] = useState("");
  const [sharing, setSharing] = useState(null);
  const { data, error, loading, refresh, reload } = useSocialData();
  const growth = useGrowthData();
  const router = useRouter();

  const scored = useMemo(() => scorePosts(data?.posts || []), [data]);
  const posts = useMemo(() => (platform ? scored.filter((p) => p.platform === platform) : scored), [scored, platform]);
  const showPosts = ["overzicht", "posts", "werkt"].includes(tab);
  const thin = ["instagram", "facebook"].filter((k) => { const n = scored.filter((p) => p.platform === k).length; return n > 0 && n < MIN_BASELINE; });

  async function logout() {
    await getSupabaseBrowser().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      <header className="top">
        <div className="wrap">
          <div className="row between">
            <div>
              <p className="club">{CLUB}</p>
              <h1>Social media</h1>
            </div>
            <div className="row">
              <button className="top-btn" onClick={refresh} disabled={loading} aria-label="Ververs"><RefreshCw size={16} className={loading ? "spin" : ""} /><span className="wide">Ververs</span></button>
              <button className="top-btn" onClick={logout} aria-label="Uitloggen"><LogOut size={16} /><span className="wide">Uitloggen</span></button>
            </div>
          </div>
          <p className="synced">{data?.syncedAt ? `Bijgewerkt op ${new Date(data.syncedAt).toLocaleString("nl-NL", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}` : loading ? "Cijfers ophalen…" : "Nog niet bijgewerkt"}</p>
          <nav className="tabs">{TABS.map(([id, label]) => <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>{label}</button>)}</nav>
        </div>
      </header>

      <main className="wrap">
        {(error || data?.warnings?.length > 0) && (
          <div className="alert" role="alert">
            <AlertTriangle size={18} />
            <div>{(error ? [error] : data.warnings).map((w) => <p key={w}>{w}</p>)}{tab !== "koppeling" && <button className="link" onClick={() => setTab("koppeling")}>Bekijk de koppeling</button>}</div>
          </div>
        )}

        {showPosts && scored.length > 0 && (
          <div className="toolbar">
            {tab !== "werkt" && <div className="chips" role="group" aria-label="Periode">{PERIODS.map((p) => <button key={p.days} aria-pressed={days === p.days} onClick={() => setDays(p.days)}>{p.label}</button>)}</div>}
            <div className="chips" role="group" aria-label="Kanaal">{[["", "Beide"], ["instagram", "Instagram"], ["facebook", "Facebook"]].map(([k, label]) => <button key={k} aria-pressed={platform === k} onClick={() => setPlatform(k)}>{label}</button>)}</div>
            {tab !== "werkt" && <button className="btn primary push" onClick={() => setSharing({ report: true })}><Share2 size={18} /> Deel in de groepsapp</button>}
          </div>
        )}

        {showPosts && thin.length > 0 && <p className="muted">Voor {thin.map((k) => PLATFORM_LABELS[k]).join(" en ")} zijn er minder dan {MIN_BASELINE} posts. Daarom is er nog geen score.</p>}

        {showPosts && !scored.length && (loading
          ? <p className="card muted">Posts ophalen bij Meta. Dit kan een halve minuut duren.</p>
          : <section className="card"><h2>Nog geen posts</h2><p>Zet de koppeling met Meta aan of voeg een exportbestand toe.</p><button className="btn primary" onClick={() => setTab("koppeling")}>Naar Koppeling</button></section>)}

        {scored.length > 0 && tab === "overzicht" && <Overview posts={posts} days={days} accounts={data.accounts} platform={platform} onShare={(post) => setSharing({ post })} />}
        {scored.length > 0 && tab === "posts" && <Posts posts={posts} days={days} onShare={(post) => setSharing({ post })} />}
        {scored.length > 0 && tab === "werkt" && <WhatWorks posts={posts} />}
        {tab === "groei" && (growth.loading ? <p className="muted">Laden…</p> : growth.error ? <p className="card bad-text">{growth.error}</p> : <div className="columns"><FollowerChart history={growth.history} platform="instagram" /><FollowerChart history={growth.history} platform="facebook" /></div>)}
        {tab === "koppeling" && <ConnectionTab onImported={reload} />}

        {showPosts && scored.length > 0 && <p className="muted small foot">Score: bereik en interacties vergeleken met een gewone post van ons op hetzelfde kanaal in het afgelopen halfjaar. 2× is twee keer zo goed. Posts jonger dan 2 dagen krijgen nog geen oordeel.</p>}
      </main>

      {sharing?.report && <ReportDialog posts={posts} days={days} platform={platform} onClose={() => setSharing(null)} />}
      {sharing?.post && <ShareDialog title="Post delen" text={postText(sharing.post)} onClose={() => setSharing(null)} />}
    </>
  );
}
