"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowser } from "@/lib/supabaseBrowser";

const C = {
  pitch: "#16332A",
  pitchDark: "#0D1F19",
  card: "#FFFEFA",
  gold: "#D6A437",
  ink: "#20302A",
  muted: "#6D7C73",
  line: "#DAD6C7",
  loss: "#B5482F",
};

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = getSupabaseBrowser();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);
    if (signInError) {
      setError("Inloggen mislukt — controleer je e-mailadres en wachtwoord.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: `linear-gradient(135deg, ${C.pitch} 0%, ${C.pitchDark} 100%)`, padding: "20px",
    }}>
      <form onSubmit={handleSubmit} style={{
        background: C.card, borderRadius: "12px", padding: "32px", width: "100%", maxWidth: "360px",
      }}>
        <div className="sd-display" style={{ fontSize: "13px", letterSpacing: "0.1em", color: C.muted, fontWeight: 700, textTransform: "uppercase", marginBottom: "4px" }}>
          vv Grensland
        </div>
        <h1 className="sd-display" style={{ fontSize: "22px", fontWeight: 800, margin: "0 0 24px 0", color: C.ink }}>
          Inloggen op Social Dashboard
        </h1>

        <label style={{ display: "block", fontSize: "13px", color: C.muted, marginBottom: "4px" }}>E-mailadres</label>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{
            width: "100%", padding: "10px 12px", borderRadius: "8px", border: `1px solid ${C.line}`,
            marginBottom: "14px", boxSizing: "border-box", fontSize: "14px",
          }}
        />

        <label style={{ display: "block", fontSize: "13px", color: C.muted, marginBottom: "4px" }}>Wachtwoord</label>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{
            width: "100%", padding: "10px 12px", borderRadius: "8px", border: `1px solid ${C.line}`,
            marginBottom: "16px", boxSizing: "border-box", fontSize: "14px",
          }}
        />

        {error && (
          <div style={{ color: C.loss, fontSize: "13px", marginBottom: "16px" }}>{error}</div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%", padding: "11px", borderRadius: "8px", border: "none",
            background: C.gold, color: C.ink, fontWeight: 700, fontSize: "14px",
            cursor: loading ? "default" : "pointer", opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? "Bezig…" : "Inloggen"}
        </button>
      </form>
    </div>
  );
}
