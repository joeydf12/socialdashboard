import React, { useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, BarChart, Bar, Cell
} from "recharts";
import {
  Instagram, Facebook, MessageCircle, Heart, Eye, TrendingUp, TrendingDown,
  Users, CalendarClock, Radio, Trophy, Lightbulb, Repeat, ArrowUp, ArrowDown,
  Image, Video, Layers, Music2
} from "lucide-react";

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

/* ---------- test data ---------- */

const followerTotals = [
  { platform: "instagram", label: "Instagram", value: 890, prevMonth: 810 },
  { platform: "facebook", label: "Facebook", value: 340, prevMonth: 335 },
  { platform: "tiktok", label: "TikTok", value: 162, prevMonth: 120 },
];

const growthHistory = [
  { week: "Wk 1", instagram: 760, facebook: 328, tiktok: 60 },
  { week: "Wk 2", instagram: 778, facebook: 330, tiktok: 74 },
  { week: "Wk 3", instagram: 795, facebook: 331, tiktok: 89 },
  { week: "Wk 4", instagram: 810, facebook: 333, tiktok: 101 },
  { week: "Wk 5", instagram: 831, facebook: 335, tiktok: 118 },
  { week: "Wk 6", instagram: 852, facebook: 337, tiktok: 133 },
  { week: "Wk 7", instagram: 871, facebook: 338, tiktok: 148 },
  { week: "Wk 8", instagram: 890, facebook: 340, tiktok: 162 },
];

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

const topPosts = [
  { id: 1, platform: "instagram", caption: "3-1 winst tegen SV Grensland — dubbele Daan!", reach: 3120, engagement: "9.4%" },
  { id: 2, platform: "tiktok", caption: "Warming-up gympie challenge met de jeugd", reach: 2870, engagement: "12.1%" },
  { id: 3, platform: "instagram", caption: "Sfeerbeelden training, bedankt supporters", reach: 2410, engagement: "6.8%" },
  { id: 4, platform: "facebook", caption: "Opstelling bekend — Mark terug van blessure", reach: 1840, engagement: "4.9%" },
  { id: 5, platform: "instagram", caption: "Sponsoruitlichting Café De Hoek", reach: 1510, engagement: "5.5%" },
];

const contentTypes = [
  { type: "Foto", icon: Image, value: 5.2 },
  { type: "Video", icon: Video, value: 8.7 },
  { type: "Carrousel", icon: Layers, value: 6.9 },
];

const weeklyGoal = { done: 3, goal: 4 };

const matchResults = [
  { id: 1, opponent: "SV Grensland", result: "W", score: "3-1", engagement: 214 },
  { id: 2, opponent: "DVC", result: "L", score: "0-2", engagement: 96 },
  { id: 3, opponent: "Sportlust", result: "D", score: "2-2", engagement: 141 },
  { id: 4, opponent: "RKC Boys", result: "W", score: "4-0", engagement: 258 },
];

const sponsors = [
  { name: "Café De Hoek", mentions: 6, reach: 8420 },
  { name: "Bakker Verstappen", mentions: 3, reach: 3110 },
  { name: "AutoService Linders", mentions: 2, reach: 2040 },
];

const teamSplit = [
  { team: "Eerste elftal", posts: 14, avgEngagement: "7.1%" },
  { team: "JO17", posts: 6, avgEngagement: "9.8%" },
  { team: "JO13", posts: 4, avgEngagement: "11.2%" },
  { team: "Dames 1", posts: 5, avgEngagement: "6.4%" },
];

const calendarDays = Array.from({ length: 31 }, (_, i) => i + 1);
const calendarPosts = {
  3: [{ platform: "instagram" }], 5: [{ platform: "facebook" }],
  9: [{ platform: "instagram" }, { platform: "tiktok" }], 12: [{ platform: "facebook" }],
  16: [{ platform: "instagram" }, { platform: "facebook" }], 18: [{ platform: "instagram" }],
  20: [{ platform: "facebook" }], 23: [{ platform: "instagram" }, { platform: "tiktok" }],
  27: [{ platform: "facebook" }], 30: [{ platform: "instagram" }],
};
const today = 11;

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

function SectionTitle({ children, icon: I }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
      {I && <I size={16} color={C.gold} />}
      <h2 className="sd-display" style={{ fontSize: "18px", fontWeight: 700, margin: 0 }}>{children}</h2>
    </div>
  );
}

function pct(now, prev) {
  const d = ((now - prev) / prev) * 100;
  return d;
}

/* ---------- main ---------- */

