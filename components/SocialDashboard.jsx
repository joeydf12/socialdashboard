"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, BarChart, Bar, Cell
} from "recharts";
import {
  Instagram, Facebook, MessageCircle, Heart, Eye, TrendingUp, TrendingDown,
  Users, CalendarClock, Radio, Trophy, Lightbulb, Repeat, ArrowUp, ArrowDown,
  Image, Video, Layers, Music2, AlertTriangle, LogOut
} from "lucide-react";
import { useSocialData } from "@/lib/useSocialData";
import { useGrowthData } from "@/lib/useGrowthData";
import { getSupabaseBrowser } from "@/lib/supabaseBrowser";

const C = {
  pitch: "#16332A",
  pitchDark: "#0D1F19",
  chalk: "#F6F4EC",
  card: "#FFFEFA",
  gold: "#D6A437",
  goldSoft: "#E9C878",
  ink: "#20302A",
  muted: "#6D7C73",
  line: "#DAD6C7",
  live: "#C1442D",
  win: "#3F7D4E",
  loss: "#B5482F",
  draw: "#B08B2E",
};

const PLATFORM_ICON = { instagram: Instagram, facebook: Facebook, tiktok: Music2 };
const PLATFORM_COLOR = { instagram: "#D6A437", facebook: "#5B8AA6", tiktok: "#20302A" };

function Icon({ platform, size = 14 }) {
  const I = PLATFORM_ICON[platform] || Radio;
  return <I size={size} color={PLATFORM_COLOR[platform]} strokeWidth={2} />;
}

/* ---------- data that Meta's Graph API doesn't provide -----------
   Follower counts and recent-post reach/engagement now come live from
   /api/social-data (Facebook Page + Instagram Business Account). Growth
   history comes live from /api/growth-data (daily Supabase snapshots).
   Everything below still has no data source and stays manually maintained
   test data until there's one. */

const reachSplit = [
  { week: "Wk 5", volgers: 1120, nieuw: 480 },
  { week: "Wk 6", volgers: 1240, nieuw: 610 },
  { week: "Wk 7", volgers: 1180, nieuw: 890 },
  { week: "Wk 8", volgers: 1360, nieuw: 1040 },
];

const heatmap = {
  days: ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"],
  slots: ["Ochtend", "Middag", "Avond"],
  values: [
    [20, 35, 55], [18, 30, 48], [22, 38, 60], [25, 40, 65],
    [30, 45, 72], [40, 58, 62], [35, 30, 90],
  ],
};

// Static ordering/icons for the content-type card — the percentages
// themselves are computed live from fetched Instagram media below.
const CONTENT_TYPE_ORDER = [
  { type: "Foto", mediaType: "IMAGE", icon: Image },
  { type: "Video", mediaType: "VIDEO", icon: Video },
  { type: "Carrousel", mediaType: "CAROUSEL_ALBUM", icon: Layers },
];

// No API provides a posting target — this is a deliberate choice, so it
// stays a manual constant. The count itself is computed live below.
const WEEKLY_POST_GOAL = 4;

// Sponsor names have no API source; add the names exactly as they appear
// in your captions and mentions/reach get computed live from real posts.
const SPONSOR_NAMES = [];

// Team names (JO/MO-teams, "1e/2e/3e elftal", Dames/Heren) are detected
// directly in caption text, so no manual team list is needed.
const TEAM_REGEXES = [
  /\bJO\d{1,2}(?:-\d)?\b/gi,
  /\bMO\d{1,2}(?:-\d)?\b/gi,
  /\bO\d{1,2}(?:-\d)?\b/gi,
  /\b\d(?:e|de)\s+elftal\b/gi,
  /\bDames(?:\s*\d+)?\b/gi,
  /\bHeren(?:\s*\d+)?\b/gi,
];

const matchResults = [
  { id: 1, opponent: "SV Grensland", result: "W", score: "3-1", engagement: 214 },
  { id: 2, opponent: "DVC", result: "L", score: "0-2", engagement: 96 },
  { id: 3, opponent: "Sportlust", result: "D", score: "2-2", engagement: 141 },
  { id: 4, opponent: "RKC Boys", result: "W", score: "4-0", engagement: 258 },
];

const ideas = [
  { text: "Iets doen met de scheidsrechters van dit seizoen", tag: "Community" },
  { text: "Reel: 'een dag uit het leven van de grasmaaier'", tag: "TikTok" },
  { text: "AutoService Linders nog eens apart uitlichten", tag: "Sponsor" },
  { text: "Q&A met de nieuwe trainer voor het seizoen", tag: "Content" },
];

