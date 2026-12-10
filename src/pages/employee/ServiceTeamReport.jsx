// hrms-frontend/src/pages/employee/ServiceTeamReport.jsx   (NEW FILE)
// Team Lead-ku mattum. Employee layout (sidebar) ullae render aagum.
import React, { useCallback, useEffect, useState } from "react";
import * as XLSX from "xlsx";
import EmployeeLayout from "./EmployeeLayout";

const API = import.meta.env.VITE_API_BASE_URL;
const today = () => new Date().toLocaleDateString("en-CA");
const monthStart = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString("en-CA");
};
const fmtDT = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

const STATUS = {
  draft: ["#fef3c7", "#b45309", "Draft"],
  awaiting: ["#dbeafe", "#1d4ed8", "Awaiting"],
  taken: ["#ede9fe", "#6d28d9", "With Billing"],
  completed: ["#dcfce7", "#15803d", "Completed"],
  cancelled: ["#e2e8f0", "#475569", "Cancelled"],
  expired: ["#e2e8f0", "#475569", "Expired"],
};

const btn = (bg) => ({ background: bg, color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer" });
const input = { height: 36, padding: "0 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 14 };
const th = { padding: "10px 12px", fontWeight: 700, color: "#475569", textAlign: "left", fontSize: 12.5, textTransform: "uppercase", whiteSpace: "nowrap" };
const td = { padding: "10px 12px" };

async function api(path, params) {
  const token = (localStorage.getItem("employeeToken") || sessionStorage.getItem("employeeToken"));
  const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();
  const res = await fetch(`${API}/api/team-telecaller-report${path}?${qs}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message || `Error ${res.status}`);
  return body;
}

export default function ServiceTeamReport() {
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [openId, setOpenId] = useState("");
  const [detail, setDetail] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setOpenId("");
    try {
      const data = await api("", { from, to });
      setRows(data.rows || []);
      setTotals(data.totals || null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => { load(); }, [load]);

  const openDetail = async (r) => {
    if (openId === r.telecallerId) return setOpenId("");
    setOpenId(r.telecallerId);
    setDetail([]);
    setDetailLoading(true);
    try {
      const data = await api("/entries", { telecallerId: r.telecallerId, from, to });
      setDetail(data.items || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const downloadExcel = () => {
    const data = rows.map((r) => ({
      Telecaller: r.telecaller, Entries: r.entries, Draft: r.draft, Awaiting: r.awaiting,
      Completed: r.completed, Cancelled: r.cancelled, "Conversion %": r.conversion,
      "Avg Days to Complete": r.completed ? r.avgDays : "",
    }));
    if (totals) data.push({ Telecaller: "TOTAL", ...{ Entries: totals.entries, Draft: totals.draft, Awaiting: totals.awaiting, Completed: totals.completed, Cancelled: totals.cancelled, "Conversion %": totals.conversion } });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Telecaller Report");
    XLSX.writeFile(wb, `TelecallerReport_${from}_to_${to}.xlsx`);
  };

  const card = (label, value, color) => (
    <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "12px 18px", minWidth: 130 }}>
      <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color }}>{value}</div>
    </div>
  );

  return (
    <EmployeeLayout>
    <div style={{ padding: "20px 24px", color: "#0f172a", background: "#f1f5f9", minHeight: "100vh" }}>
      <h4 style={{ fontWeight: 800, marginBottom: 16 }}>Service Team Report <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>(my team)</span></h4>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 16 }}>
        <label style={{ fontSize: 13, fontWeight: 700 }}>From</label>
        <input type="date" style={input} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        <label style={{ fontSize: 13, fontWeight: 700 }}>To</label>
        <input type="date" style={input} value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} />
        <button style={btn("#dc2626")} onClick={load} disabled={loading}>{loading ? "Loading…" : "Apply"}</button>
        <button style={{ ...btn("#16a34a"), marginLeft: "auto" }} disabled={!rows.length} onClick={downloadExcel}>⬇ Download Excel</button>
      </div>

      {error && <div style={{ background: "#fee2e2", color: "#991b1b", padding: "10px 14px", borderRadius: 8, marginBottom: 14, fontWeight: 600 }}>{error}</div>}

      {totals && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
          {card("Entries", totals.entries, "#0f172a")}
          {card("Draft", totals.draft, "#b45309")}
          {card("Awaiting", totals.awaiting, "#1d4ed8")}
          {card("Completed", totals.completed, "#15803d")}
          {card("Cancelled", totals.cancelled, "#475569")}
          {card("Conversion", `${totals.conversion}%`, "#dc2626")}
        </div>
      )}

      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead style={{ background: "#f8fafc" }}>
            <tr>
              <th style={th}>Telecaller</th><th style={th}>Entries</th><th style={th}>Draft</th>
              <th style={th}>Awaiting</th><th style={th}>Completed</th><th style={th}>Cancelled</th>
              <th style={th}>Conversion</th><th style={th}>Avg Days</th>
            </tr>
          </thead>
          <tbody>
            {!loading && rows.length === 0 && (
              <tr><td style={{ ...td, textAlign: "center", color: "#64748b" }} colSpan={8}>No entries for this period</td></tr>
            )}
            {rows.map((r) => (
              <React.Fragment key={r.telecallerId}>
                <tr onClick={() => openDetail(r)} style={{ cursor: "pointer", borderTop: "1px solid #e2e8f0", background: openId === r.telecallerId ? "#f1f5f9" : "transparent" }}>
                  <td style={{ ...td, fontWeight: 700 }}>{r.telecaller}</td>
                  <td style={td}>{r.entries}</td><td style={td}>{r.draft}</td><td style={td}>{r.awaiting}</td>
                  <td style={{ ...td, color: "#15803d", fontWeight: 700 }}>{r.completed}</td>
                  <td style={td}>{r.cancelled}</td><td style={td}>{r.conversion}%</td>
                  <td style={td}>{r.completed ? r.avgDays : "—"}</td>
                </tr>
                {openId === r.telecallerId && (
                  <tr><td colSpan={8} style={{ background: "#f8fafc", padding: 12 }}>
                    {detailLoading ? "Loading…" : detail.length === 0 ? "No entries" : (
                      <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
                        <thead><tr><th style={th}>#</th><th style={th}>Customer</th><th style={th}>Contact</th><th style={th}>Device</th><th style={th}>Mode</th><th style={th}>Status</th><th style={th}>Job Sheet</th><th style={th}>Created</th></tr></thead>
                        <tbody>
                          {detail.map((e) => {
                            const [bg, fg, label] = STATUS[e.status] || STATUS.cancelled;
                            return (
                              <tr key={e._id} style={{ borderTop: "1px solid #e2e8f0" }}>
                                <td style={td}>{e.serialNo}</td>
                                <td style={td}>{e.customer?.name}</td>
                                <td style={td}>{e.customer?.contact}</td>
                                <td style={td}>{[e.device?.make, e.device?.model].filter(Boolean).join(" ")}</td>
                                <td style={td}>{e.deliveryMode}</td>
                                <td style={td}><span style={{ background: bg, color: fg, padding: "2px 8px", borderRadius: 6, fontWeight: 700, fontSize: 12 }}>{label}</span></td>
                                <td style={td}>{e.jobSheetNo || "—"}</td>
                                <td style={td}>{fmtDT(e.createdAt)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </td></tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    </EmployeeLayout>
  );
}