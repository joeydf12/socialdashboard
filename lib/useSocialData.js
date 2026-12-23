"use client";

import { useCallback, useEffect, useState } from "react";

export async function getJson(url, options) {
  const res = await fetch(url, options);
  const json = await res.json().catch(() => ({ error: "De server gaf geen bruikbaar antwoord." }));
  if (!res.ok) throw new Error(json.error || "Er ging iets mis.");
  return json;
}

export function useSocialData() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (refresh) => {
    setLoading(true);
    setError(null);
    try {
      setData(await getJson(`/api/social-data${refresh ? "?refresh=1" : ""}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(false); }, [load]);
  return { data, error, loading, refresh: () => load(true), reload: () => load(false) };
}
