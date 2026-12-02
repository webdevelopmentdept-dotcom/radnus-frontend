import { useState, useEffect } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line,
} from "recharts";
import { complaintApi, errMsg, catLabel, STATUS, ui, muted, line, accent } from "./complaintShared";

const Panel = ({ title, children }) => (
  <div style={{ ...ui.card, minWidth: 0 }}>
    <div style={{ fontWeight: 700, marginBottom: 10 }}>{title}</div>
    {children}
  </div>
);

const Kpi = ({ label, value, warn }) => (
  <div style={{ ...ui.card, padding: "10px 16px", minWidth: 130, borderColor: warn && value ? "#f59e0b" : line }}>
    <div style={{ fontSize: 22, fontWeight: 800 }}>{value ?? "–"}</div>
    <div style={{ fontSize: 12, color: muted }}>{label}</div>
  </div>
);

const HBar = ({ data }) =>
  !data.length ? <div style={{ color: muted, fontSize: 13 }}>No data</div> : (
    <ResponsiveContainer width="100%" height={Math.max(180, data.length * 34)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" allowDecimals={false} />
        <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12 }} />
        <Tooltip />
        <Bar dataKey="n" name="Complaints" fill={accent} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );

export default function ComplaintAnalytics() {
  const [range, setRange] = useState({ from: "", to: "" });
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    setD(null); setErr("");
    complaintApi("admin").get("/analytics", { params: range })
      .then(({ data }) => setD(data))
      .catch((e) => setErr(errMsg(e, "Could not load analytics")));
  }, [range]);

  const cat = d ? Object.entries(d.byCategory || {}).map(([k, n]) => ({ name: catLabel(k), n })).sort((a, b) => b.n - a.n) : [];
  const st = d ? Object.entries(d.byStatus || {}).map(([k, n]) => ({ name: STATUS[k]?.label || k, n })) : [];

  return (
    <div style={ui.page}>
      <div style={{ ...ui.card, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Filed between</span>
        <input type="date" style={{ ...ui.input, width: "auto" }} value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        <span>and</span>
        <input type="date" style={{ ...ui.input, width: "auto" }} value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
        {(range.from || range.to) && <button style={ui.btnGhost} onClick={() => setRange({ from: "", to: "" })}>Clear</button>}
      </div>

      {err && <div style={{ color: "#b91c1c", marginBottom: 10 }}>{err}</div>}
      {!d && !err && <div style={{ color: muted }}>Loading…</div>}

      {d && (
        <>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
            <Kpi label="Total complaints" value={d.total} />
            <Kpi label={`Avg resolution (days, ${d.resolvedCount} closed)`} value={d.avgResolutionDays} />
            <Kpi label={`Not reviewed in ${d.settings.ackHours}h`} value={d.sla.ackWaiting} warn />
            <Kpi label={`Open > ${d.settings.closeDays} days`} value={d.sla.openOverdue} warn />
            <Kpi label="Closed late" value={d.sla.closedLate} warn />
            <Kpi label="SLA breaches (total)" value={d.sla.breachedTotal} warn />
          </div>

          <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
            <Panel title={range.from || range.to ? "Month-wise trend" : "Month-wise trend (last 12 months)"}>
              {!d.byMonth.length ? <div style={{ color: muted, fontSize: 13 }}>No data</div> : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={d.byMonth} margin={{ left: 0, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="n" name="Complaints" stroke={accent} strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Panel>
            <Panel title="By category"><HBar data={cat} /></Panel>
            <Panel title="By accused department"><HBar data={d.byDepartment} /></Panel>
            <Panel title="By status"><HBar data={st} /></Panel>
          </div>
        </>
      )}
    </div>
  );
}