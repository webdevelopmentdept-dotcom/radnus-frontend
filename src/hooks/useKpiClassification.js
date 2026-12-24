// hooks/useKpiClassification.js
// One shared copy of the KPI bands for the whole app (fetched once, reused by every screen).
//
//   const { classify } = useKpiClassification();      // inside a component
//   const info = classify(82);                         // { key, label, min, color, bg }
//
//   ratingInfoFor(82)      // same answer, usable anywhere (also outside components)
//   getKpiLevels()         // the current list of levels
//
// The label is always worked out from the SCORE, never read from an old saved text.
import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { DEFAULT_LEVELS, classifyWith } from "../utils/kpiClassification";

const API = `${import.meta.env.VITE_API_BASE_URL}/api/kpi-classification`;
const TTL_MS = 60 * 1000;

let cached = null;     // last levels received from the server (kept even when they are old)
let cachedAt = 0;
let inflight = null;

function fetchLevels() {
  if (cached && Date.now() - cachedAt < TTL_MS) return Promise.resolve(cached);
  if (inflight) return inflight;
  inflight = axios
    .get(API)
    .then((r) => {
      const lv = r.data?.data?.levels;
      cached = Array.isArray(lv) && lv.length ? lv : DEFAULT_LEVELS;
      cachedAt = Date.now();
      return cached;
    })
    .catch(() => cached || DEFAULT_LEVELS)   // server problem: keep working with what we have
    .finally(() => { inflight = null; });
  return inflight;
}

// Current levels, right now, no waiting.
export const getKpiLevels = () => cached || DEFAULT_LEVELS;

// Score -> { key, label, min, color, bg, bar }. Works anywhere, inside or outside a component.
export const ratingInfoFor = (score) => {
  const l = classifyWith(score, getKpiLevels());
  return { ...l, bar: l.color };
};

// Call this after HR saves new bands so every screen reloads them on its next visit.
export function invalidateKpiClassification() {
  cachedAt = 0;   // mark as old, but keep the data so nothing flashes back to defaults
}

export default function useKpiClassification() {
  const [levels, setLevels] = useState(cached || DEFAULT_LEVELS);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    let alive = true;
    fetchLevels().then((lv) => {
      if (alive) { setLevels(lv); setLoading(false); }
    });
    return () => { alive = false; };
  }, []);

  const classify = useCallback((score) => classifyWith(score, levels), [levels]);
  return { levels, classify, loading };
}