export default function SocialDashboardV2() {
  const [tab, setTab] = useState("overzicht");
  const maxHeat = Math.max(...heatmap.values.flat());

  return (
    <div style={{
      background: C.chalk, minHeight: "100%", fontFamily: "'Barlow','Helvetica Neue',sans-serif",
      color: C.ink, paddingBottom: "40px",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600&display=swap');
        .sd-display { font-family: 'Barlow Condensed', sans-serif; }
        .sd-card { transition: transform .15s ease, box-shadow .15s ease; }
        .sd-card:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(13,31,25,0.10); }
        .sd-row { border-bottom: 1px solid ${C.line}; }
        .sd-row:last-child { border-bottom: none; }
        .sd-tabbtn { cursor: pointer; border: none; background: transparent; font-family: 'Barlow Condensed', sans-serif; }
      `}</style>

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
          <div style={{ fontSize: "13px", color: C.line, textAlign: "right" }}>
            Testdata — API-koppeling volgt<br /><span style={{ color: C.chalk, fontWeight: 600 }}>vandaag, 11 aug</span>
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

        {/* ---------------- OVERZICHT ---------------- */}
        {tab === "overzicht" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

            {/* 1. Followers per platform */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px,1fr))", gap: "16px" }}>
              {followerTotals.map((p) => {
                const d = pct(p.value, p.prevMonth);
                return (
                  <Card key={p.platform}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                      <Icon platform={p.platform} size={18} />
                      <span style={{ fontSize: "13px", color: C.muted, fontWeight: 600 }}>{p.label}</span>
                    </div>
                    <div className="sd-display" style={{ fontSize: "32px", fontWeight: 700 }}>
                      {p.value.toLocaleString("nl-NL")}
                    </div>
                    <div style={{
                      display: "flex", alignItems: "center", gap: "4px", fontSize: "12.5px",
                      color: d >= 0 ? C.win : C.loss, marginTop: "6px",
                    }}>
                      {d >= 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
                      {Math.abs(d).toFixed(1)}% t.o.v. vorige maand
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* 23. Month-over-month */}
            <Card>
              <SectionTitle icon={TrendingUp}>Deze maand vs. vorige maand</SectionTitle>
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
                <SectionTitle icon={CalendarClock}>Beste moment om te posten</SectionTitle>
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
                <SectionTitle icon={Trophy}>Posts deze week</SectionTitle>
                <div className="sd-display" style={{ fontSize: "40px", fontWeight: 800 }}>
                  {weeklyGoal.done}<span style={{ color: C.muted, fontSize: "22px" }}> / {weeklyGoal.goal}</span>
                </div>
                <div style={{ background: C.line, borderRadius: "6px", height: "10px", marginTop: "12px", overflow: "hidden" }}>
                  <div style={{
                    width: `${(weeklyGoal.done / weeklyGoal.goal) * 100}%`, height: "100%",
                    background: C.gold, borderRadius: "6px",
                  }} />
                </div>
                <div style={{ fontSize: "12.5px", color: C.muted, marginTop: "10px" }}>
                  Nog {weeklyGoal.goal - weeklyGoal.done} te gaan om je streefdoel te halen.
                </div>
              </Card>
            </div>

            {/* 6. Top posts */}
            <Card>
              <SectionTitle icon={TrendingUp}>Top 5 best presterende posts</SectionTitle>
              {topPosts.map((p, i) => (
                <div key={p.id} className="sd-row" style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0" }}>
                  <div className="sd-display" style={{ width: "22px", fontSize: "18px", fontWeight: 700, color: C.gold }}>
                    {i + 1}
                  </div>
                  <Icon platform={p.platform} />
                  <div style={{ flex: 1, fontSize: "14px" }}>{p.caption}</div>
                  <div style={{ fontSize: "12.5px", color: C.muted, textAlign: "right", minWidth: "130px" }}>
                    {p.reach.toLocaleString("nl-NL")} bereik · {p.engagement}
                  </div>
                </div>
              ))}
            </Card>
          </div>
        )}

        {/* ---------------- GROEI ---------------- */}
        {tab === "groei" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* 2. Growth per platform */}
            <Card>
              <SectionTitle icon={Users}>Volgersgroei per platform</SectionTitle>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={growthHistory} margin={{ top: 10, right: 24, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke={C.line} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: C.muted }} axisLine={{ stroke: C.line }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip contentStyle={{ borderRadius: "8px", border: `1px solid ${C.line}`, fontSize: "12.5px" }} />
                  <Legend wrapperStyle={{ fontSize: "12.5px" }} />
                  <Line type="monotone" dataKey="instagram" name="Instagram" stroke={PLATFORM_COLOR.instagram} strokeWidth={2.5} dot={{ r: 2.5 }} />
                  <Line type="monotone" dataKey="facebook" name="Facebook" stroke={PLATFORM_COLOR.facebook} strokeWidth={2.5} dot={{ r: 2.5 }} />
                  <Line type="monotone" dataKey="tiktok" name="TikTok" stroke={PLATFORM_COLOR.tiktok} strokeWidth={2.5} dot={{ r: 2.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </Card>

            {/* 4. Reach split */}
            <Card>
              <SectionTitle icon={Eye}>Bereik: volgers vs. nieuw publiek</SectionTitle>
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
              <SectionTitle icon={Layers}>Gemiddelde engagement per contenttype</SectionTitle>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "16px" }}>
                {contentTypes.map((c) => (
                  <div key={c.type} style={{
                    border: `1px solid ${C.line}`, borderRadius: "10px", padding: "16px", textAlign: "center",
                  }}>
                    <c.icon size={20} color={C.gold} style={{ marginBottom: "8px" }} />
                    <div className="sd-display" style={{ fontSize: "26px", fontWeight: 700 }}>{c.value}%</div>
                    <div style={{ fontSize: "12.5px", color: C.muted, marginTop: "4px" }}>{c.type}</div>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "12px" }}>
                Video presteert het best — overweeg vaker korte videoclips i.p.v. losse foto's.
              </div>
            </Card>

            {/* 22. Recurring posts */}
            <Card>
              <SectionTitle icon={Repeat}>Vaste rubrieken</SectionTitle>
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
              <SectionTitle icon={Users}>Per team</SectionTitle>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: "14px" }}>
                {teamSplit.map((t) => (
                  <div key={t.team} style={{ border: `1px solid ${C.line}`, borderRadius: "10px", padding: "14px" }}>
                    <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>{t.team}</div>
                    <div className="sd-display" style={{ fontSize: "22px", fontWeight: 700 }}>{t.avgEngagement}</div>
                    <div style={{ fontSize: "11.5px", color: C.muted }}>{t.posts} posts</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* ---------------- CLUB ---------------- */}
        {tab === "club" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* 15. Results vs social */}
            <Card>
              <SectionTitle icon={Trophy}>Uitslag vs. engagement wedstrijdverslag</SectionTitle>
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
              <SectionTitle icon={Trophy}>Sponsor-vermeldingen</SectionTitle>
              {sponsors.map((s) => (
                <div key={s.name} className="sd-row" style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0" }}>
                  <div style={{ flex: 1, fontSize: "14px" }}>{s.name}</div>
                  <div style={{ fontSize: "12.5px", color: C.muted, minWidth: "70px" }}>{s.mentions}x genoemd</div>
                  <div style={{ fontSize: "12.5px", color: C.gold, fontWeight: 600 }}>{s.reach.toLocaleString("nl-NL")} bereik</div>
                </div>
              ))}
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "10px" }}>
                Handig als onderbouwing bij het jaarlijkse sponsorgesprek.
              </div>
            </Card>
          </div>
        )}

        {/* ---------------- PLANNING ---------------- */}
        {tab === "planning" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* 19. Month calendar */}
            <Card>
              <SectionTitle icon={CalendarClock}>Augustus 2026</SectionTitle>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: "6px" }}>
                {["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"].map((d) => (
                  <div key={d} style={{ fontSize: "11px", color: C.muted, fontWeight: 600, textAlign: "center", marginBottom: "2px" }}>{d}</div>
                ))}
                {Array.from({ length: 5 }).map((_, i) => <div key={"pad" + i} />)}
                {calendarDays.map((day) => {
                  const posts = calendarPosts[day] || [];
                  return (
                    <div key={day} style={{
                      border: `1px solid ${C.line}`, borderRadius: "8px", minHeight: "56px", padding: "5px",
                      background: day === today ? "rgba(214,164,55,0.12)" : C.card,
                    }}>
                      <div style={{
                        fontSize: "11px", fontWeight: day === today ? 700 : 500,
                        color: day === today ? C.gold : C.muted, marginBottom: "4px",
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
            </Card>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              {/* 20. Idea bank */}
              <Card>
                <SectionTitle icon={Lightbulb}>Idee-bak</SectionTitle>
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
                <SectionTitle icon={Repeat}>Volgende vaste rubriek</SectionTitle>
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
        Alle cijfers zijn testdata — koppel later je echte Instagram/Facebook/TikTok-accounts.
      </div>
    </div>
  );
}
