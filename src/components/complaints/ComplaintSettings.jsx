import { useState, useEffect } from "react";
import { complaintApi, errMsg, ui, muted } from "./complaintShared";

const FIELDS = [
  ["ackHours", "Acknowledge within (hours)", "Complaint must be reviewed within this time. Admin is reminded after it."],
  ["warnDays", "Warning from (days)", "Open complaints older than this are flagged as nearing the deadline."],
  ["closeDays", "Close within (days)", "Complaints still open after this are overdue (POSH inquiry window is 90 days)."],
  ["staleDays", "No-update reminder (days)", "Assigned committee members are reminded if a complaint has no update for this long."],
];

export default function ComplaintSettings() {
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    complaintApi("admin").get("/settings")
      .then(({ data }) => setF(data.data))
      .catch((e) => setMsg({ type: "err", text: errMsg(e) }));
  }, []);

  const save = async () => {
    setBusy(true); setMsg({ type: "", text: "" });
    try {
      const { data } = await complaintApi("admin").put("/settings", f);
      setF(data.data);
      setMsg({ type: "ok", text: "Saved. New values apply from the next reminder run." });
    } catch (e) { setMsg({ type: "err", text: errMsg(e) }); }
    finally { setBusy(false); }
  };

  if (!f) return <div style={{ color: muted }}>{msg.text || "Loading…"}</div>;

  return (
    <div style={{ ...ui.card, maxWidth: 560 }}>
      <div style={{ fontWeight: 700, marginBottom: 12 }}>SLA settings</div>
      {FIELDS.map(([k, label, hint]) => (
        <div key={k} style={{ marginBottom: 14 }}>
          <label style={ui.label}>{label}</label>
          <input
            type="number" min="1" style={{ ...ui.input, maxWidth: 160 }}
            value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value === "" ? "" : Number(e.target.value) })}
          />
          <div style={ui.hint}>{hint}</div>
        </div>
      ))}
      {msg.text && <div style={{ color: msg.type === "ok" ? "#15803d" : "#b91c1c", marginBottom: 10 }}>{msg.text}</div>}
      <button style={ui.btn} disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
    </div>
  );
}