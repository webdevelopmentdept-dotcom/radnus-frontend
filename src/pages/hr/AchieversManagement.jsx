import { useState, useEffect, useCallback } from "react";
import axios from "axios";

// Achievers' Club screen used by HR (/hr/dashboard/performance/achievers) and Admin (/admin/achievers).
// HR enters the 4 scores + 3 checks and recommends. Only Admin (MD) can approve / send back / decline and change the rules.
const API = `${import.meta.env.VITE_API_BASE_URL}/api/achievers`;
const C = { text: "#111827", sub: "#6b7280", border: "#e5e7eb", blue: "#2563eb", green: "#047857", red: "#b91c1c", amber: "#b45309" };
// Admin / HR layouts set their own text colours. This keeps every piece of text on this page readable.
const ACH_CSS = ".ach-scope, .ach-scope td, .ach-scope label, .ach-scope li, .ach-scope b, .ach-scope strong, .ach-scope option { color: #111827; }";

const errMsg = (e) => e?.response?.data?.message || e?.message || "Something went wrong";
const fmt = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
const pct = (n) => (n === null || n === undefined ? "—" : `${n}%`);

const STATUS = {
  tracking:      { label: "Tracking",          color: "#1d4ed8", bg: "#dbeafe" },
  pending_admin: { label: "Waiting for Admin", color: "#b45309", bg: "#fef3c7" },
  approved:      { label: "Member",            color: "#047857", bg: "#d1fae5" },
  declined:      { label: "Not selected",      color: "#6b7280", bg: "#f3f4f6" },
};
const LEVEL_LOOK = {
  silver:   { color: "#475569", bg: "#e2e8f0" },
  gold:     { color: "#a16207", bg: "#fef3c7" },
  platinum: { color: "#0e7490", bg: "#cffafe" },
  diamond:  { color: "#6d28d9", bg: "#ede9fe" },
  elite:    { color: "#b91c1c", bg: "#fee2e2" },
};
const TABS = [
  { key: "ready",         label: "Ready for review", test: (a) => a.status === "tracking" && a.auto_eligible },
  { key: "tracking",      label: "All tracking",     test: (a) => a.status === "tracking" },
  { key: "pending_admin", label: "Awaiting Admin",   test: (a) => a.status === "pending_admin" },
  { key: "members",       label: "Members",          test: (a) => a.status === "approved" },
  { key: "declined",      label: "Not selected",     test: (a) => a.status === "declined" },
  { key: "board",         label: "Leaderboard" },
  { key: "rules",         label: "Rules" },
];

const input = { padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 14, width: "100%", boxSizing: "border-box", fontFamily: "inherit", color: C.text, background: "#fff" };
const btn = (bg, color = "#fff", border = "none") => ({ padding: "9px 16px", background: bg, color, border, borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: "pointer" });
const th = { textAlign: "left", fontSize: 12, color: C.sub, fontWeight: 600, padding: "10px 12px", borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap" };
const td = { padding: "12px", borderBottom: `1px solid ${C.border}`, fontSize: 14, verticalAlign: "top", color: C.text };

const Chip = ({ status }) => {
  const s = STATUS[status] || STATUS.tracking;
  return <span style={{ background: s.bg, color: s.color, padding: "3px 10px", borderRadius: 999, fontWeight: 600, fontSize: 12, whiteSpace: "nowrap" }}>{s.label}</span>;
};
const LevelChip = ({ k, label }) => {
  if (!k) return <span style={{ color: C.sub, fontSize: 13 }}>—</span>;
  const l = LEVEL_LOOK[k] || LEVEL_LOOK.silver;
  return <span style={{ background: l.bg, color: l.color, padding: "3px 10px", borderRadius: 999, fontWeight: 700, fontSize: 12, whiteSpace: "nowrap" }}>{label}</span>;
};
const Box = ({ title, children, tone }) => (
  <div style={{ border: `1px solid ${tone === "warn" ? "#fcd34d" : C.border}`, background: tone === "warn" ? "#fffbeb" : "#fff", borderRadius: 10, padding: 14, marginBottom: 14 }}>
    {title && <p style={{ margin: "0 0 10px", fontWeight: 700, fontSize: 13, color: C.text }}>{title}</p>}
    {children}
  </div>
);
const Label = ({ children }) => <label style={{ display: "block", fontSize: 12, color: C.sub, fontWeight: 600, margin: "10px 0 4px" }}>{children}</label>;
const Note = ({ msg }) => (msg ? <p style={{ margin: "10px 0 0", fontSize: 13, color: msg.type === "error" ? C.red : C.green }}>{msg.text}</p> : null);
const Tick = ({ ok, children }) => (
  <p style={{ margin: "4px 0", fontSize: 13, color: C.text }}><span style={{ color: ok ? C.green : C.red, fontWeight: 700 }}>{ok ? "✔" : "✘"}</span> {children}</p>
);

function Drawer({ children, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,.35)", zIndex: 1000, display: "flex", justifyContent: "flex-end" }} onClick={onClose}>
      <div style={{ width: "min(620px, 100%)", background: "#fff", color: C.text, height: "100%", overflowY: "auto", padding: 22, boxSizing: "border-box" }} onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} style={{ float: "right", background: "none", border: "none", fontSize: 24, cursor: "pointer", color: C.sub, lineHeight: 1 }} aria-label="Close">×</button>
        {children}
      </div>
    </div>
  );
}

