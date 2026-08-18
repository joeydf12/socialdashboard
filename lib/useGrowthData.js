"use client";

import { useEffect, useState } from "react";

export function useGrowthData() {
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/growth-data");
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Onbekende fout bij ophalen van groeidata.");
        if (!cancelled) setHistory(json.history || []);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { history, error, loading };
}
