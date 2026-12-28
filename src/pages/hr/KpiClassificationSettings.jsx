import { useState, useEffect } from "react";
import axios from "axios";
import { DEFAULT_LEVELS } from "../../utils/kpiClassification";
import { invalidateKpiClassification } from "../../hooks/useKpiClassification";

const API = `${import.meta.env.VITE_API_BASE_URL}/api/kpi-classification`;
const C = { text: "#111827", sub: "#6b7280", border: "#e5e7eb", blue: "#2563eb", green: "#047857", red: "#b91c1c" };
const errMsg = (e) => e?.response?.data?.message || e?.message || "Something went wrong";
const numInput = { padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 14, width: 80, boxSizing: "border-box" };
const textInput = { padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 14, width: "100%", boxSizing: "border-box" };
const th = { textAlign: "left", fontSize: 12, color: C.sub, fontWeight: 600, padding: "8px 10px", borderBottom: `1px solid ${C.border}` };
const td = { padding: "10px", borderBottom: `1px solid ${C.border}`, verticalAlign: "middle", fontSize: 14 };

// Same rules as the server, so mistakes are caught before saving.
function validate(levels) {
  for (let i = 0; i < levels.length; i++) {
    const l = levels[i];
    if (!String(l.label || "").trim()) return `Level ${i + 1}: label is required`;
    const m = Number(l.min);
    if (l.min === "" || !Number.isFinite(m) || m < 0 || m > 100) return `${l.label}: minimum % must be between 0 and 100`;
  }
  for (let i = 1; i < levels.length; i++) {
    if (Number(levels[i].min) >= Number(levels[i - 1].min)) {
      return `${levels[i - 1].label} must start at a higher % than ${levels[i].label}`;
    }
  }
  if (Number(levels[levels.length - 1].min) !== 0) return `${levels[levels.length - 1].label} must start at 0% so every score has a level`;
  return null;
}

export default function KpiClassificationSettings() {
  const [levels, setLevels] = useState(null);
  const [by, setBy] = useState("");
  const [canEdit, setCanEdit] = useState(false);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    axios.get(API).then((r) => {
      setLevels(r.data.data.levels.map((l) => ({ ...l })));
      setBy(r.data.data.updated_by_name || "");
      setCanEdit(!!r.data.can_edit);
    }).catch((e) => setMsg({ text: errMsg(e), type: "error" }));
  }, []);

  const change = (i, k, v) => setLevels((prev) => prev.map((l, idx) => (idx === i ? { ...l, [k]: v } : l)));

  const save = async () => {
    const problem = validate(levels);
    if (problem) return setMsg({ text: problem, type: "error" });
    try {
      setBusy(true);
      const payload = levels.map((l) => ({ key: l.key, label: String(l.label).trim(), min: Number(l.min), color: l.color, bg: l.bg }));
      const r = await axios.put(API, { levels: payload });
      setLevels(r.data.data.levels.map((l) => ({ ...l })));
      setBy(r.data.data.updated_by_name || "");
      invalidateKpiClassification();
      setMsg({ text: "Saved. Every screen now shows these levels. Past reviews keep their saved score; only the level name is worked out again from the score.", type: "ok" });
    } catch (e) { setMsg({ text: errMsg(e), type: "error" }); }
    finally { setBusy(false); }
  };

  const resetDefaults = () => {
    setLevels(DEFAULT_LEVELS.map((l) => ({ ...l })));
    setMsg({ text: "Default levels loaded. Press Save to apply them.", type: "ok" });
  };

  if (!levels) return <p style={{ padding: 32, color: msg ? C.red : C.sub }}>{msg ? msg.text : "Loading..."}</p>;

  return (
    <div style={{ padding: "28px 32px", maxWidth: 900 }}>
      <h1 style={{ margin: 0, fontSize: 24, color: C.text }}>KPI classification</h1>
      <p style={{ margin: "6px 0 20px", color: C.sub, fontSize: 13 }}>
        The level name and colour shown for a monthly KPI score. A score belongs to a level when it is equal to or above that level's minimum %.
      </p>

      {!canEdit && <p style={{ padding: "10px 14px", background: "#fffbeb", color: "#b45309", borderRadius: 8, fontSize: 13 }}>Only HR or admin can change these. You can view them.</p>}

      <div style={{ border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, background: "#fff", overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 680 }}>
          <thead>
            <tr>
              <th style={th}>Level name</th>
              <th style={th}>Minimum %</th>
              <th style={th}>Score range</th>
              <th style={th}>Text colour</th>
              <th style={th}>Background</th>
              <th style={th}>Preview</th>
            </tr>
          </thead>
          <tbody>
            {levels.map((l, i) => {
              const upper = i === 0 ? null : levels[i - 1].min;
              return (
                <tr key={l.key}>
                  <td style={{ ...td, minWidth: 200 }}>
                    <input style={textInput} maxLength={40} disabled={!canEdit} value={l.label} onChange={(e) => change(i, "label", e.target.value)} />
                  </td>
                  <td style={td}>
                    <input type="number" min="0" max="100" style={numInput} disabled={!canEdit} value={l.min} onChange={(e) => change(i, "min", e.target.value)} />
                  </td>
                  <td style={{ ...td, color: C.sub, whiteSpace: "nowrap" }}>
                    {upper === null ? `${l.min}% and above` : `${l.min}% to below ${upper}%`}
                  </td>
                  <td style={td}><input type="color" disabled={!canEdit} value={l.color} onChange={(e) => change(i, "color", e.target.value)} /></td>
                  <td style={td}><input type="color" disabled={!canEdit} value={l.bg} onChange={(e) => change(i, "bg", e.target.value)} /></td>
                  <td style={td}>
                    <span style={{ background: l.bg, color: l.color, padding: "4px 12px", borderRadius: 999, fontWeight: 600, fontSize: 12, whiteSpace: "nowrap" }}>{l.label || "—"}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <p style={{ fontSize: 12, color: C.sub, margin: "14px 0 0" }}>
          The last level must start at 0% so every score has a level. Each level must start higher than the one below it. Old reviews are not changed in the database.
        </p>
        {msg && <p style={{ color: msg.type === "error" ? C.red : C.green, fontSize: 13, margin: "12px 0 0" }}>{msg.text}</p>}
        {canEdit && (
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button onClick={save} disabled={busy} style={{ padding: "9px 18px", background: C.blue, color: "#fff", border: 0, borderRadius: 8, fontWeight: 600, cursor: "pointer" }}>{busy ? "Saving..." : "Save"}</button>
            <button onClick={resetDefaults} disabled={busy} style={{ padding: "9px 18px", background: "#fff", color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, fontWeight: 600, cursor: "pointer" }}>Load default levels</button>
          </div>
        )}
        {by && <p style={{ fontSize: 11, color: C.sub, margin: "12px 0 0" }}>Last changed by {by}</p>}
      </div>
    </div>
  );
}