/* ───────────────────────── detail drawer ───────────────────────── */
function AchDetail({ id, cfg, isAdmin, onClose, onChanged }) {
  const [doc, setDoc] = useState(null);
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);
  const [vals, setVals] = useState({ quality: "", compliance: "", skill: "", team: "" });
  const [checks, setChecks] = useState({ quality_ok: false, policy_ok: false, training_ok: false });
  const [hrNotes, setHrNotes] = useState("");
  const [exOpen, setExOpen] = useState(null);
  const [exReason, setExReason] = useState("");
  const [adminText, setAdminText] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await axios.get(`${API}/${id}`);
      const d = r.data.data;
      setDoc(d);
      setVals({ quality: d.quality ?? "", compliance: d.compliance ?? "", skill: d.skill ?? "", team: d.team ?? "" });
      setChecks({ quality_ok: !!d.checks?.quality_ok, policy_ok: !!d.checks?.policy_ok, training_ok: !!d.checks?.training_ok });
      setHrNotes(d.checks?.notes || "");
    } catch (e) { setNote({ text: errMsg(e), type: "error" }); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const act = async (path, body, okText) => {
    try {
      setBusy(true); setNote(null);
      await axios.post(`${API}/${id}/${path}`, body);
      await load();
      onChanged();
      setNote({ text: okText, type: "ok" });
    } catch (e) {
      const blockers = e?.response?.data?.blockers;
      setNote({ text: errMsg(e) + (blockers?.length ? `: ${blockers.join("; ")}` : ""), type: "error" });
    } finally { setBusy(false); }
  };

  if (!doc) {
    return <Drawer onClose={onClose}><p style={{ color: note ? C.red : C.sub }}>{note ? note.text : "Loading..."}</p></Drawer>;
  }

  const w = cfg?.weights || { annual_kpi: 50, consistency: 20, quality: 10, compliance: 10, skill: 5, team: 5 };
  const minMonths = cfg?.min_months ?? 9;
  const tracking = doc.status === "tracking";
  const allScores = ["quality", "compliance", "skill", "team"].every((k) => doc[k] !== null && doc[k] !== undefined);
  const hrChecks = !!(doc.checks?.quality_ok && doc.checks?.policy_ok && doc.checks?.training_ok);
  const exMap = Object.fromEntries((doc.excluded_months || []).map((e) => [e.period, e]));
  const FIELDS = [["quality", "Quality and customer service"], ["compliance", "Process and PMS compliance"], ["skill", "Skill development"], ["team", "Team contribution"]];

  const saveInputs = () => {
    for (const [k, name] of FIELDS) {
      if (vals[k] === "") continue;
      const v = Number(vals[k]);
      if (!Number.isFinite(v) || v < 0 || v > 100) return setNote({ text: `${name} must be between 0 and 100`, type: "error" });
    }
    const body = { checks: { ...checks, notes: hrNotes } };
    FIELDS.forEach(([k]) => { body[k] = vals[k] === "" ? null : Number(vals[k]); });
    act("inputs", body, "Saved");
  };

  return (
    <Drawer onClose={onClose}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div>
          <p style={{ margin: 0, fontSize: 12, color: C.sub }}>Assessment year {doc.year}</p>
          <h2 style={{ margin: "2px 0 4px", fontSize: 20, color: C.text }}>{doc.employee_name}</h2>
          <p style={{ margin: 0, fontSize: 13, color: C.sub }}>{[doc.employee_code, doc.designation, doc.department].filter(Boolean).join(" · ")}</p>
        </div>
        <div style={{ textAlign: "right", paddingRight: 28 }}><Chip status={doc.status} /><div style={{ marginTop: 6 }}><LevelChip k={doc.level_key} label={doc.level_label} /></div></div>
      </div>

      <div style={{ marginTop: 16 }}>
        <Box title="Numbers (worked out by the system)">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, fontSize: 13 }}>
            <div><span style={{ color: C.sub }}>Annual KPI ({w.annual_kpi}%)</span><br /><b style={{ fontSize: 18 }}>{pct(doc.annual_kpi)}</b></div>
            <div><span style={{ color: C.sub }}>Consistency ({w.consistency}%)</span><br /><b style={{ fontSize: 18 }}>{pct(doc.consistency)}</b></div>
            <div><span style={{ color: C.sub }}>Weighted score</span><br /><b style={{ fontSize: 18 }}>{doc.weighted_score !== null && doc.weighted_score !== undefined ? pct(doc.weighted_score) : "Pending HR scores"}</b></div>
            <div><span style={{ color: C.sub }}>Eligible months</span><br />{doc.eligible_months} (need {minMonths})</div>
            <div><span style={{ color: C.sub }}>{cfg?.month_kpi_pct ?? 90}%+ months</span><br />{doc.months_90} (need {doc.required_90_months})</div>
            <div><span style={{ color: C.sub }}>Score so far</span><br />{pct(doc.partial_score)}</div>
          </div>
        </Box>

        <Box title="Membership rules">
          <Tick ok={doc.auto_checks?.months_ok}>At least {minMonths} eligible months ({doc.eligible_months} so far)</Tick>
          <Tick ok={doc.auto_checks?.avg_ok}>Annual average KPI {cfg?.min_avg_kpi ?? 90}% or more ({pct(doc.annual_kpi)})</Tick>
          <Tick ok={doc.auto_checks?.consistency_ok}>{cfg?.month_kpi_pct ?? 90}%+ KPI in at least {cfg?.consistent_months_pct ?? 75}% of months ({doc.months_90} of {doc.eligible_months}, need {doc.required_90_months})</Tick>
          <Tick ok={doc.auto_checks?.pip_ok}>No active PIP</Tick>
          <Tick ok={allScores}>HR scores entered (quality, compliance, skill, team)</Tick>
          <Tick ok={hrChecks}>HR checks done (quality, policy, training)</Tick>
          <Tick ok={!!doc.level_key && (cfg?.levels || []).find((l) => l.key === doc.level_key)?.member}>Weighted score reaches Platinum or above</Tick>
        </Box>

        {tracking && doc.blockers?.length > 0 && (
          <Box tone="warn" title="Still missing">
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>{doc.blockers.map((b, i) => <li key={i}>{b}</li>)}</ul>
          </Box>
        )}
        {tracking && doc.remaining?.months_left > 0 && (
          <Box title={`Remaining target (${doc.remaining.months_left} month${doc.remaining.months_left === 1 ? "" : "s"} left in ${doc.year})`}>
            <p style={{ margin: 0, fontSize: 13 }}>
              {doc.remaining.reachable
                ? `Needs about ${doc.remaining.needed_avg}% on average in the remaining months and ${doc.remaining.needed_90_months} more month${doc.remaining.needed_90_months === 1 ? "" : "s"} at ${cfg?.month_kpi_pct ?? 90}%+.`
                : "The membership rules can no longer be met this year."}
            </p>
          </Box>
        )}
        {tracking && doc.admin_remark && <Box tone="warn" title="Admin sent this back to HR">{doc.admin_remark}</Box>}

        <Box title="Monthly KPI">
          {(doc.monthly || []).length === 0 && <p style={{ margin: 0, fontSize: 13, color: C.sub }}>No reviewed months yet.</p>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {(doc.monthly || []).map((m) => {
              const ex = exMap[m.period];
              const good = m.score >= (cfg?.month_kpi_pct ?? 90);
              return (
                <div key={m.period} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 10px", fontSize: 12, minWidth: 108, background: ex ? "#f3f4f6" : good ? "#ecfdf5" : "#fff", color: C.text }}>
                  <div style={{ fontWeight: 600, textDecoration: ex ? "line-through" : "none" }}>{m.period}</div>
                  <div style={{ fontWeight: 700, color: ex ? C.sub : good ? C.green : C.amber }}>{m.score}%</div>
                  {ex && <div style={{ color: C.sub }}>Excluded: {ex.reason}</div>}
                  {tracking && (ex
                    ? <button disabled={busy} style={{ ...btn("#fff", C.blue, "none"), padding: 0, fontSize: 12 }} onClick={() => act("exclusions", { period: m.period, remove: true }, "Month included again")}>Include again</button>
                    : <button disabled={busy} style={{ ...btn("#fff", C.sub, "none"), padding: 0, fontSize: 12 }} onClick={() => { setExOpen(m.period); setExReason(""); }}>Exclude</button>)}
                </div>
              );
            })}
          </div>
          {exOpen && (
            <div style={{ marginTop: 12 }}>
              <Label>Why is {exOpen} excluded? (approved leave, protected absence...)</Label>
              <input style={input} value={exReason} onChange={(e) => setExReason(e.target.value)} placeholder="Reason" />
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button disabled={busy} style={btn(C.blue)} onClick={async () => {
                  if (exReason.trim().length < 3) return setNote({ text: "Reason is required", type: "error" });
                  await act("exclusions", { period: exOpen, reason: exReason }, `${exOpen} excluded`);
                  setExOpen(null);
                }}>Exclude this month</button>
                <button style={btn("#fff", C.text, `1px solid ${C.border}`)} onClick={() => setExOpen(null)}>Cancel</button>
              </div>
            </div>
          )}
        </Box>

        <Box title={tracking ? "HR scores and checks" : "HR scores and checks (locked)"}>
          {FIELDS.map(([k, name]) => (
            <div key={k} style={{ marginBottom: 8 }}>
              <Label>{name} ({w[k]}%) · 0 to 100</Label>
              {tracking
                ? <input type="number" min="0" max="100" style={input} value={vals[k]} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} />
                : <div style={{ fontSize: 14 }}>{pct(doc[k])}</div>}
            </div>
          ))}
          {[["quality_ok", "Quality and customer service is satisfactory"], ["policy_ok", "Policy compliance is satisfactory"], ["training_ok", "Mandatory training is complete"]].map(([k, text]) => (
            <label key={k} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, margin: "6px 0", color: C.text }}>
              <input type="checkbox" disabled={!tracking} checked={tracking ? checks[k] : !!doc.checks?.[k]} onChange={(e) => setChecks({ ...checks, [k]: e.target.checked })} /> {text}
            </label>
          ))}
          {tracking && (
            <>
              <Label>Notes (HR only, employee cannot see)</Label>
              <textarea style={{ ...input, minHeight: 50 }} value={hrNotes} onChange={(e) => setHrNotes(e.target.value)} />
              <button disabled={busy} style={{ ...btn(C.blue), marginTop: 10 }} onClick={saveInputs}>Save scores and checks</button>
            </>
          )}
        </Box>

        {tracking && (
          <Box title="Recommend to Admin (MD)">
            <button disabled={busy || !doc.member_eligible} style={{ ...btn(doc.member_eligible ? C.green : "#9ca3af"), cursor: doc.member_eligible ? "pointer" : "not-allowed" }}
              onClick={() => act("recommend", {}, "Sent to Admin for approval")}>Recommend for {doc.level_label || "membership"}</button>
            {!doc.member_eligible && <p style={{ margin: "8px 0 0", fontSize: 12, color: C.sub }}>Available once every rule above is met.</p>}
          </Box>
        )}

        {(doc.status === "pending_admin" || (tracking && isAdmin)) && (
          doc.status === "pending_admin" && !isAdmin ? (
            <Box title="Waiting"><p style={{ margin: 0, fontSize: 13, color: C.sub }}>Only Admin (MD) can approve. Recommended by {doc.recommended_by_name} on {fmt(doc.recommended_at)}.</p></Box>
          ) : (
            <Box title="Admin (MD) decision">
              {doc.status === "pending_admin" && <p style={{ margin: "0 0 6px", fontSize: 12, color: C.sub }}>Recommended by {doc.recommended_by_name} on {fmt(doc.recommended_at)}</p>}
              <Label>Remark / reason (needed for Send back and Decline)</Label>
              <textarea style={{ ...input, minHeight: 50 }} value={adminText} onChange={(e) => setAdminText(e.target.value)} />
              <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                {doc.status === "pending_admin" && <button disabled={busy} style={btn(C.green)} onClick={() => act("approve", { remark: adminText }, "Approved. Membership created.")}>Approve membership</button>}
                {doc.status === "pending_admin" && <button disabled={busy} style={btn("#fff", C.text, `1px solid ${C.border}`)} onClick={() => {
                  if (adminText.trim().length < 3) return setNote({ text: "Write a remark to send it back", type: "error" });
                  act("return", { remark: adminText }, "Sent back to HR");
                }}>Send back to HR</button>}
                <button disabled={busy} style={btn("#fff", C.red, `1px solid ${C.border}`)} onClick={() => {
                  if (adminText.trim().length < 3) return setNote({ text: "Write a reason to decline", type: "error" });
                  act("decline", { reason: adminText }, "Marked as not selected");
                }}>Decline (not selected)</button>
              </div>
            </Box>
          )
        )}

        {doc.status === "approved" && (
          <Box title="Membership">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10, fontSize: 13 }}>
              <div><span style={{ color: C.sub }}>Member ID</span><br /><b style={{ fontSize: 16 }}>{doc.member_id}</b></div>
              <div><span style={{ color: C.sub }}>Level</span><br /><LevelChip k={doc.level_key} label={doc.level_label} /></div>
              <div><span style={{ color: C.sub }}>Repeat achiever</span><br />{doc.streak_title} ({doc.streak_years} year{doc.streak_years === 1 ? "" : "s"})</div>
              <div><span style={{ color: C.sub }}>Valid until</span><br />{fmt(doc.valid_until)}</div>
              <div><span style={{ color: C.sub }}>Approved by</span><br />{doc.approved_by_name} · {fmt(doc.approved_at)}</div>
            </div>
          </Box>
        )}
        {doc.status === "declined" && (
          <Box title="Not selected">
            <p style={{ margin: 0, fontSize: 13 }}>{doc.declined_reason}</p>
            {isAdmin && <button disabled={busy} style={{ ...btn(C.blue), marginTop: 10 }} onClick={() => act("reopen", {}, "Reopened")}>Reopen</button>}
          </Box>
        )}

        <Note msg={note} />

        <Box title="History">
          {(doc.history || []).slice().reverse().map((h, i) => (
            <p key={i} style={{ margin: "0 0 6px", fontSize: 12, color: C.sub }}>
              {fmt(h.at)} · <b style={{ color: C.text }}>{String(h.action).replace(/_/g, " ")}</b> · {h.by}{h.note ? ` · ${h.note}` : ""}
            </p>
          ))}
        </Box>
      </div>
    </Drawer>
  );
}

