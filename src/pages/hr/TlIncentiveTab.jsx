import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { Users, IndianRupee, CheckCircle2, Clock, Settings, Lock } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

const authHeader = () => ({
  headers: {
    Authorization: `Bearer ${
      localStorage.getItem("hrToken") ||
      localStorage.getItem("adminToken") ||
      localStorage.getItem("employeeToken") ||
      sessionStorage.getItem("employeeToken") ||
      ""
    }`,
  },
});

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const todayStr = () => new Date().toISOString().slice(0, 10);
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const card = { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 16 };
const btn = {
  padding: "8px 16px", borderRadius: 8, border: "none", background: "#111827",
  color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer",
};
const btnGhost = {
  padding: "8px 16px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff",
  color: "#374151", fontWeight: 600, fontSize: 13, cursor: "pointer",
};
const input = {
  padding: "8px 10px", borderRadius: 8, border: "1px solid #d1d5db", fontSize: 13,
  width: "100%", boxSizing: "border-box",
};

const LevelBadge = ({ level }) => (
  <span
    style={{
      fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999,
      background: level === "senior" ? "#ecfdf5" : "#fffbeb",
      color: level === "senior" ? "#047857" : "#b45309",
    }}
  >
    {level === "senior" ? "Senior" : "Junior"}
  </span>
);