const recurring = [
  { name: "Opstelling van de week", day: "Zaterdag, 10:00", platform: "instagram" },
  { name: "Wedstrijdverslag", day: "Zondag, 17:00", platform: "facebook" },
  { name: "Trainingsupdate", day: "Woensdag, 19:00", platform: "instagram" },
];

const momCompare = [
  { label: "Volgers", now: 1392, prev: 1265 },
  { label: "Gem. bereik / post", now: 2460, prev: 2280 },
  { label: "Engagement rate", now: 6.1, prev: 5.4, unit: "%" },
  { label: "Posts geplaatst", now: 17, prev: 15 },
];

const TABS = [
  { id: "overzicht", label: "Overzicht" },
  { id: "groei", label: "Groei" },
  { id: "content", label: "Content" },
  { id: "club", label: "Club" },
  { id: "planning", label: "Planning" },
];

/* ---------- small building blocks ---------- */

function Card({ children, style }) {
  return (
    <div className="sd-card" style={{
      background: C.card, border: `1px solid ${C.line}`, borderRadius: "12px",
      padding: "20px", ...style,
    }}>
      {children}
    </div>
  );
}

function DataBadge({ live }) {
  return (
    <span style={{
      fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em",
      color: live ? C.win : C.muted, border: `1px solid ${live ? C.win : C.line}`,
      borderRadius: "999px", padding: "2px 7px", whiteSpace: "nowrap",
    }}>
      {live ? "Live" : "Testdata"}
    </span>
  );
}

function SectionTitle({ children, icon: I, live }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "14px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        {I && <I size={16} color={C.gold} />}
        <h2 className="sd-display" style={{ fontSize: "18px", fontWeight: 700, margin: 0 }}>{children}</h2>
      </div>
      {live !== undefined && <DataBadge live={live} />}
    </div>
  );
}

function pct(now, prev) {
  const d = ((now - prev) / prev) * 100;
  return d;
}

function engagementRate(reach, interactions) {
  if (!reach || interactions == null) return "—";
  return ((interactions / reach) * 100).toFixed(1) + "%";
}

function computeContentTypeStats(media) {
  const stats = {};
  media.forEach((m) => {
    const key = m.mediaType;
    if (!stats[key]) stats[key] = { count: 0, rateSum: 0, withData: 0 };
    stats[key].count += 1;
    if (m.reach && m.interactions != null) {
      stats[key].rateSum += (m.interactions / m.reach) * 100;
      stats[key].withData += 1;
    }
  });
  return stats;
}

function countPostsThisWeek(posts) {
  const now = new Date();
  const dayIndex = (now.getDay() + 6) % 7; // Monday = 0
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayIndex);
  monday.setHours(0, 0, 0, 0);
  return posts.filter((p) => p.timestamp && new Date(p.timestamp) >= monday).length;
}

function extractTeamMentions(posts) {
  const stats = {};
  posts.forEach(({ caption, reach, interactions }) => {
    if (!caption) return;
    const found = new Set();
    TEAM_REGEXES.forEach((re) => {
      const matches = caption.match(re) || [];
      matches.forEach((m) => found.add(m.trim()));
    });
    found.forEach((label) => {
      if (!stats[label]) stats[label] = { posts: 0, rateSum: 0, withData: 0 };
      stats[label].posts += 1;
      if (reach && interactions != null) {
        stats[label].rateSum += (interactions / reach) * 100;
        stats[label].withData += 1;
      }
    });
  });
  return stats;
}

function extractSponsorMentions(posts, names) {
  const stats = {};
  names.forEach((name) => {
    stats[name] = { mentions: 0, reach: 0 };
  });
  posts.forEach(({ caption, reach }) => {
    if (!caption) return;
    names.forEach((name) => {
      if (caption.toLowerCase().includes(name.toLowerCase())) {
        stats[name].mentions += 1;
        stats[name].reach += reach || 0;
      }
    });
  });
  return stats;
}

