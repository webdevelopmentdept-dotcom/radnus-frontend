import { useState, useEffect } from "react";
import ComplaintManager from "../../components/complaints/ComplaintManager";
import CommitteeManager from "../../components/complaints/CommitteeManager";
import ComplaintAnalytics from "../../components/complaints/ComplaintAnalytics";
import ComplaintSettings from "../../components/complaints/ComplaintSettings";
import { complaintApi, errMsg, ui, ink, accent, muted, line, fmtDateTime } from "../../components/complaints/complaintShared";

function AccessLogView() {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      complaintApi("admin").get("/access-log", { params: { q } })
        .then(({ data }) => { setRows(data.data || []); setErr(""); })
        .catch((e) => { setErr(errMsg(e)); setRows([]); });
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div style={ui.page}>
      <input style={{ ...ui.input, maxWidth: 360, marginBottom: 12 }} placeholder="Search complaint no. or person" value={q} onChange={(e) => setQ(e.target.value)} />
      {err && <div style={{ color: "#b91c1c", marginBottom: 10 }}>{err}</div>}
      <div style={{ ...ui.card, padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
          <thead>
            <tr style={{ textAlign: "left", color: muted, fontSize: 12 }}>
              {["When", "Who", "Role", "Complaint", "Action"].map((h) => <th key={h} style={{ padding: "11px 14px", borderBottom: `1px solid ${line}`, fontWeight: 600 }}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {!rows ? <tr><td colSpan={5} style={{ padding: 18, color: muted }}>Loading…</td></tr>
              : !rows.length ? <tr><td colSpan={5} style={{ padding: 18, color: muted }}>No activity recorded.</td></tr>
              : rows.map((l) => (
                <tr key={l._id} style={{ borderBottom: `1px solid ${line}` }}>
                  <td style={{ padding: "10px 14px", whiteSpace: "nowrap" }}>{fmtDateTime(l.at)}</td>
                  <td style={{ padding: "10px 14px", fontWeight: 600 }}>{l.actorName}</td>
                  <td style={{ padding: "10px 14px" }}>{l.actorRole}</td>
                  <td style={{ padding: "10px 14px", fontWeight: 600 }}>{l.complaintNo}</td>
                  <td style={{ padding: "10px 14px" }}>{l.action}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const TABS = [
  ["complaints", "Complaints"],
  ["committee", "Committee"],
  ["analytics", "Analytics"],
  ["log", "Access log"],
  ["settings", "SLA settings"],
];

export default function AdminComplaints() {
  const [tab, setTab] = useState("complaints");

  return (
    <div style={{ maxWidth: 1200, paddingBottom: 40, color: ink }}>
      {/* page title (paddingRight keeps it clear of the notification bell) */}
      <div style={{ margin: "2px 0 14px", paddingRight: 64 }}>
        <h4 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: ink }}>Complaints</h4>
        <div style={{ fontSize: 13, color: muted, marginTop: 2 }}>
          Review, assign and track employee complaints
        </div>
      </div>

      {/* tabs (scrolls sideways on small screens) */}
      <div
        style={{
          display: "flex", overflowX: "auto", background: "#fff",
          border: `1px solid ${line}`, borderRadius: 10, padding: "0 6px", marginBottom: 16,
        }}
      >
        {TABS.map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              padding: "12px 16px", border: "none", background: "none", cursor: "pointer",
              fontSize: 14, fontWeight: 600, whiteSpace: "nowrap",
              color: tab === id ? accent : muted,
              borderBottom: `2px solid ${tab === id ? accent : "transparent"}`,
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "complaints" && <ComplaintManager mode="admin" />}
      {tab === "committee" && <CommitteeManager />}
      {tab === "analytics" && <ComplaintAnalytics />}
      {tab === "log" && <AccessLogView />}
      {tab === "settings" && <ComplaintSettings />}
    </div>
  );
}