/* ───────────────────────── rules tab ───────────────────────── */
function RulesTab({ cfg, canEdit, onSaved }) {
  const [f, setF] = useState(() => ({
    weights: { ...cfg.weights }, min_months: cfg.min_months, min_avg_kpi: cfg.min_avg_kpi, month_kpi_pct: cfg.month_kpi_pct, consistent_months_pct: cfg.consistent_months_pct,
    levels: cfg.levels.map((l) => ({ ...l })), streak_titles: cfg.streak_titles.map((s) => ({ ...s })),
  }));
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);
  const total = Object.values(f.weights).reduce((s, x) => s + Number(x || 0), 0);
  const WNAMES = { annual_kpi: "Annual KPI", consistency: "Monthly consistency", quality: "Quality and customer service", compliance: "Process and PMS compliance", skill: "Skill development", team: "Team contribution" };

  const save = async () => {
    if (Math.abs(total - 100) > 0.001) return setNote({ text: `Weights add up to ${total}. They must add up to exactly 100.`, type: "error" });
    try {
      setBusy(true); setNote(null);
      const weights = Object.fromEntries(Object.entries(f.weights).map(([k, v]) => [k, Number(v)]));
      const r = await axios.put(`${API}/config`, {
        weights, min_months: Number(f.min_months), min_avg_kpi: Number(f.min_avg_kpi), month_kpi_pct: Number(f.month_kpi_pct), consistent_months_pct: Number(f.consistent_months_pct),
        levels: f.levels.map((l) => ({ key: l.key, label: l.label, min: Number(l.min) })),
        streak_titles: f.streak_titles.map((s) => ({ years: Number(s.years), label: s.label })),
      });
      onSaved(r.data.data);
      setNote({ text: "Rules saved. Numbers use them from the next refresh.", type: "ok" });
    } catch (e) { setNote({ text: errMsg(e), type: "error" }); } finally { setBusy(false); }
  };
  const num = (label, key) => (
    <div style={{ marginBottom: 10 }}><Label>{label}</Label>
      <input type="number" style={{ ...input, maxWidth: 200 }} disabled={!canEdit} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} /></div>
  );

  return (
    <div style={{ maxWidth: 680 }}>
      {!canEdit && <p style={{ padding: "10px 14px", background: "#fffbeb", color: C.amber, borderRadius: 8, fontSize: 13 }}>Only Admin can change these rules. You can view them.</p>}
      <Box title={`Score weights (total ${total}%)`}>
        {Object.keys(f.weights).map((k) => (
          <div key={k} style={{ marginBottom: 8 }}><Label>{WNAMES[k] || k}</Label>
            <input type="number" style={{ ...input, maxWidth: 200 }} disabled={!canEdit} value={f.weights[k]} onChange={(e) => setF({ ...f, weights: { ...f.weights, [k]: e.target.value } })} /></div>
        ))}
        <p style={{ margin: "6px 0 0", fontSize: 12, color: Math.abs(total - 100) < 0.001 ? C.green : C.red }}>{Math.abs(total - 100) < 0.001 ? "Adds up to 100" : `Adds up to ${total}, must be 100`}</p>
      </Box>
      <Box title="Eligibility rules">
        {num("Minimum eligible months", "min_months")}
        {num("Minimum annual average KPI (%)", "min_avg_kpi")}
        {num("A month counts when KPI is at least (%)", "month_kpi_pct")}
        {num("Share of months that must count (%), rounded up", "consistent_months_pct")}
      </Box>
      <Box title="Levels (membership starts from Platinum)">
        {f.levels.map((l, i) => (
          <div key={l.key} style={{ display: "grid", gridTemplateColumns: "1fr 110px", gap: 8, marginBottom: 8 }}>
            <input style={input} disabled={!canEdit} value={l.label} onChange={(e) => setF({ ...f, levels: f.levels.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
            <input type="number" style={input} disabled={!canEdit} value={l.min} onChange={(e) => setF({ ...f, levels: f.levels.map((x, j) => (j === i ? { ...x, min: e.target.value } : x)) })} />
          </div>
        ))}
        <p style={{ margin: 0, fontSize: 11, color: C.sub }}>Name and minimum weighted score (%). Silver and Gold are recognition only.</p>
      </Box>
      <Box title="Repeat achiever titles">
        {f.streak_titles.map((s, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "90px 1fr", gap: 8, marginBottom: 8 }}>
            <input type="number" style={input} disabled={!canEdit} value={s.years} onChange={(e) => setF({ ...f, streak_titles: f.streak_titles.map((x, j) => (j === i ? { ...x, years: e.target.value } : x)) })} />
            <input style={input} disabled={!canEdit} value={s.label} onChange={(e) => setF({ ...f, streak_titles: f.streak_titles.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
          </div>
        ))}
        <p style={{ margin: 0, fontSize: 11, color: C.sub }}>Years in a row and the title.</p>
      </Box>
      {canEdit && <button disabled={busy} style={btn(C.blue)} onClick={save}>{busy ? "Saving..." : "Save rules"}</button>}
      <Note msg={note} />
      {cfg.updated_by_name && <p style={{ fontSize: 11, color: C.sub, margin: "12px 0 0" }}>Last changed by {cfg.updated_by_name}</p>}
    </div>
  );
}

/* ───────────────────────── leaderboard ───────────────────────── */
function Leaderboard({ list, onOpen }) {
  const rank = (a) => (a.weighted_score !== null && a.weighted_score !== undefined ? a.weighted_score : a.annual_kpi);
  const groups = {};
  list.filter((a) => a.status !== "declined").forEach((a) => { const d = a.department || "No department"; (groups[d] = groups[d] || []).push(a); });
  const depts = Object.keys(groups).sort();
  if (!depts.length) return <p style={{ color: C.sub, fontSize: 14 }}>No entries for this year yet.</p>;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(420px, 1fr))", gap: 16 }}>
      {depts.map((d) => {
        const rows = groups[d].slice().sort((a, b) => rank(b) - rank(a)).slice(0, 5);
        return (
          <div key={d} style={{ border: `1px solid ${C.border}`, borderRadius: 12, background: "#fff", padding: 14 }}>
            <p style={{ margin: "0 0 8px", fontWeight: 700, fontSize: 14, color: C.text }}>{d} <span style={{ color: C.sub, fontWeight: 400, fontSize: 12 }}>· top {rows.length} of {groups[d].length}</span></p>
            {rows.map((a, i) => (
              <div key={a._id} onClick={() => onOpen(a._id)} style={{ display: "grid", gridTemplateColumns: "26px 1fr 64px 64px auto", gap: 8, alignItems: "center", padding: "7px 0", borderTop: `1px solid ${C.border}`, cursor: "pointer", fontSize: 13, color: C.text }}>
                <b>{i + 1}</b><span>{a.employee_name}</span><span>{pct(a.annual_kpi)}</span><span style={{ color: C.sub }}>{a.weighted_score != null ? pct(a.weighted_score) : "pending"}</span>
                <LevelChip k={a.level_key} label={a.level_label} />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

/* ───────────────────────── page ───────────────────────── */
export default function AchieversManagement() {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [list, setList] = useState([]);
  const [cfg, setCfg] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tab, setTab] = useState("tracking");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [l, c] = await Promise.all([axios.get(API, { params: { year } }), axios.get(`${API}/config`)]);
      setList(l.data.data || []); setCfg(c.data.data); setIsAdmin(!!c.data.can_edit);
    } catch (e) { setMsg({ text: errMsg(e), type: "error" }); } finally { setLoading(false); }
  }, [year]);
  useEffect(() => { load(); }, [load]);

  const refresh = async () => {
    try {
      setRefreshing(true); setMsg(null);
      const r = await axios.post(`${API}/refresh`, {}, { params: { year } });
      setMsg({ text: `Numbers refreshed for ${year}: ${r.data.data.updated} employee${r.data.data.updated === 1 ? "" : "s"} updated.`, type: "ok" });
      await load();
    } catch (e) { setMsg({ text: errMsg(e), type: "error" }); } finally { setRefreshing(false); }
  };

  const current = TABS.find((t) => t.key === tab);
  const rows = current?.test ? list.filter(current.test) : [];
  const count = (t) => (t.test ? list.filter(t.test).length : null);
  const years = Array.from(new Set([thisYear - 1, thisYear, thisYear + 1, 2026])).sort();
  const minMonths = cfg?.min_months ?? 9;

  if (loading) return <p style={{ padding: 32, color: C.sub }}>Loading...</p>;

  return (
    <div className="ach-scope" style={{ padding: "28px 32px", maxWidth: 1250, color: C.text }}>
      <style>{ACH_CSS}</style>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, color: C.text }}>Achievers' Club</h1>
          <p style={{ margin: "6px 0 0", color: C.sub, fontSize: 13 }}>The system tracks KPI all year. HR enters the other scores and verifies, Admin (MD) gives the final approval.</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <select aria-label="Year" style={{ ...input, width: "auto" }} value={year} onChange={(e) => { setYear(Number(e.target.value)); setLoading(true); }}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <button disabled={refreshing} style={btn("#fff", C.text, `1px solid ${C.border}`)} onClick={refresh}>{refreshing ? "Refreshing..." : "Refresh numbers"}</button>
        </div>
      </div>
      <Note msg={msg} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, margin: "18px 0" }}>
        {[["tracking", "Tracking"], ["ready", "Ready for review"], ["pending_admin", "Awaiting Admin"], ["members", "Members"], ["declined", "Not selected"]].map(([k, label]) => (
          <div key={k} onClick={() => setTab(k)} style={{ border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 14px", background: "#fff", cursor: "pointer" }}>
            <p style={{ margin: 0, fontSize: 12, color: C.sub }}>{label}</p>
            <p style={{ margin: "4px 0 0", fontSize: 24, fontWeight: 700, color: C.text }}>{count(TABS.find((t) => t.key === k))}</p>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, margin: "0 0 14px", flexWrap: "wrap" }}>
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{ padding: "8px 14px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer",
            border: `1px solid ${tab === t.key ? C.blue : C.border}`, background: tab === t.key ? "#eff6ff" : "#fff", color: tab === t.key ? C.blue : C.text }}>
            {t.label}{count(t) !== null ? ` (${count(t)})` : ""}
          </button>
        ))}
      </div>

      {tab === "rules" && cfg && <RulesTab cfg={cfg} canEdit={isAdmin} onSaved={setCfg} />}
      {tab === "board" && <Leaderboard list={list} onOpen={setOpenId} />}

      {tab !== "rules" && tab !== "board" && (
        <div style={{ border: `1px solid ${C.border}`, borderRadius: 12, background: "#fff", overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
            <thead><tr>
              <th style={th}>Employee</th><th style={th}>Department</th><th style={th}>Annual KPI</th><th style={th}>Consistency</th>
              <th style={th}>Months</th><th style={th}>Weighted score</th><th style={th}>Level</th><th style={th}>Status</th><th style={th}></th>
            </tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td style={{ ...td, color: C.sub }} colSpan={9}>Nothing here.{list.length === 0 ? ` No data for ${year} yet. Press "Refresh numbers".` : ""}</td></tr>}
              {rows.map((a) => (
                <tr key={a._id} style={{ cursor: "pointer" }} onClick={() => setOpenId(a._id)}>
                  <td style={td}><b>{a.employee_name}</b><br /><span style={{ fontSize: 12, color: C.sub }}>{a.employee_code}</span></td>
                  <td style={td}>{a.department || "—"}</td>
                  <td style={td}>{pct(a.annual_kpi)}</td>
                  <td style={td}>{pct(a.consistency)}</td>
                  <td style={td}>{a.eligible_months} / {minMonths}</td>
                  <td style={td}>{a.weighted_score !== null && a.weighted_score !== undefined ? pct(a.weighted_score) : <span style={{ color: C.sub }}>pending</span>}</td>
                  <td style={td}><LevelChip k={a.level_key} label={a.level_label} /></td>
                  <td style={td}><Chip status={a.status} />{a.status === "tracking" && a.auto_eligible && <div style={{ fontSize: 11, color: C.green, marginTop: 4 }}>KPI rules met</div>}</td>
                  <td style={td}><span style={{ color: C.blue, fontWeight: 600, fontSize: 13 }}>Open</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {openId && <AchDetail key={openId} id={openId} cfg={cfg} isAdmin={isAdmin} onClose={() => setOpenId(null)} onChanged={load} />}
    </div>
  );
} 