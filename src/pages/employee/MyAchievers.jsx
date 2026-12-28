import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import EmployeeLayout from "./EmployeeLayout";

// Employee view: "Road to the Achievers' Club". Read only. Shows where the employee stands, what is still needed and past memberships.
const API = `${import.meta.env.VITE_API_BASE_URL}/api/achievers`;
const C = { text: "#111827", sub: "#6b7280", border: "#e5e7eb", blue: "#2563eb", green: "#047857", red: "#b91c1c", amber: "#b45309" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const errMsg = (e) => e?.response?.data?.message || e?.message || "Something went wrong";
const fmt = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
const pct = (n) => (n === null || n === undefined ? "—" : `${n}%`);

const card = { background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, padding: 18, marginBottom: 16, color: C.text };
const h3 = { margin: "0 0 12px", fontSize: 15, color: C.text };
const LEVEL_LOOK = {
  silver:   { color: "#475569", bg: "#e2e8f0" },
  gold:     { color: "#a16207", bg: "#fef3c7" },
  platinum: { color: "#0e7490", bg: "#cffafe" },
  diamond:  { color: "#6d28d9", bg: "#ede9fe" },
  elite:    { color: "#b91c1c", bg: "#fee2e2" },
};

// progress bar with a small marker at the target
function Bar({ value, max, target, color }) {
  const w = Math.max(0, Math.min(100, max ? (value / max) * 100 : 0));
  const t = target !== undefined && max ? Math.max(0, Math.min(100, (target / max) * 100)) : null;
  return (
    <div style={{ position: "relative", height: 10, background: "#e5e7eb", borderRadius: 999, margin: "6px 0 4px" }}>
      <div style={{ width: `${w}%`, height: "100%", background: color, borderRadius: 999 }} />
      {t !== null && <div title="Target" style={{ position: "absolute", left: `${t}%`, top: -3, width: 2, height: 16, background: C.text }} />}
    </div>
  );
}
function Row({ title, value, note, ok, children }) {
  return (
    <div style={{ padding: "10px 0", borderTop: `1px solid ${C.border}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 14, color: C.text }}>
        <b>{title}</b>
        <span style={{ color: ok ? C.green : C.amber, fontWeight: 700 }}>{ok ? "✔ " : ""}{value}</span>
      </div>
      {children}
      {note && <p style={{ margin: 0, fontSize: 12, color: C.sub }}>{note}</p>}
    </div>
  );
}

function MembershipCard({ a }) {
  const look = LEVEL_LOOK[a.level_key] || LEVEL_LOOK.platinum;
  return (
    <div style={{ borderRadius: 14, padding: 22, marginBottom: 16, background: "linear-gradient(135deg, #1e1b4b, #4c1d95)", color: "#fff" }}>
      <p style={{ margin: 0, fontSize: 12, letterSpacing: 1, textTransform: "uppercase", color: "#c4b5fd" }}>Radnus Achievers' Club · {a.year}</p>
      <p style={{ margin: "8px 0 2px", fontSize: 26, fontWeight: 700, color: "#fff" }}>{a.level_label}</p>
      <p style={{ margin: 0, fontSize: 15, color: "#ddd6fe" }}>{a.streak_title}{a.streak_years > 1 ? ` · ${a.streak_years} years in a row` : ""}</p>
      <div style={{ display: "flex", gap: 24, marginTop: 16, flexWrap: "wrap", fontSize: 13, color: "#fff" }}>
        <div><span style={{ color: "#c4b5fd" }}>Member ID</span><br /><b style={{ fontSize: 16, color: "#fff" }}>{a.member_id}</b></div>
        <div><span style={{ color: "#c4b5fd" }}>Weighted score</span><br /><b style={{ fontSize: 16, color: "#fff" }}>{pct(a.weighted_score)}</b></div>
        <div><span style={{ color: "#c4b5fd" }}>Valid until</span><br /><b style={{ fontSize: 16, color: "#fff" }}>{fmt(a.valid_until)}</b></div>
      </div>
      <span style={{ display: "inline-block", marginTop: 14, background: look.bg, color: look.color, padding: "3px 12px", borderRadius: 999, fontSize: 12, fontWeight: 700 }}>Approved by the MD</span>
    </div>
  );
}

export default function MyAchievers() {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  const load = useCallback(async () => {
    try {
      const r = await axios.get(`${API}/my`, { params: { year } });
      setData(r.data.data); setErr(null);
    } catch (e) { setErr(errMsg(e)); } finally { setLoading(false); }
  }, [year]);
  useEffect(() => { load(); }, [load]);

  const a = data?.assessment;
  const rules = data?.rules;
  const years = Array.from(new Set([thisYear - 1, thisYear, thisYear + 1, 2026])).sort();
  const w = rules?.weights || {};
  const minMonths = rules?.min_months ?? 9;
  const minAvg = rules?.min_avg_kpi ?? 90;
  const monthPct = rules?.month_kpi_pct ?? 90;
  const levels = (rules?.levels || []).slice().sort((x, y) => x.min - y.min);

  let banner = null;
  if (a) {
    if (a.status === "pending_admin") banner = { bg: "#fffbeb", border: "#fcd34d", color: C.amber, text: "Your entry is under review. HR has verified it and it is waiting for the MD's final approval." };
    else if (a.status === "declined") banner = { bg: "#f3f4f6", border: C.border, color: C.sub, text: `You were not selected for the Achievers' Club for ${a.year}. Keep going, you can earn it again next year.` };
    else if (a.status === "tracking" && a.auto_eligible) banner = { bg: "#ecfdf5", border: "#6ee7b7", color: C.green, text: "You meet the KPI rules. HR will now verify the remaining points (quality, compliance, skill and team contribution)." };
    else if (a.status === "tracking") banner = { bg: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8", text: "You are on the road to the Achievers' Club. Here is where you stand and what is still needed." };
  }

  const comps = a ? [
    ["Annual KPI", "annual_kpi", a.annual_kpi, "System"],
    ["Monthly consistency", "consistency", a.consistency, "System"],
    ["Quality and customer service", "quality", a.quality, "HR"],
    ["Process and PMS compliance", "compliance", a.compliance, "HR"],
    ["Skill development", "skill", a.skill, "HR"],
    ["Team contribution", "team", a.team, "HR"],
  ] : [];
  const reviewed = Object.fromEntries((a?.monthly || []).map((m) => [m.period, m]));

  return (
    <EmployeeLayout pageTitle="Achievers' Club">
      <div style={{ padding: "28px 32px", background: "#f4f6fb", minHeight: "100vh", boxSizing: "border-box" }}>
        <div style={{ maxWidth: 860 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 24, color: C.text }}>Road to the Achievers' Club</h1>
              <p style={{ margin: "6px 0 20px", fontSize: 14, color: C.sub }}>Earn your place through steady, high performance. Your scores update as each month is reviewed.</p>
            </div>
            <select aria-label="Year" value={year} onChange={(e) => { setYear(Number(e.target.value)); setLoading(true); }}
              style={{ padding: "8px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, color: C.text, background: "#fff" }}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          {loading && <p style={{ color: C.sub }}>Loading...</p>}
          {err && <p style={{ color: C.red }}>{err}</p>}

          {!loading && !err && !a && (
            <div style={card}>
              <p style={{ margin: 0, fontSize: 14, color: C.sub }}>There is no KPI review for {year} yet. Once your monthly reviews are done, your progress will appear here.</p>
            </div>
          )}

          {a && a.status === "approved" && <MembershipCard a={a} />}
          {a && banner && <div style={{ ...card, background: banner.bg, border: `1px solid ${banner.border}`, color: banner.color, fontSize: 14, fontWeight: 600 }}>{banner.text}</div>}

          {a && (
            <>
              <div style={card}>
                <h3 style={h3}>Your progress in {a.year}</h3>
                <Row title="Annual average KPI" value={`${pct(a.annual_kpi)} (need ${minAvg}%)`} ok={a.auto_checks?.avg_ok} note="Average of your eligible monthly KPI scores.">
                  <Bar value={a.annual_kpi} max={100} target={minAvg} color={a.auto_checks?.avg_ok ? C.green : C.blue} />
                </Row>
                <Row title={`Months with ${monthPct}%+ KPI`} value={`${a.months_90} of ${a.eligible_months} (need ${a.required_90_months})`} ok={a.auto_checks?.consistency_ok} note={`You need ${monthPct}%+ in at least ${rules?.consistent_months_pct ?? 75}% of your eligible months.`}>
                  <Bar value={a.months_90} max={Math.max(a.eligible_months, 1)} target={a.required_90_months} color={a.auto_checks?.consistency_ok ? C.green : C.blue} />
                </Row>
                <Row title="Eligible months" value={`${a.eligible_months} (need ${minMonths})`} ok={a.auto_checks?.months_ok} note="Months that count towards the assessment.">
                  <Bar value={a.eligible_months} max={12} target={minMonths} color={a.auto_checks?.months_ok ? C.green : C.blue} />
                </Row>
                <Row title="No active PIP" value={a.auto_checks?.pip_ok ? "Yes" : "No"} ok={a.auto_checks?.pip_ok} />
              </div>

              {a.status === "tracking" && a.remaining?.months_left > 0 && (
                <div style={card}>
                  <h3 style={h3}>What you need in the remaining {a.remaining.months_left} month{a.remaining.months_left === 1 ? "" : "s"}</h3>
                  {a.remaining.reachable ? (
                    <p style={{ margin: 0, fontSize: 14, color: C.text }}>
                      Average about <b>{a.remaining.needed_avg}%</b> and score {monthPct}%+ in at least <b>{a.remaining.needed_90_months}</b> more month{a.remaining.needed_90_months === 1 ? "" : "s"}.
                    </p>
                  ) : (
                    <p style={{ margin: 0, fontSize: 14, color: C.sub }}>The Achievers' Club rules can no longer be met for {a.year}. Keep up the good work, you can earn it next year.</p>
                  )}
                </div>
              )}

              {a.status === "tracking" && a.blockers?.length > 0 && (
                <div style={card}>
                  <h3 style={h3}>Still pending</h3>
                  <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14, color: C.text, lineHeight: 1.7 }}>{a.blockers.map((b, i) => <li key={i}>{b}</li>)}</ul>
                </div>
              )}

              <div style={card}>
                <h3 style={h3}>Your score</h3>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, color: C.text }}>
                    <thead><tr>{["Part", "Weight", "Your score", "Points", "Source"].map((t) => <th key={t} style={{ textAlign: "left", fontSize: 12, color: C.sub, padding: "6px 8px", borderBottom: `1px solid ${C.border}` }}>{t}</th>)}</tr></thead>
                    <tbody>
                      {comps.map(([name, key, val, src]) => (
                        <tr key={key}>
                          <td style={{ padding: "8px", borderBottom: `1px solid ${C.border}`, color: C.text }}>{name}</td>
                          <td style={{ padding: "8px", borderBottom: `1px solid ${C.border}`, color: C.text }}>{w[key]}%</td>
                          <td style={{ padding: "8px", borderBottom: `1px solid ${C.border}`, color: C.text }}>{val === null || val === undefined ? <span style={{ color: C.sub }}>Pending</span> : `${val}%`}</td>
                          <td style={{ padding: "8px", borderBottom: `1px solid ${C.border}`, color: C.text }}>{val === null || val === undefined ? "—" : (Math.round((w[key] * val) / 100 * 100) / 100)}</td>
                          <td style={{ padding: "8px", borderBottom: `1px solid ${C.border}`, color: C.sub }}>{src === "System" ? "From your reviews" : "Entered by HR"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p style={{ margin: "12px 0 0", fontSize: 14, color: C.text }}>
                  {a.weighted_score !== null && a.weighted_score !== undefined
                    ? <>Final weighted score: <b>{pct(a.weighted_score)}</b>{a.level_label ? <> · <b>{a.level_label}</b></> : null}</>
                    : <>Score so far: <b>{pct(a.partial_score)}</b> <span style={{ color: C.sub }}>(the final score is ready once HR enters the pending parts)</span></>}
                </p>
              </div>

              <div style={card}>
                <h3 style={h3}>Levels</h3>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {levels.map((l) => {
                    const look = LEVEL_LOOK[l.key] || LEVEL_LOOK.silver;
                    const mine = a.weighted_score !== null && a.weighted_score !== undefined && a.level_key === l.key;
                    return (
                      <div key={l.key} style={{ flex: "1 1 130px", border: `2px solid ${mine ? look.color : C.border}`, background: mine ? look.bg : "#fff", borderRadius: 10, padding: "10px 12px" }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: look.color }}>{l.label}{mine ? " ✔" : ""}</div>
                        <div style={{ fontSize: 12, color: C.sub }}>from {l.min}%</div>
                        <div style={{ fontSize: 11, color: C.sub }}>{l.member ? "Club member" : "Recognition"}</div>
                      </div>
                    );
                  })}
                </div>
                <p style={{ margin: "10px 0 0", fontSize: 12, color: C.sub }}>Club membership starts from Platinum, and every eligibility rule must also be met.</p>
              </div>

              <div style={card}>
                <h3 style={h3}>Your monthly KPI</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: 8 }}>
                  {MONTHS.map((m) => {
                    const rec = reviewed[`${m} ${a.year}`];
                    const good = rec && rec.score >= monthPct;
                    return (
                      <div key={m} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", background: !rec ? "#f9fafb" : rec.excluded ? "#f3f4f6" : good ? "#ecfdf5" : "#fff" }}>
                        <div style={{ fontSize: 12, color: C.sub }}>{m.slice(0, 3)}</div>
                        <div style={{ fontWeight: 700, fontSize: 15, color: !rec ? C.sub : rec.excluded ? C.sub : good ? C.green : C.amber }}>{rec ? `${rec.score}%` : "—"}</div>
                        {rec?.excluded && <div style={{ fontSize: 11, color: C.sub }}>Not counted</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {data?.memberships?.length > 0 && (
            <div style={card}>
              <h3 style={h3}>Your membership history</h3>
              {data.memberships.map((m) => (
                <div key={m.member_id} style={{ borderTop: `1px solid ${C.border}`, padding: "10px 0", fontSize: 14, color: C.text }}>
                  <b>{m.year}</b> · {m.level_label} · <span style={{ color: C.sub }}>{m.streak_title}{m.streak_years > 1 ? ` (${m.streak_years} years in a row)` : ""}</span>
                  <div style={{ fontSize: 12, color: C.sub }}>{m.member_id} · valid until {fmt(m.valid_until)}</div>
                </div>
              ))}
            </div>
          )}

          {rules && (
            <div style={card}>
              <h3 style={h3}>How it works</h3>
              <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14, color: C.text, lineHeight: 1.7 }}>
                <li>At least {minMonths} eligible months in the year.</li>
                <li>Annual average KPI of {minAvg}% or more.</li>
                <li>{monthPct}%+ KPI in at least {rules.consistent_months_pct}% of the months (rounded up).</li>
                <li>No active PIP, satisfactory quality, policy compliance and mandatory training.</li>
                <li>Final approval by HR and the MD. Membership is for one year and has to be earned again.</li>
                <li>Repeat achievers get special titles: {(rules.streak_titles || []).map((s) => `${s.label} (${s.years} yr)`).join(", ")}.</li>
              </ul>
              <p style={{ margin: "12px 0 0", fontSize: 12, color: C.sub }}>If you think a number looks wrong, please talk to HR.</p>
            </div>
          )}
        </div>
      </div>
    </EmployeeLayout>
  );
}