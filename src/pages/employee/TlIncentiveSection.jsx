import { useEffect, useState } from "react";
import axios from "axios";
import { Users, CheckCircle2, Hourglass, ChevronDown, ChevronUp } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";

const Level = ({ level }) => (
  <span
    style={{
      fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 999,
      background: level === "senior" ? "#ecfdf5" : "#fffbeb",
      color: level === "senior" ? "#047857" : "#b45309",
    }}
  >
    {level === "senior" ? "Senior" : "Junior"}
  </span>
);

// Team Lead incentive (shown only to team leaders)
export default function TlIncentiveSection() {
  const [data, setData] = useState(null);
  const [showPast, setShowPast] = useState(false);

  const load = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/tl-incentive/my`);
      setData(res.data);
    } catch {
      setData(null); // not a leader / failed -> section stays hidden
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 60000); // live: new eligible members show up on their own
    return () => clearInterval(t);
  }, []);

  if (!data?.isLeader) return null;

  const cur = data.months.find((m) => m.period === data.current_period);
  const past = data.months.filter((m) => m.period !== data.current_period && (m.members.length || m.paid));
  const cfg = data.config || {};

  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 14, padding: 16, marginBottom: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Users size={18} color="#4f46e5" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#1a1a2e" }}>Team Lead Incentive</div>
            <div style={{ fontSize: 12, color: "#6b7280" }}>
              Each team member who reaches {cfg.threshold}% KPI earns you {money(cfg.senior_amount)} (Senior) / {money(cfg.junior_amount)} (Junior)
            </div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 700 }}>{data.current_period}</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: cur?.total ? "#16a34a" : "#9ca3af" }}>{money(cur?.total)}</div>
          {cur?.paid && (
            <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 700, display: "flex", alignItems: "center", gap: 4, justifyContent: "flex-end" }}>
              <CheckCircle2 size={12} /> Paid {fmtDate(cur.paid_at)}
            </div>
          )}
        </div>
      </div>

      {/* Eligible members this month */}
      <div style={{ marginTop: 12 }}>
        {cur?.members?.length ? (
          cur.members.map((m) => (
            <div key={m._id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: "1px solid #f1f5f9" }}>
              <CheckCircle2 size={16} color="#16a34a" />
              <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{m.member_name}</span>
              <Level level={m.level} />
              <span style={{ fontSize: 12, color: "#6b7280", minWidth: 40, textAlign: "right" }}>{m.kpi_score}%</span>
              <span style={{ fontSize: 13, fontWeight: 800, minWidth: 64, textAlign: "right" }}>{money(m.amount)}</span>
            </div>
          ))
        ) : (
          <div style={{ fontSize: 13, color: "#9ca3af", padding: "10px 0" }}>
            No team member has reached {cfg.threshold}% yet this month.
          </div>
        )}
      </div>

      {/* Members still working towards the target */}
      {data.progress?.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
            <Hourglass size={12} /> Not yet at {cfg.threshold}%
          </div>
          {data.progress.map((m) => (
            <div key={m.member_id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0" }}>
              <span style={{ flex: 1, fontSize: 13, color: "#374151" }}>{m.member_name}</span>
              <Level level={m.level} />
              <div style={{ width: 70, height: 6, background: "#f3f4f6", borderRadius: 99, overflow: "hidden" }}>
                <div style={{ width: `${Math.min(m.kpi_score, 100)}%`, height: "100%", background: "#f59e0b" }} />
              </div>
              <span style={{ fontSize: 12, color: "#6b7280", minWidth: 40, textAlign: "right" }}>{m.kpi_score}%</span>
              <span style={{ fontSize: 12, color: "#9ca3af", minWidth: 64, textAlign: "right" }}>{money(m.amount)}</span>
            </div>
          ))}
        </div>
      )}

      {data.unmarked > 0 && (
        <div style={{ marginTop: 10, fontSize: 12, color: "#b45309", background: "#fffbeb", borderRadius: 8, padding: "6px 10px" }}>
          {data.unmarked} team member{data.unmarked !== 1 ? "s are" : " is"} not marked Senior/Junior by HR yet, so they are not counted.
        </div>
      )}

      {/* Past months */}
      {past.length > 0 && (
        <div style={{ marginTop: 12, borderTop: "1px solid #f1f5f9", paddingTop: 8 }}>
          <button
            onClick={() => setShowPast((v) => !v)}
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 700, color: "#4f46e5", display: "flex", alignItems: "center", gap: 4, padding: 0 }}
          >
            Previous months ({past.length}) {showPast ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {showPast &&
            past.map((m) => (
              <div key={m.period} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", fontSize: 13 }}>
                <span>
                  <b>{m.period}</b>{" "}
                  <span style={{ color: "#6b7280", fontSize: 12 }}>· {m.members.length} member{m.members.length !== 1 ? "s" : ""}</span>
                </span>
                <span>
                  <b>{money(m.total)}</b>{" "}
                  <span style={{ fontSize: 11, fontWeight: 700, color: m.paid ? "#16a34a" : "#d97706" }}>
                    {m.paid ? `Paid ${fmtDate(m.paid_at)}` : "Awaiting payment"}
                  </span>
                </span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}