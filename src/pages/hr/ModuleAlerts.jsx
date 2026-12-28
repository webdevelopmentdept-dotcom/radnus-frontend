import { useState, useEffect, useCallback } from "react";
import axios from "axios";

const API = `${import.meta.env.VITE_API_BASE_URL}/api/module-alerts`;
// Add new modules here
const MODULES = [
  { link: "/employee/pip", label: "PIP Guide" },
  { link: "/employee/achievers", label: "Achievers' Club" },
  { link: "/employee/training", label: "Training" },
  { link: "/employee/appraisal", label: "Appraisal" },
  { link: "/employee/wellness", label: "Wellness" },
  { link: "/employee/clubs", label: "Clubs" },
  { link: "/employee/leadership-track", label: "Leadership Track" },
  { link: "/employee/policies", label: "Policies" },
];
const box = { background: "#fff", color: "#111827", border: "1px solid #e5e7eb", borderRadius: 12, padding: 18, marginBottom: 16 };
const input = { display: "block", width: "100%", boxSizing: "border-box", padding: "9px 10px", margin: "4px 0 12px", border: "1px solid #e5e7eb", borderRadius: 8, fontSize: 14, color: "#111827", background: "#fff" };
const btn = (bg) => ({ padding: "9px 16px", background: bg, color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer" });
const errMsg = (e) => e?.response?.data?.message || e.message;
const empty = { title: "", message: "", link: MODULES[0].link, start_date: "" };

export default function ModuleAlerts() {
  const [list, setList] = useState([]);
  const [f, setF] = useState(empty);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const load = useCallback(() => axios.get(API).then((r) => setList(r.data.data)).catch((e) => setNote(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);

  const send = async () => {
    try {
      setBusy(true);
      await axios.post(API, f);
      setF(empty); setNote("Alert sent"); await load();
    } catch (e) { setNote(errMsg(e)); }
    finally { setBusy(false); }
  };
  const stop = (id) => axios.post(`${API}/${id}/stop`).then(load).catch((e) => setNote(errMsg(e)));

  return (
    <div style={{ padding: "28px 32px", maxWidth: 760 }}>
      <h1 style={{ fontSize: 24, marginTop: 0 }}>Module Alerts</h1>
      <div style={box}>
        <label>Title<input style={input} value={f.title} maxLength={100} onChange={set("title")} placeholder="New: Achievers' Club" /></label>
        <label>Message<input style={input} value={f.message} maxLength={300} onChange={set("message")} /></label>
        <label>Module
          <select style={input} value={f.link} onChange={set("link")}>
            {MODULES.map((m) => <option key={m.link} value={m.link}>{m.label}</option>)}
          </select>
        </label>
        <label>Start date (leave empty for today)<input type="date" style={input} value={f.start_date} onChange={set("start_date")} /></label>
        <button style={btn("#2563eb")} disabled={busy || !f.title.trim()} onClick={send}>Send Alert</button>
        {note && <span style={{ marginLeft: 12, fontSize: 13 }}>{note}</span>}
      </div>
      {list.map((a) => (
        <div key={a._id} style={{ ...box, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <b>{a.title}</b>
            <div style={{ fontSize: 13, color: "#6b7280" }}>
              {MODULES.find((m) => m.link === a.link)?.label || a.link} · {new Date(a.start_date).toLocaleDateString("en-IN")} · {a.views} viewed · {a.active ? "Running" : "Stopped"}
            </div>
          </div>
          {a.active && <button style={btn("#b91c1c")} onClick={() => stop(a._id)}>Stop</button>}
        </div>
      ))}
    </div>
  );
}