function buildCurrentMonthCalendar(postsWithPlatform) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0

  const postsByDay = {};
  postsWithPlatform.forEach(({ timestamp, platform }) => {
    if (!timestamp) return;
    const d = new Date(timestamp);
    if (d.getFullYear() !== year || d.getMonth() !== month) return;
    const day = d.getDate();
    if (!postsByDay[day]) postsByDay[day] = [];
    if (!postsByDay[day].some((p) => p.platform === platform)) postsByDay[day].push({ platform });
  });

  return {
    monthLabel: now.toLocaleDateString("nl-NL", { month: "long", year: "numeric" }),
    today: now.getDate(),
    days: Array.from({ length: daysInMonth }, (_, i) => i + 1),
    leadingBlanks,
    postsByDay,
  };
}

/* ---------- main ---------- */

export default function SocialDashboardV2() {
  const [tab, setTab] = useState("overzicht");
  const { data, error, loading } = useSocialData();
  const { history: growthHistory, error: growthError, loading: growthLoading } = useGrowthData();
  const router = useRouter();
  const maxHeat = Math.max(...heatmap.values.flat());

  async function handleLogout() {
    const supabase = getSupabaseBrowser();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const platformCards = [
    { platform: "instagram", label: "Instagram", value: data?.instagram?.followers ?? null, live: true },
    { platform: "facebook", label: "Facebook", value: data?.facebook?.followers ?? null, live: true },
    { platform: "tiktok", label: "TikTok", value: null, live: false },
  ];

  const igMedia = data?.instagram?.media || [];
  const fbPosts = data?.facebook?.posts || [];

  // Prefer real reach when the insights permission is present; otherwise
  // fall back to likes + comments (available without extra permissions)
  // so this card isn't empty while that token upgrade is pending.
  const topPosts = [
    ...igMedia.map((m) => {
      const hasReach = m.reach != null;
      const likeComment = (m.likeCount ?? 0) + (m.commentsCount ?? 0);
      return {
        id: `ig-${m.id}`,
        platform: "instagram",
        caption: m.caption || "(geen caption)",
        metric: hasReach
          ? `${m.reach.toLocaleString("nl-NL")} bereik · ${engagementRate(m.reach, m.interactions)}`
          : `${(m.likeCount ?? 0).toLocaleString("nl-NL")} likes · ${(m.commentsCount ?? 0).toLocaleString("nl-NL")} reacties`,
        sortValue: hasReach ? m.reach : likeComment,
      };
    }),
    ...fbPosts.map((p) => {
      const hasReach = p.reach != null;
      return {
        id: `fb-${p.id}`,
        platform: "facebook",
        caption: p.caption || "(geen tekst)",
        metric: hasReach ? `${p.reach.toLocaleString("nl-NL")} bereik · ${engagementRate(p.reach, p.interactions)}` : null,
        sortValue: hasReach ? p.reach : 0,
      };
    }),
  ]
    .filter((p) => p.sortValue > 0)
    .sort((a, b) => b.sortValue - a.sortValue)
    .slice(0, 5);

  // Combined caption/timestamp/reach/platform view of every fetched post,
  // used to derive the content-type, weekly-count, team-, sponsor- and
  // calendar-stats below.
  const allPosts = [
    ...igMedia.map((m) => ({ caption: m.caption, reach: m.reach, interactions: m.interactions, timestamp: m.timestamp, platform: "instagram" })),
    ...fbPosts.map((p) => ({ caption: p.caption, reach: p.reach, interactions: p.interactions, timestamp: p.createdAt, platform: "facebook" })),
  ];

  const contentTypeStats = computeContentTypeStats(igMedia);
  const postsThisWeek = countPostsThisWeek(allPosts);
  const teamStats = extractTeamMentions(allPosts);
  const sponsorStats = extractSponsorMentions(allPosts, SPONSOR_NAMES);
  const calendar = buildCurrentMonthCalendar(allPosts);

  return (
    <div style={{
      background: C.chalk, minHeight: "100%", fontFamily: "'Barlow','Helvetica Neue',sans-serif",
      color: C.ink, paddingBottom: "40px",
    }}>
      {/* Header */}
      <div style={{
        background: `linear-gradient(135deg, ${C.pitch} 0%, ${C.pitchDark} 100%)`,
        padding: "24px 28px 0 28px", color: C.chalk,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "18px" }}>
          <div>
            <div className="sd-display" style={{ fontSize: "13px", letterSpacing: "0.18em", color: C.goldSoft, fontWeight: 700, textTransform: "uppercase", marginBottom: "4px" }}>
              vv Grensland &nbsp;·&nbsp; Social overzicht
            </div>
            <h1 className="sd-display" style={{ fontSize: "30px", fontWeight: 800, margin: 0 }}>
              Wat er speelt, in één oogopslag
            </h1>
          </div>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "16px" }}>
            <div style={{ fontSize: "13px", color: C.line, textAlign: "right" }}>
              {loading ? "Live data laden…" : error ? "Live koppeling niet beschikbaar" : "Badges per kaart tonen wat live is en wat testdata"}
              <br /><span style={{ color: C.chalk, fontWeight: 600 }}>vandaag, 11 aug</span>
            </div>
            <button
              onClick={handleLogout}
              style={{
                display: "flex", alignItems: "center", gap: "6px", cursor: "pointer",
                background: "transparent", border: `1px solid ${C.line}`, borderRadius: "8px",
                padding: "6px 10px", color: C.chalk, fontSize: "12.5px", fontWeight: 600,
              }}
            >
              <LogOut size={13} /> Uitloggen
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: "4px" }}>
          {TABS.map((t) => (
            <button key={t.id} className="sd-tabbtn" onClick={() => setTab(t.id)} style={{
              padding: "10px 18px", fontSize: "15px", fontWeight: 600, letterSpacing: "0.02em",
              color: tab === t.id ? C.pitchDark : C.line,
              background: tab === t.id ? C.chalk : "transparent",
              borderRadius: "8px 8px 0 0",
            }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: "22px 28px" }}>

        {error && (
          <Card style={{
            marginBottom: "20px", borderColor: C.loss, display: "flex", alignItems: "flex-start", gap: "10px",
          }}>
            <AlertTriangle size={18} color={C.loss} style={{ flexShrink: 0, marginTop: "2px" }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: "14px", marginBottom: "2px" }}>
                Kon geen live data ophalen bij Meta
              </div>
              <div style={{ fontSize: "13px", color: C.muted }}>
                {error} — het dashboard toont hieronder testdata/leeg totdat dit is opgelost (bijv. een verlopen access token).
              </div>
            </div>
          </Card>
        )}

        {/* ---------------- OVERZICHT ---------------- */}
        {tab === "overzicht" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

            {/* 1. Followers per platform */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px,1fr))", gap: "16px" }}>
              {platformCards.map((p) => (
                <Card key={p.platform}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <Icon platform={p.platform} size={18} />
                      <span style={{ fontSize: "13px", color: C.muted, fontWeight: 600 }}>{p.label}</span>
                    </div>
                    <DataBadge live={p.live} />
                  </div>
                  <div className="sd-display" style={{ fontSize: "32px", fontWeight: 700 }}>
                    {p.value != null ? p.value.toLocaleString("nl-NL") : loading && p.live ? "…" : "—"}
                  </div>
                  {p.live && p.value == null && !loading && (
                    <div style={{ fontSize: "12px", color: C.muted, marginTop: "6px" }}>Geen data ontvangen</div>
                  )}
                  {!p.live && (
                    <div style={{ fontSize: "12px", color: C.muted, marginTop: "6px" }}>Nog niet gekoppeld</div>
                  )}
                </Card>
              ))}
            </div>

            {/* Profile info, pulled live but with no other home in the layout */}
            <Card>
              <SectionTitle icon={Users} live={true}>Profiel</SectionTitle>
              {loading && <div style={{ fontSize: "13px", color: C.muted }}>Live data laden…</div>}
              {!loading && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px,1fr))", gap: "16px" }}>
                  <div>
                    <div style={{ fontSize: "12px", color: C.muted, marginBottom: "4px" }}>Instagram bio</div>
                    <div style={{ fontSize: "13.5px" }}>{data?.instagram?.biography || "—"}</div>
                    {data?.instagram?.website && (
                      <a href={data.instagram.website} target="_blank" rel="noreferrer" style={{ fontSize: "12.5px", color: C.gold }}>
                        {data.instagram.website}
                      </a>
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: "12px", color: C.muted, marginBottom: "4px" }}>Instagram volgt / totaal posts</div>
                    <div className="sd-display" style={{ fontSize: "20px", fontWeight: 700 }}>
                      {data?.instagram?.follows != null ? data.instagram.follows.toLocaleString("nl-NL") : "—"}
                      <span style={{ color: C.muted, fontSize: "14px" }}> volgt · </span>
                      {data?.instagram?.mediaCount != null ? data.instagram.mediaCount.toLocaleString("nl-NL") : "—"}
                      <span style={{ color: C.muted, fontSize: "14px" }}> posts totaal</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: "12px", color: C.muted, marginBottom: "4px" }}>Facebook Page</div>
                    <div style={{ fontSize: "13.5px" }}>{data?.facebook?.category || "—"}</div>
                    <div style={{ fontSize: "12.5px", color: C.muted, marginTop: "2px" }}>
                      {data?.facebook?.talkingAboutCount != null ? `${data.facebook.talkingAboutCount} mensen praten hierover` : ""}
                      {data?.facebook?.ratingCount ? ` · ${data.facebook.overallStarRating}★ (${data.facebook.ratingCount} reviews)` : ""}
                    </div>
                  </div>
                </div>
              )}
            </Card>

            {/* 23. Month-over-month */}
            <Card>
              <SectionTitle icon={TrendingUp} live={false}>Deze maand vs. vorige maand</SectionTitle>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px,1fr))", gap: "16px" }}>
                {momCompare.map((m) => {
                  const d = pct(m.now, m.prev);
                  return (
                    <div key={m.label}>
                      <div style={{ fontSize: "12px", color: C.muted, marginBottom: "4px" }}>{m.label}</div>
                      <div className="sd-display" style={{ fontSize: "24px", fontWeight: 700 }}>
                        {m.now.toLocaleString("nl-NL")}{m.unit || ""}
                      </div>
                      <div style={{
                        fontSize: "12px", color: d >= 0 ? C.win : C.loss, display: "flex",
                        alignItems: "center", gap: "3px", marginTop: "3px",
                      }}>
                        {d >= 0 ? <ArrowUp size={11} /> : <ArrowDown size={11} />}
                        {Math.abs(d).toFixed(1)}% (was {m.prev.toLocaleString("nl-NL")}{m.unit || ""})
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "20px" }}>
              {/* 5. Best time heatmap */}
              <Card>
                <SectionTitle icon={CalendarClock} live={false}>Beste moment om te posten</SectionTitle>
                <div style={{ display: "grid", gridTemplateColumns: "60px repeat(7,1fr)", gap: "4px", fontSize: "11px" }}>
                  <div />
                  {heatmap.days.map((d) => (
                    <div key={d} style={{ textAlign: "center", color: C.muted, fontWeight: 600 }}>{d}</div>
                  ))}
                  {heatmap.slots.map((slot, si) => (
                    <React.Fragment key={slot}>
                      <div style={{ color: C.muted, alignSelf: "center" }}>{slot}</div>
                      {heatmap.values.map((day, di) => {
                        const v = day[si];
                        const alpha = 0.15 + 0.75 * (v / maxHeat);
                        return (
                          <div key={di} title={`${v}`} style={{
                            aspectRatio: "1", borderRadius: "5px",
                            background: `rgba(214,164,55,${alpha.toFixed(2)})`,
                          }} />
                        );
                      })}
                    </React.Fragment>
                  ))}
                </div>
                <div style={{ fontSize: "12px", color: C.muted, marginTop: "10px" }}>
                  Donkerder = hogere gemiddelde engagement op dat moment. Piek: zondagavond.
                </div>
              </Card>

              {/* 9. Weekly goal */}
              <Card>
                <SectionTitle icon={Trophy} live={true}>Posts deze week</SectionTitle>
                <div className="sd-display" style={{ fontSize: "40px", fontWeight: 800 }}>
                  {loading ? "…" : postsThisWeek}<span style={{ color: C.muted, fontSize: "22px" }}> / {WEEKLY_POST_GOAL}</span>
                </div>
                <div style={{ background: C.line, borderRadius: "6px", height: "10px", marginTop: "12px", overflow: "hidden" }}>
                  <div style={{
                    width: `${Math.min(100, (postsThisWeek / WEEKLY_POST_GOAL) * 100)}%`, height: "100%",
                    background: C.gold, borderRadius: "6px",
                  }} />
                </div>
                <div style={{ fontSize: "12.5px", color: C.muted, marginTop: "10px" }}>
                  {postsThisWeek >= WEEKLY_POST_GOAL
                    ? "Streefdoel deze week gehaald."
                    : `Nog ${WEEKLY_POST_GOAL - postsThisWeek} te gaan om je streefdoel te halen.`}{" "}
                  <span style={{ color: C.muted }}>(doel is handmatig ingesteld: WEEKLY_POST_GOAL)</span>
                </div>
              </Card>
            </div>

            {/* 6. Top posts */}
            <Card>
              <SectionTitle icon={TrendingUp} live={true}>Top 5 best presterende posts</SectionTitle>
              {loading && <div style={{ fontSize: "13px", color: C.muted }}>Live posts laden…</div>}
              {!loading && topPosts.length === 0 && (
                <div style={{ fontSize: "13px", color: C.muted }}>
                  Nog geen posts met bereik- of like/reactie-data beschikbaar.
                </div>
              )}
              {topPosts.map((p, i) => (
                <div key={p.id} className="sd-row" style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0" }}>
                  <div className="sd-display" style={{ width: "22px", fontSize: "18px", fontWeight: 700, color: C.gold }}>
                    {i + 1}
                  </div>
                  <Icon platform={p.platform} />
                  <div style={{ flex: 1, fontSize: "14px" }}>{p.caption}</div>
                  <div style={{ fontSize: "12.5px", color: C.muted, textAlign: "right", minWidth: "170px" }}>
                    {p.metric}
                  </div>
                </div>
              ))}
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "10px" }}>
                Instagram-posts zonder bereikdata worden gerangschikt op likes + reacties, tot je token de insights-permissie heeft.
              </div>
            </Card>
          </div>
        )}

        {/* ---------------- GROEI ---------------- */}
        {tab === "groei" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* 2. Growth per platform */}
            <Card>
              <SectionTitle icon={Users} live={true}>Volgersgroei per platform</SectionTitle>
              {growthLoading && <div style={{ fontSize: "13px", color: C.muted }}>Live data laden…</div>}
              {!growthLoading && growthError && (
                <div style={{ fontSize: "13px", color: C.muted }}>
                  Kon groeigeschiedenis niet ophalen: {growthError}
                </div>
              )}
              {!growthLoading && !growthError && growthHistory.length < 2 && (
                <div style={{ fontSize: "13px", color: C.muted }}>
                  Nog niet genoeg dagelijkse snapshots voor een trendlijn ({growthHistory.length} tot nu toe).
                  Elke dag zet de cron-job een nieuw punt weg — kom over een paar dagen terug.
                </div>
              )}
              {!growthLoading && !growthError && growthHistory.length >= 2 && (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={growthHistory} margin={{ top: 10, right: 24, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke={C.line} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(d) => new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "short" })}
                      tick={{ fontSize: 11, fill: C.muted }} axisLine={{ stroke: C.line }} tickLine={false}
                    />
                    <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} width={40} />
                    <Tooltip
                      labelFormatter={(d) => new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "long" })}
                      contentStyle={{ borderRadius: "8px", border: `1px solid ${C.line}`, fontSize: "12.5px" }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12.5px" }} />
                    <Line type="monotone" dataKey="instagram" name="Instagram" stroke={PLATFORM_COLOR.instagram} strokeWidth={2.5} dot={{ r: 2.5 }} connectNulls />
                    <Line type="monotone" dataKey="facebook" name="Facebook" stroke={PLATFORM_COLOR.facebook} strokeWidth={2.5} dot={{ r: 2.5 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              )}
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "8px" }}>
                Elke dag een echte snapshot van je volgersaantal (Supabase). TikTok ontbreekt — geen Meta-koppeling mogelijk.
              </div>
            </Card>

            {/* 4. Reach split */}
            <Card>
              <SectionTitle icon={Eye} live={false}>Bereik: volgers vs. nieuw publiek</SectionTitle>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={reachSplit} margin={{ top: 10, right: 24, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke={C.line} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 11.5, fill: C.muted }} axisLine={{ stroke: C.line }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip contentStyle={{ borderRadius: "8px", border: `1px solid ${C.line}`, fontSize: "12.5px" }} />
                  <Legend wrapperStyle={{ fontSize: "12.5px" }} />
                  <Bar dataKey="volgers" name="Bestaande volgers" stackId="a" fill={C.pitch} radius={[0, 0, 0, 0]} />
                  <Bar dataKey="nieuw" name="Nieuw publiek" stackId="a" fill={C.gold} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "8px" }}>
                Week 7-8 laat veel nieuw publiek zien — teken van een post die buiten je vaste kring viraal ging.
              </div>
            </Card>
          </div>
        )}

        {/* ---------------- CONTENT ---------------- */}
        {tab === "content" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* 7. Content type comparison */}
            <Card>
              <SectionTitle icon={Layers} live={true}>Gemiddelde engagement per contenttype</SectionTitle>
              {loading && <div style={{ fontSize: "13px", color: C.muted }}>Live data laden…</div>}
              {!loading && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "16px" }}>
                  {CONTENT_TYPE_ORDER.map((c) => {
                    const s = contentTypeStats[c.mediaType];
                    const avg = s && s.withData > 0 ? (s.rateSum / s.withData).toFixed(1) + "%" : "—";
                    return (
                      <div key={c.type} style={{
                        border: `1px solid ${C.line}`, borderRadius: "10px", padding: "16px", textAlign: "center",
                      }}>
                        <c.icon size={20} color={C.gold} style={{ marginBottom: "8px" }} />
                        <div className="sd-display" style={{ fontSize: "26px", fontWeight: 700 }}>{avg}</div>
                        <div style={{ fontSize: "12.5px", color: C.muted, marginTop: "4px" }}>
                          {c.type}{s ? ` (${s.count})` : ""}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "12px" }}>
                Berekend uit je laatste Instagram-posts. "—" betekent nog geen bereikdata (insights-permissie) of geen posts van dat type.
              </div>
            </Card>

            {/* 22. Recurring posts */}
            <Card>
              <SectionTitle icon={Repeat} live={false}>Vaste rubrieken</SectionTitle>
              {recurring.map((r) => (
                <div key={r.name} className="sd-row" style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 0" }}>
                  <Icon platform={r.platform} />
                  <div style={{ flex: 1, fontSize: "14px" }}>{r.name}</div>
                  <div style={{ fontSize: "12.5px", color: C.gold, fontWeight: 600 }}>{r.day}</div>
                </div>
              ))}
            </Card>

            {/* 18. Team split */}
            <Card>
              <SectionTitle icon={Users} live={true}>Per team (herkend in captions)</SectionTitle>
              {loading && <div style={{ fontSize: "13px", color: C.muted }}>Live data laden…</div>}
              {!loading && Object.keys(teamStats).length === 0 && (
                <div style={{ fontSize: "13px", color: C.muted }}>
                  Nog geen teamnamen (JO/MO-nummers, "1e/2e/3e elftal", Dames/Heren) herkend in de laatste posts.
                </div>
              )}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: "14px" }}>
                {Object.entries(teamStats)
                  .sort((a, b) => b[1].posts - a[1].posts)
                  .slice(0, 8)
                  .map(([label, s]) => {
                    const avg = s.withData > 0 ? (s.rateSum / s.withData).toFixed(1) + "%" : "—";
                    return (
                      <div key={label} style={{ border: `1px solid ${C.line}`, borderRadius: "10px", padding: "14px" }}>
                        <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>{label}</div>
                        <div className="sd-display" style={{ fontSize: "22px", fontWeight: 700 }}>{avg}</div>
                        <div style={{ fontSize: "11.5px", color: C.muted }}>{s.posts} posts</div>
                      </div>
                    );
                  })}
              </div>
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "12px" }}>
                Automatisch herkend op basis van teamnaam-patronen in je captions — geen handmatige lijst nodig.
              </div>
            </Card>
          </div>
        )}

        {/* ---------------- CLUB ---------------- */}
        {tab === "club" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* 15. Results vs social */}
            <Card>
              <SectionTitle icon={Trophy} live={false}>Uitslag vs. engagement wedstrijdverslag</SectionTitle>
              {matchResults.map((m) => (
                <div key={m.id} className="sd-row" style={{ display: "flex", alignItems: "center", gap: "12px", padding: "11px 0" }}>
                  <div style={{
                    width: "30px", height: "30px", borderRadius: "6px", display: "flex", alignItems: "center",
                    justifyContent: "center", fontWeight: 700, fontSize: "13px", color: "#fff",
                    background: m.result === "W" ? C.win : m.result === "L" ? C.loss : C.draw,
                  }}>
                    {m.result}
                  </div>
                  <div style={{ flex: 1, fontSize: "14px" }}>vs {m.opponent} <span style={{ color: C.muted }}>({m.score})</span></div>
                  <div style={{ fontSize: "12.5px", color: C.muted }}>{m.engagement} interacties</div>
                </div>
              ))}
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "10px" }}>
                Overwinningen leveren gemiddeld ruim 2x zoveel interactie op dan verliespartijen.
              </div>
            </Card>

            {/* 16. Sponsor tracker */}
            <Card>
              <SectionTitle icon={Trophy} live={true}>Sponsor-vermeldingen</SectionTitle>
              {SPONSOR_NAMES.length === 0 && (
                <div style={{ fontSize: "13px", color: C.muted }}>
                  Nog geen sponsornamen ingesteld. Vul <code>SPONSOR_NAMES</code> bovenin components/SocialDashboard.jsx
                  met de namen zoals ze in je captions voorkomen om ze hier te zien.
                </div>
              )}
              {SPONSOR_NAMES.length > 0 && loading && (
                <div style={{ fontSize: "13px", color: C.muted }}>Live data laden…</div>
              )}
              {SPONSOR_NAMES.length > 0 && !loading && Object.entries(sponsorStats).map(([name, s]) => (
                <div key={name} className="sd-row" style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0" }}>
                  <div style={{ flex: 1, fontSize: "14px" }}>{name}</div>
                  <div style={{ fontSize: "12.5px", color: C.muted, minWidth: "70px" }}>{s.mentions}x genoemd</div>
                  <div style={{ fontSize: "12.5px", color: C.gold, fontWeight: 600 }}>{s.reach.toLocaleString("nl-NL")} bereik</div>
                </div>
              ))}
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "10px" }}>
                Bereik is de som van het bekende bereik van posts waarin de naam wordt genoemd.
              </div>
            </Card>
          </div>
        )}

        {/* ---------------- PLANNING ---------------- */}
        {tab === "planning" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* 19. Month calendar */}
            <Card>
              <SectionTitle icon={CalendarClock} live={true}>
                {calendar.monthLabel.charAt(0).toUpperCase() + calendar.monthLabel.slice(1)}
              </SectionTitle>
              {loading && <div style={{ fontSize: "13px", color: C.muted }}>Live data laden…</div>}
              {!loading && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: "6px" }}>
                  {["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"].map((d) => (
                    <div key={d} style={{ fontSize: "11px", color: C.muted, fontWeight: 600, textAlign: "center", marginBottom: "2px" }}>{d}</div>
                  ))}
                  {Array.from({ length: calendar.leadingBlanks }).map((_, i) => <div key={"pad" + i} />)}
                  {calendar.days.map((day) => {
                    const posts = calendar.postsByDay[day] || [];
                    return (
                      <div key={day} style={{
                        border: `1px solid ${C.line}`, borderRadius: "8px", minHeight: "56px", padding: "5px",
                        background: day === calendar.today ? "rgba(214,164,55,0.12)" : C.card,
                      }}>
                        <div style={{
                          fontSize: "11px", fontWeight: day === calendar.today ? 700 : 500,
                          color: day === calendar.today ? C.gold : C.muted, marginBottom: "4px",
                        }}>
                          {day}
                        </div>
                        <div style={{ display: "flex", gap: "3px", flexWrap: "wrap" }}>
                          {posts.map((p, i) => <Icon key={i} platform={p.platform} size={11} />)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "10px" }}>
                Toont je echte posts van deze maand tot vandaag. Toekomstige dagen blijven leeg — geplande (nog niet
                geplaatste) content zit niet in de Meta API, dat blijft een handmatige planningskeuze.
              </div>
            </Card>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              {/* 20. Idea bank */}
              <Card>
                <SectionTitle icon={Lightbulb} live={false}>Idee-bak</SectionTitle>
                {ideas.map((idea, i) => (
                  <div key={i} className="sd-row" style={{ padding: "10px 0" }}>
                    <div style={{ fontSize: "14px", marginBottom: "4px" }}>{idea.text}</div>
                    <span style={{
                      fontSize: "10.5px", color: C.gold, border: `1px solid ${C.goldSoft}`,
                      borderRadius: "999px", padding: "2px 8px", fontWeight: 600,
                    }}>
                      {idea.tag}
                    </span>
                  </div>
                ))}
              </Card>

              {/* 22 recap in planning tab too could be omitted; instead show quick recurring reminder */}
              <Card>
                <SectionTitle icon={Repeat} live={false}>Volgende vaste rubriek</SectionTitle>
                {recurring.slice(0, 3).map((r) => (
                  <div key={r.name} className="sd-row" style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 0" }}>
                    <Icon platform={r.platform} />
                    <div style={{ flex: 1, fontSize: "13.5px" }}>{r.name}</div>
                    <div style={{ fontSize: "12px", color: C.gold, fontWeight: 600 }}>{r.day}</div>
                  </div>
                ))}
              </Card>
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: "4px 28px 0 28px", fontSize: "12px", color: C.muted, textAlign: "center" }}>
        Volgers, top-posts, contenttype- en teamstatistieken zijn live via de Meta Graph API. Groei-geschiedenis, wedstrijden en planning zijn nog testdata.
      </div>
    </div>
  );
}