export default function TlIncentiveTab() {
  const [period, setPeriod] = useState("");
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cfg, setCfg] = useState(null);
  const [cfgOpen, setCfgOpen] = useState(false);
  const [cfgSaving, setCfgSaving] = useState(false);

  const [approveFor, setApproveFor] = useState(null); // leader row being approved
  const [approving, setApproving] = useState(false);
  const [payFor, setPayFor] = useState(null); // leader row being paid
  const [payDate, setPayDate] = useState(todayStr());
  const [paying, setPaying] = useState(false);

  const load = useCallback(async (p, silent) => {
    if (!silent) setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/api/tl-incentive/summary`, {
        ...authHeader(),
        params: p ? { period: p } : {},
      });
      setSummary(res.data);
      setPeriod(res.data.period);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load Team Lead incentives");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCfg = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/tl-incentive/config`, authHeader());
      setCfg(res.data.data);
    } catch { /* settings stay hidden if it fails */ }
  };

  useEffect(() => {
    load("");
    loadCfg();
  }, [load]);

  // keep the numbers live while the tab is open
  useEffect(() => {
    if (!period) return;
    const t = setInterval(() => load(period, true), 60000);
    return () => clearInterval(t);
  }, [period, load]);

  const saveCfg = async () => {
    setCfgSaving(true);
    try {
      const res = await axios.put(
        `${API_BASE}/api/tl-incentive/config`,
        {
          threshold: Number(cfg.threshold),
          senior_amount: Number(cfg.senior_amount),
          junior_amount: Number(cfg.junior_amount),
        },
        authHeader()
      );
      setCfg(res.data.data);
      setCfgOpen(false);
      load(period, true);
    } catch (err) {
      alert(err.response?.data?.message || "Save failed");
    } finally {
      setCfgSaving(false);
    }
  };

  const approve = async () => {
    if (!approveFor) return;
    setApproving(true);
    try {
      await axios.post(
        `${API_BASE}/api/tl-incentive/approve`,
        { leader_id: approveFor.leader_id, period },
        authHeader()
      );
      setApproveFor(null);
      await load(period, true);
    } catch (err) {
      alert(err.response?.data?.message || "Approval failed");
      setApproveFor(null);
      load(period, true);
    } finally {
      setApproving(false);
    }
  };

  const pay = async () => {
    if (!payFor) return;
    setPaying(true);
    try {
      await axios.post(
        `${API_BASE}/api/tl-incentive/pay`,
        { leader_id: payFor.leader_id, period, paid_date: payDate },
        authHeader()
      );
      setPayFor(null);
      await load(period, true);
    } catch (err) {
      alert(err.response?.data?.message || "Payment failed");
      load(period, true);
    } finally {
      setPaying(false);
    }
  };

  if (loading && !summary) return <p style={{ color: "#6b7280" }}>Loading…</p>;

  const t = summary?.totals || {};
    // HR / Admin only: /hr pages are HR; the backend (/approve) enforces HR/Admin again
  const onHrPath = window.location.pathname.startsWith("/hr");
  const canApprove = onHrPath || !!summary?.perms?.approve;

  return (
    <div>
      {/* Header row: period + settings */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <select
          value={period}
          onChange={(e) => { setPeriod(e.target.value); load(e.target.value); }}
          style={{ ...input, width: "auto", fontWeight: 600 }}
        >
          {(summary?.periods || [period]).map((p) => <option key={p}>{p}</option>)}
        </select>
        {summary && !summary.open && (
          <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: "#6b7280" }}>
            <Lock size={13} /> KPI grace over — numbers are final
          </span>
        )}
        <div style={{ flex: 1 }} />
        {cfg && (
          <button style={{ ...btnGhost, display: "flex", alignItems: "center", gap: 6 }} onClick={() => setCfgOpen((o) => !o)}>
            <Settings size={14} /> Rules: ≥{cfg.threshold}% · Sr {money(cfg.senior_amount)} · Jr {money(cfg.junior_amount)}
          </button>
        )}
      </div>

      {cfgOpen && cfg && (
        <div style={{ ...card, marginBottom: 14, background: "#f9fafb" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
            <label style={{ fontSize: 12, color: "#6b7280" }}>
              Member KPI % needed
              <input style={input} type="number" min="1" max="100" value={cfg.threshold}
                onChange={(e) => setCfg({ ...cfg, threshold: e.target.value })} />
            </label>
            <label style={{ fontSize: 12, color: "#6b7280" }}>
              Senior member (₹)
              <input style={input} type="number" min="0" value={cfg.senior_amount}
                onChange={(e) => setCfg({ ...cfg, senior_amount: e.target.value })} />
            </label>
            <label style={{ fontSize: 12, color: "#6b7280" }}>
              Junior member (₹)
              <input style={input} type="number" min="0" value={cfg.junior_amount}
                onChange={(e) => setCfg({ ...cfg, junior_amount: e.target.value })} />
            </label>
          </div>
          <p style={{ fontSize: 12, color: "#6b7280", margin: "10px 0" }}>
            New values apply to members who become eligible from now on. Members already eligible keep the amount they earned.
          </p>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button style={btnGhost} onClick={() => setCfgOpen(false)}>Cancel</button>
            <button style={btn} disabled={cfgSaving} onClick={saveCfg}>{cfgSaving ? "Saving…" : "Save rules"}</button>
          </div>
        </div>
      )}

      {error && <p style={{ color: "#dc2626" }}>{error}</p>}

      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12, marginBottom: 16 }}>
        {[
          { label: "Leaders earning", value: t.leaders_earning || 0, Icon: Users, color: "#2563eb" },
          { label: "Total incentive", value: money(t.amount), Icon: IndianRupee, color: "#16a34a" },
          { label: "Yet to pay", value: money(t.unpaid), Icon: Clock, color: "#d97706" },
        ].map((c) => (
          <div key={c.label} style={{ ...card, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>{c.label}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: c.color }}>{c.value}</div>
            </div>
            <c.Icon size={22} color={c.color} />
          </div>
        ))}
      </div>

      {/* Leader cards */}
      {summary?.data?.length === 0 && (
        <div style={{ ...card, textAlign: "center", color: "#6b7280", padding: 32 }}>
          <CheckCircle2 size={28} style={{ marginBottom: 8 }} />
          <div>No team leaders yet. Add teams on the Team Leaders page.</div>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {(summary?.data || []).map((l) => (
          <div key={l.leader_id} style={card}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{l.leader_name}</div>
                <div style={{ fontSize: 12, color: "#6b7280" }}>
                  {[l.designation, l.department].filter(Boolean).join(" · ")}
                  {l.team_size != null && ` · Team of ${l.team_size}`}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: l.total ? "#16a34a" : "#9ca3af" }}>{money(l.total)}</div>
                <div style={{ fontSize: 12, color: "#6b7280" }}>
                  {l.members.length} eligible member{l.members.length !== 1 ? "s" : ""}
                </div>
              </div>
            </div>

            {l.unmarked > 0 && (
              <div style={{ marginTop: 8, fontSize: 12, color: "#b45309", background: "#fffbeb", borderRadius: 8, padding: "6px 10px" }}>
                {l.unmarked} member{l.unmarked !== 1 ? "s are" : " is"} not marked Senior/Junior — they earn nothing until marked on the Team Leaders page.
              </div>
            )}

            {l.members.length > 0 && (
              <div style={{ overflowX: "auto", marginTop: 10 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ textAlign: "left", color: "#6b7280", fontSize: 11, textTransform: "uppercase" }}>
                      <th style={{ padding: "6px 8px" }}>Member</th>
                      <th style={{ padding: "6px 8px" }}>Level</th>
                      <th style={{ padding: "6px 8px" }}>KPI</th>
                      <th style={{ padding: "6px 8px", textAlign: "right" }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {l.members.map((m) => (
                      <tr key={m._id} style={{ borderTop: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "8px" }}>{m.member_name}</td>
                        <td style={{ padding: "8px" }}><LevelBadge level={m.level} /></td>
                        <td style={{ padding: "8px" }}>{m.kpi_score}%</td>
                        <td style={{ padding: "8px", textAlign: "right", fontWeight: 600 }}>{money(m.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
              {l.state === "paid" ? (
                <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#16a34a" }}>
                  <CheckCircle2 size={14} /> Paid by {l.paid_by_name || "—"} · {fmtDate(l.paid_at)}
                </span>
              ) : l.state === "approved" ? (
                <>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#2563eb" }}>
                    Approved by {l.approved_by_name || "—"} · {fmtDate(l.approved_at)} · month closed
                  </span>
                  <button style={btn} onClick={() => { setPayDate(todayStr()); setPayFor(l); }}>
                    Pay {money(l.total)}
                  </button>
                </>
              ) : l.total > 0 ? (
                canApprove ? (
                  <button style={btn} onClick={() => setApproveFor(l)}>Approve {money(l.total)}</button>
                ) : (
                  <span style={{ fontSize: 12, color: "#d97706", fontWeight: 600 }}>Waiting for HR approval</span>
                )
              ) : (
                <span style={{ fontSize: 12, color: "#9ca3af" }}>No eligible members yet</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Approve confirm */}
      {approveFor && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}
          onClick={() => !approving && setApproveFor(null)}
        >
          <div style={{ background: "#fff", borderRadius: 14, padding: 22, width: "min(420px,92vw)" }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 6px" }}>Approve {approveFor.leader_name}?</h3>
            <p style={{ fontSize: 13, color: "#374151", margin: "0 0 10px" }}>
              {money(approveFor.total)} for {approveFor.members.length} member{approveFor.members.length !== 1 ? "s" : ""} — {period}.
            </p>
            <p style={{ fontSize: 12, color: "#b45309", background: "#fffbeb", borderRadius: 8, padding: "6px 10px", margin: "0 0 12px" }}>
              After approval this month is closed for this leader — the amount is fixed and members who reach the target later are not added. Payment is done next (HR or Accounts).
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <button style={btnGhost} disabled={approving} onClick={() => setApproveFor(null)}>Cancel</button>
              <button style={btn} disabled={approving} onClick={approve}>{approving ? "Approving…" : "Confirm & approve"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Pay confirm */}
      {payFor && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}
          onClick={() => !paying && setPayFor(null)}
        >
          <div style={{ background: "#fff", borderRadius: 14, padding: 22, width: "min(420px,92vw)" }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 6px" }}>Pay {payFor.leader_name}?</h3>
            <p style={{ fontSize: 13, color: "#374151", margin: "0 0 10px" }}>
              {money(payFor.total)} for {payFor.members.length} member{payFor.members.length !== 1 ? "s" : ""} — {period}.
            </p>
            <label style={{ fontSize: 12, color: "#6b7280" }}>
              Paid date
              <input style={{ ...input, marginTop: 4 }} type="date" value={payDate} max={todayStr()} onChange={(e) => setPayDate(e.target.value)} />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <button style={btnGhost} disabled={paying} onClick={() => setPayFor(null)}>Cancel</button>
              <button style={btn} disabled={paying || !payDate} onClick={pay}>{paying ? "Paying…" : "Confirm & pay"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}