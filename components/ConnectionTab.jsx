"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Upload, XCircle } from "lucide-react";
import { getJson } from "@/lib/useSocialData";
import { decodeCsv, postsFromCsv } from "@/lib/csv";
import { PLATFORM_LABELS } from "@/lib/analyse";

function Import({ onImported }) {
  const [pending, setPending] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  async function choose(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setMessage(null);
    setPending(null);
    try {
      const text = decodeCsv(await file.arrayBuffer());
      setPending({ text, ...postsFromCsv(text) });
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function save() {
    setBusy(true);
    try {
      const { imported } = await getJson("/api/import", { method: "POST", body: pending.text });
      setMessage(`${imported} posts toegevoegd.`);
      setPending(null);
      onImported();
    } catch (err) {
      setMessage(`Opslaan lukt niet: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  const dates = pending?.posts.map((p) => p.created_at).sort();
  const day = (iso) => new Date(iso).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });

  return (
    <section className="card">
      <h2>Posts toevoegen met een bestand</h2>
      <p>Handig voor oudere posts, of zolang de koppeling nog niet werkt.</p>
      <ol className="steps">
        <li>Open <a href="https://business.facebook.com/latest/insights/content" target="_blank" rel="noreferrer">Meta Business Suite → Statistieken → Content</a> op een computer, met de taal op Engels.</li>
        <li>Kies de periode en klik op <b>Export data</b>. Kies <b>Lifetime</b> en CSV. Doe dit apart voor Facebook en Instagram.</li>
        <li>Kies het bestand hieronder. Open het niet eerst in Excel.</li>
      </ol>
      <label className="btn"><Upload size={18} /> Bestand kiezen<input type="file" accept=".csv,text/csv" onChange={choose} hidden /></label>
      {pending && (
        <div className="confirm">
          <p><b>{pending.posts.length} posts</b> van {PLATFORM_LABELS[pending.posts[0].platform]}, van {day(dates[0])} tot {day(dates.at(-1))}.{pending.skipped > 0 && ` ${pending.skipped} regels overgeslagen, zoals stories.`} Kloppen de datums?</p>
          <button className="btn primary" disabled={busy} onClick={save}>{busy ? "Opslaan…" : "Toevoegen"}</button>
        </div>
      )}
      <p className="note" role="status">{message}</p>
    </section>
  );
}

export default function ConnectionTab({ onImported }) {
  const [checks, setChecks] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getJson("/api/status").then((r) => setChecks(r.checks)).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="stack">
      <section className="card">
        <h2>Werkt alles?</h2>
        {error && <p className="bad-text">{error}</p>}
        {!checks && !error && <p className="muted">Bezig met controleren…</p>}
        <ul className="checks">
          {checks?.map((c) => (
            <li key={c.label}>
              {c.ok ? <CheckCircle2 className="good-text" size={20} aria-label="In orde" /> : <XCircle className="bad-text" size={20} aria-label="Niet in orde" />}
              <div><b>{c.label}</b><span>{c.detail}</span>{!c.ok && <span>{c.fix}</span>}</div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Een token maken die niet verloopt</h2>
        <p>Eenmalig, op een computer, door iemand die beheerder is van de Facebook-pagina.</p>
        <ol className="steps">
          <li>Controleer dat Instagram een zakelijk account is en aan de Facebook-pagina hangt.</li>
          <li>Open <a href="https://business.facebook.com/settings/system-users" target="_blank" rel="noreferrer">Bedrijfsinstellingen → Systeemgebruikers</a> en voeg een systeemgebruiker toe, bijvoorbeeld “dashboard”.</li>
          <li>Wijs de Facebook-pagina, het Instagram-account en jullie Meta-app aan die gebruiker toe.</li>
          <li>Klik op <b>Token genereren</b>, kies de app en zet de verloopdatum op <b>Nooit</b>.</li>
          <li>Vink aan: <code>pages_show_list</code>, <code>pages_read_engagement</code>, <code>pages_read_user_content</code>, <code>read_insights</code>, <code>instagram_basic</code>, <code>instagram_manage_insights</code> en <code>business_management</code>.</li>
          <li>Plak de token in Vercel bij Settings → Environment Variables als <code>FB_ACCESS_TOKEN</code> en deploy opnieuw. Deel hem nooit in de groepsapp.</li>
        </ol>
      </section>

      <Import onImported={onImported} />
    </div>
  );
}
