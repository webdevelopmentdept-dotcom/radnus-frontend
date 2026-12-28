// utils/kpiClassification.js
// Frontend copy of the default bands and the "score -> band" rule.
// The real bands come from the server (see hooks/useKpiClassification.js). These defaults are only
// used while loading, or if the server cannot be reached.

export const DEFAULT_LEVELS = [
  { key: "outstanding",       label: "Outstanding",          min: 100, color: "#047857", bg: "#d1fae5" },
  { key: "excellent",         label: "Excellent",            min: 90,  color: "#15803d", bg: "#dcfce7" },
  { key: "good",              label: "Good",                 min: 75,  color: "#1d4ed8", bg: "#dbeafe" },
  { key: "needs_improvement", label: "Needs Improvement",    min: 60,  color: "#b45309", bg: "#fef3c7" },
  { key: "performance_alert", label: "Performance Alert",    min: 40,  color: "#c2410c", bg: "#ffedd5" },
  { key: "critical",          label: "Critical Performance", min: 0,   color: "#b91c1c", bg: "#fee2e2" },
];

// score >= min wins, highest min first. Anything lower falls in the last band.
export function classifyWith(score, levels) {
  const list = (Array.isArray(levels) && levels.length ? levels : DEFAULT_LEVELS)
    .slice()
    .sort((a, b) => b.min - a.min);
  const s = Number(score);
  if (Number.isFinite(s)) {
    for (const l of list) if (s >= l.min) return l;
  }
  return list[list.length - 1];
}

// "#1a2b3c" -> "FF1A2B3C" (the colour format Excel / ExcelJS wants)
export const toArgb = (hex) => "FF" + String(hex || "#000000").replace("#", "").toUpperCase();