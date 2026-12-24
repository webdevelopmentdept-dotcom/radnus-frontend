import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import useKpiClassification from "../../hooks/useKpiClassification";

// One screen used by HR (/hr/dashboard/performance/pip) and Admin (/admin/pip).
// HR checks alerts and recommends a PIP. Only Admin can approve / send back / change the rules.
const API = `${import.meta.env.VITE_API_BASE_URL}/api/pip`;
const DAY = 86400000;
// Admin / HR layouts set their own text colours. This keeps every piece of text on this page readable.
const PIP_CSS = ".pip-scope, .pip-scope td, .pip-scope label, .pip-scope li, .pip-scope b, .pip-scope strong, .pip-scope option { color: #111827; }";
const C = { text: "#111827", sub: "#6b7280", border: "#e5e7eb", blue: "#2563eb", green: "#047857", red: "#b91c1c", amber: "#b45309", soft: "#f9fafb" };

const errMsg = (e) => e?.response?.data?.message || e?.message || "Something went wrong";
const fmt = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
const ymd = (d) => { const t = new Date(d); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };

const STATUS = {
  alert: { label: "Alert", color: "#b45309", bg: "#fef3c7" },
  pending_admin: { label: "Waiting for Admin", color: "#1d4ed8", bg: "#dbeafe" },
  active: { label: "Active", color: "#15803d", bg: "#dcfce7" },
  extended: { label: "Extended", color: "#c2410c", bg: "#ffedd5" },
  successful: { label: "Successful", color: "#047857", bg: "#d1fae5" },
  unsuccessful: { label: "Unsuccessful", color: "#b91c1c", bg: "#fee2e2" },
  dismissed: { label: "Dismissed", color: "#6b7280", bg: "#f3f4f6" },
};
const TABS = [
  { key: "alert", label: "Alerts", match: ["alert"] },
  { key: "pending_admin", label: "Awaiting Admin", match: ["pending_admin"] },
  { key: "active", label: "Active PIPs", match: ["active", "extended"] },
  { key: "closed", label: "Closed", match: ["successful", "unsuccessful", "dismissed"] },
  { key: "rules", label: "Rules" },
];

const input = { padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 14, width: "100%", boxSizing: "border-box", fontFamily: "inherit", color: C.text, background: "#fff" };
const btn = (bg, color = "#fff", border = "none") => ({ padding: "9px 16px", background: bg, color, border, borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: "pointer" });
const th = { textAlign: "left", fontSize: 12, color: C.sub, fontWeight: 600, padding: "10px 12px", borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap" };
const td = { padding: "12px", borderBottom: `1px solid ${C.border}`, fontSize: 14, verticalAlign: "top", color: C.text };

const Chip = ({ status }) => {
  const s = STATUS[status] || STATUS.dismissed;
  return <span style={{ background: s.bg, color: s.color, padding: "3px 10px", borderRadius: 999, fontWeight: 600, fontSize: 12, whiteSpace: "nowrap" }}>{s.label}</span>;
};
const Box = ({ title, children, tone }) => (
  <div style={{ border: `1px solid ${tone === "warn" ? "#fcd34d" : C.border}`, background: tone === "warn" ? "#fffbeb" : "#fff", borderRadius: 10, padding: 14, marginBottom: 14 }}>
    {title && <p style={{ margin: "0 0 10px", fontWeight: 700, fontSize: 13, color: C.text }}>{title}</p>}
    {children}
  </div>
);
const Label = ({ children }) => <label style={{ display: "block", fontSize: 12, color: C.sub, fontWeight: 600, margin: "10px 0 4px" }}>{children}</label>;
const Note = ({ msg }) => (msg ? <p style={{ margin: "10px 0 0", fontSize: 13, color: msg.type === "error" ? C.red : C.green }}>{msg.text}</p> : null);

/* ───────────────────────── detail drawer ───────────────────────── */
function PipDetail({ id, cfg, isAdmin, onClose, onChanged }) {
  const { classify } = useKpiClassification();
  const [pip, setPip] = useState(null);
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);
  const [checks, setChecks] = useState({ target_fair: false, leave_checked: false, system_issue_checked: false });
  const [hrNotes, setHrNotes] = useState("");
  const [root, setRoot] = useState("");
  const [training, setTraining] = useState("");
  const [dismissReason, setDismissReason] = useState("");
  const [adminRemark, setAdminRemark] = useState("");
  const [rev, setRev] = useState({ score: "", day: "", date: "", manager_feedback: "", hr_comment: "" });
  const [close, setClose] = useState({ result: "successful", extend_days: "", remark: "", final_score: "" });

  const load = useCallback(async () => {
    try {
      const r = await axios.get(`${API}/${id}`);
      const p = r.data.data;
      setPip(p);
      setRoot(p.root_cause || "");
      setTraining((p.training || []).map((t) => t.title).join("\n"));
      setHrNotes(p.hr_checks?.notes || "");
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
    } catch (e) { setNote({ text: errMsg(e), type: "error" }); }
    finally { setBusy(false); }
  };

  if (!pip) {
    return (
      <Drawer onClose={onClose}>
        <p style={{ color: note ? C.red : C.sub }}>{note ? note.text : "Loading..."}</p>
      </Drawer>
    );
  }

  const day = pip.start_date ? Math.max(1, Math.floor((Date.now() - new Date(pip.start_date)) / DAY) + 1) : null;
  const total = pip.start_date && pip.end_date ? Math.round((new Date(pip.end_date) - new Date(pip.start_date)) / DAY) : null;
  const running = pip.status === "active" || pip.status === "extended";

  return (
    <Drawer onClose={onClose}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div>
          <p style={{ margin: 0, fontSize: 12, color: C.sub }}>{pip.pip_ref}</p>
          <h2 style={{ margin: "2px 0 4px", fontSize: 20, color: C.text }}>{pip.employee_name}</h2>
          <p style={{ margin: 0, fontSize: 13, color: C.sub }}>{[pip.employee_code, pip.designation, pip.department].filter(Boolean).join(" · ")}</p>
        </div>
        <Chip status={pip.status} />
      </div>

      <div style={{ marginTop: 16 }}>
        <Box title="Why this alert">
          <p style={{ margin: 0, fontSize: 13, color: C.text }}>{pip.trigger_reason}</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            {(pip.monthly_scores || []).map((m) => {
              const l = classify(m.score);
              return (
                <div key={m.period} style={{ background: l.bg, color: l.color, borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 600 }}>
                  {m.period}<br />{m.score}% · {l.label}
                </div>
              );
            })}
          </div>
        </Box>

        {pip.start_date && (
          <Box title="Plan">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, fontSize: 13 }}>
              <div><span style={{ color: C.sub }}>Start</span><br />{fmt(pip.start_date)}</div>
              <div><span style={{ color: C.sub }}>End</span><br />{fmt(pip.end_date)}</div>
              <div><span style={{ color: C.sub }}>Progress</span><br />{running ? `Day ${day} of ${total}` : "Closed"}</div>
              <div><span style={{ color: C.sub }}>Starting KPI</span><br />{pip.initial_score ?? "—"}%</div>
              <div><span style={{ color: C.sub }}>Target</span><br />{pip.target_pct}%</div>
              <div><span style={{ color: C.sub }}>Extensions</span><br />{pip.extension_count}</div>
            </div>
          </Box>
        )}

        {pip.admin_remark && pip.status === "alert" && <Box tone="warn" title="Admin sent this back to HR">{pip.admin_remark}</Box>}

        {/* ── HR verifies an alert ── */}
        {pip.status === "alert" && (
          <Box title={isAdmin ? "Verify and approve (all 3 checks are required)" : "HR verification (all 3 are required)"}>
            {[["target_fair", "Target was fair for this employee"], ["leave_checked", "Leave / absence in these months checked"], ["system_issue_checked", "No system or data problem"]].map(([k, text]) => (
              <label key={k} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, margin: "6px 0" }}>
                <input type="checkbox" checked={checks[k]} onChange={(e) => setChecks({ ...checks, [k]: e.target.checked })} /> {text}
              </label>
            ))}
            <Label>Checks notes (optional)</Label>
            <textarea style={{ ...input, minHeight: 50 }} value={hrNotes} onChange={(e) => setHrNotes(e.target.value)} />
            <Label>Root cause *</Label>
            <textarea style={{ ...input, minHeight: 60 }} value={root} onChange={(e) => setRoot(e.target.value)} placeholder="Why is performance low?" />
            <Label>Training / support plan (one per line)</Label>
            <textarea style={{ ...input, minHeight: 60 }} value={training} onChange={(e) => setTraining(e.target.value)} />
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button disabled={busy} style={btn(C.blue)} onClick={() => {
                if (!checks.target_fair || !checks.leave_checked || !checks.system_issue_checked) return setNote({ text: "Please tick all 3 checks", type: "error" });
                if (root.trim().length < 3) return setNote({ text: "Root cause is required", type: "error" });
                act(isAdmin ? "approve-direct" : "recommend", { hr_checks: { ...checks, notes: hrNotes }, root_cause: root, training: training.split("\n").map((s) => s.trim()).filter(Boolean) }, isAdmin ? "Approved. The PIP has started." : "Sent to Admin for approval");
              }}>{isAdmin ? "Approve and start PIP" : "Recommend to Admin"}</button>
            </div>
          </Box>
        )}

        {/* ── waiting for Admin ── */}
        {pip.status === "pending_admin" && (
          <>
            <Box title="HR recommendation">
              <p style={{ margin: "0 0 6px", fontSize: 13 }}><b>Root cause:</b> {pip.root_cause}</p>
              {pip.training?.length > 0 && <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: 13 }}>{pip.training.map((t) => <li key={t._id}>{t.title}</li>)}</ul>}
              <p style={{ margin: 0, fontSize: 12, color: C.sub }}>Verified by {pip.recommended_by_name} on {fmt(pip.recommended_at)}</p>
              {pip.hr_checks?.notes && <p style={{ margin: "6px 0 0", fontSize: 12, color: C.sub }}>Notes: {pip.hr_checks.notes}</p>}
            </Box>
            {isAdmin ? (
              <Box title="Admin decision">
                <Label>Remark (needed to send back, optional to approve)</Label>
                <textarea style={{ ...input, minHeight: 50 }} value={adminRemark} onChange={(e) => setAdminRemark(e.target.value)} />
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <button disabled={busy} style={btn(C.green)} onClick={() => act("approve", { remark: adminRemark }, "Approved. The PIP has started.")}>Approve and start PIP</button>
                  <button disabled={busy} style={btn("#fff", C.text, `1px solid ${C.border}`)} onClick={() => {
                    if (adminRemark.trim().length < 3) return setNote({ text: "Write a remark to send it back", type: "error" });
                    act("return", { remark: adminRemark }, "Sent back to HR");
                  }}>Send back to HR</button>
                </div>
              </Box>
            ) : (
              <Box title="Waiting"><p style={{ margin: 0, fontSize: 13, color: C.sub }}>Only Admin can approve. You will see it under Active PIPs once approved.</p></Box>
            )}
          </>
        )}

        {/* ── dismiss (alert / waiting) ── */}
        {(pip.status === "alert" || pip.status === "pending_admin") && (
          <Box title="Not needed? Dismiss this alert">
            <input style={input} placeholder="Reason (e.g. long medical leave in these months)" value={dismissReason} onChange={(e) => setDismissReason(e.target.value)} />
            <button disabled={busy} style={{ ...btn("#fff", C.red, `1px solid ${C.border}`), marginTop: 10 }} onClick={() => {
              if (dismissReason.trim().length < 3) return setNote({ text: "Reason is required", type: "error" });
              act("dismiss", { reason: dismissReason }, "Alert dismissed");
            }}>Dismiss</button>
          </Box>
        )}

        {/* ── running PIP ── */}
        {(running || pip.reviews?.length > 0) && (
          <Box title={`Reviews (suggested days: ${(cfg?.review_days || []).join(", ")})`}>
            {pip.reviews?.length === 0 && <p style={{ margin: 0, fontSize: 13, color: C.sub }}>No reviews yet.</p>}
            {pip.reviews?.map((r) => {
              const l = classify(r.score);
              return (
                <div key={r._id} style={{ borderBottom: `1px solid ${C.border}`, padding: "8px 0", fontSize: 13 }}>
                  <b>Day {r.day}</b> · {fmt(r.date)} · <span style={{ color: l.color, fontWeight: 700 }}>{r.score}% ({l.label})</span>
                  {r.manager_feedback && <div style={{ color: C.sub }}>Manager: {r.manager_feedback}</div>}
                  {r.hr_comment && <div style={{ color: C.sub }}>HR: {r.hr_comment}</div>}
                  <div style={{ fontSize: 12, marginTop: 2, color: r.employee_confirmed_at ? C.green : C.amber }}>{r.employee_confirmed_at ? `✔ Employee confirmed on ${fmt(r.employee_confirmed_at)}` : "Waiting for employee to confirm"}</div>
                </div>
              );
            })}
            {running && (
              <div style={{ marginTop: 12 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.4fr", gap: 8 }}>
                  <div><Label>Score % *</Label><input type="number" min="0" max="100" style={input} value={rev.score} onChange={(e) => setRev({ ...rev, score: e.target.value })} /></div>
                  <div><Label>Day (optional)</Label><input type="number" min="1" style={input} value={rev.day} onChange={(e) => setRev({ ...rev, day: e.target.value })} /></div>
                  <div><Label>Review date (blank = today)</Label><input type="date" style={input} min={pip.start_date ? ymd(pip.start_date) : undefined} max={pip.end_date ? ymd(new Date(pip.end_date).getTime() - DAY) : undefined} value={rev.date} onChange={(e) => setRev({ ...rev, date: e.target.value })} /></div>
                </div>
                <Label>Manager feedback</Label>
                <textarea style={{ ...input, minHeight: 50 }} value={rev.manager_feedback} onChange={(e) => setRev({ ...rev, manager_feedback: e.target.value })} />
                <Label>HR comment</Label>
                <textarea style={{ ...input, minHeight: 50 }} value={rev.hr_comment} onChange={(e) => setRev({ ...rev, hr_comment: e.target.value })} />
                <button disabled={busy} style={{ ...btn(C.blue), marginTop: 10 }} onClick={async () => {
                  const s = Number(rev.score);
                  if (rev.score === "" || !Number.isFinite(s) || s < 0 || s > 100) return setNote({ text: "Score must be between 0 and 100", type: "error" });
                  await act("review", { score: s, day: rev.day === "" ? undefined : Number(rev.day), date: rev.date || undefined, manager_feedback: rev.manager_feedback, hr_comment: rev.hr_comment }, "Review added");
                  setRev({ score: "", day: "", date: "", manager_feedback: "", hr_comment: "" });
                }}>Add review</button>
              </div>
            )}
          </Box>
        )}

        {running && (
          <Box title="Close this PIP">
            <Label>Result</Label>
            <select style={input} value={close.result} onChange={(e) => setClose({ ...close, result: e.target.value })}>
              <option value="successful">Successful, target reached</option>
              <option value="extend">Extend, needs more time</option>
              <option value="unsuccessful">Unsuccessful, target not reached</option>
            </select>
            {close.result === "extend" && (
              <>
                <Label>Extend by</Label>
                <select style={input} value={close.extend_days} onChange={(e) => setClose({ ...close, extend_days: e.target.value })}>
                  <option value="">Select days</option>
                  {(cfg?.extension_days || []).map((d) => <option key={d} value={d}>{d} days</option>)}
                </select>
              </>
            )}
            <Label>Final remark *</Label>
            <textarea style={{ ...input, minHeight: 60 }} value={close.remark} onChange={(e) => setClose({ ...close, remark: e.target.value })} />
            {close.result === "unsuccessful" && <p style={{ margin: "8px 0 0", fontSize: 12, color: C.amber }}>This only records the result. Next steps are decided by HR and management; the system takes no action on the employee.</p>}
            <button disabled={busy} style={{ ...btn(C.text), marginTop: 12 }} onClick={() => {
              if (close.remark.trim().length < 3) return setNote({ text: "Final remark is required", type: "error" });
              if (close.result === "extend" && !close.extend_days) return setNote({ text: "Choose the extension days", type: "error" });
              act("close", { result: close.result, remark: close.remark, extend_days: close.extend_days ? Number(close.extend_days) : undefined }, close.result === "extend" ? "PIP extended" : "PIP closed");
            }}>Save result</button>
          </Box>
        )}

        {/* ── result ── */}
        {pip.outcome?.result && (
          <Box title="Final result">
            <p style={{ margin: 0, fontSize: 13 }}><b>{STATUS[pip.status]?.label}</b>{pip.outcome.final_score != null ? ` · last score ${pip.outcome.final_score}%` : ""}</p>
            <p style={{ margin: "6px 0 0", fontSize: 13 }}>{pip.outcome.remark}</p>
            <p style={{ margin: "6px 0 0", fontSize: 12, color: C.sub }}>{pip.outcome.decided_by_name} · {fmt(pip.outcome.decided_at)}</p>
          </Box>
        )}
        {pip.status === "dismissed" && (
          <Box title="Dismissed"><p style={{ margin: 0, fontSize: 13 }}>{pip.dismissed_reason}</p><p style={{ margin: "6px 0 0", fontSize: 12, color: C.sub }}>{pip.dismissed_by_name} · {fmt(pip.dismissed_at)}</p></Box>
        )}

        {(pip.employee_acknowledged_at || pip.employee_explanation) && (
          <Box title="Employee response">
            {pip.employee_acknowledged_at && <p style={{ margin: 0, fontSize: 13 }}>Acknowledged on {fmt(pip.employee_acknowledged_at)}</p>}
            {pip.employee_explanation && <p style={{ margin: "6px 0 0", fontSize: 13 }}>"{pip.employee_explanation}"</p>}
          </Box>
        )}

        <Note msg={note} />

        <Box title="History">
          {(pip.history || []).slice().reverse().map((h, i) => (
            <p key={i} style={{ margin: "0 0 6px", fontSize: 12, color: C.sub }}>
              {fmt(h.at)} · <b style={{ color: C.text }}>{h.action.replace(/_/g, " ")}</b> · {h.by}{h.note ? ` · ${h.note}` : ""}
            </p>
          ))}
        </Box>
      </div>
    </Drawer>
  );
}

function Drawer({ children, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,.35)", zIndex: 1000, display: "flex", justifyContent: "flex-end" }} onClick={onClose}>
      <div style={{ width: "min(580px, 100%)", background: "#fff", color: C.text, height: "100%", overflowY: "auto", padding: 22, boxSizing: "border-box" }} onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} style={{ float: "right", background: "none", border: "none", fontSize: 24, cursor: "pointer", color: C.sub, lineHeight: 1 }} aria-label="Close">×</button>
        {children}
      </div>
    </div>
  );
}

/* ───────────────────────── rules tab ───────────────────────── */
function RulesTab({ cfg, canEdit, onSaved }) {
  const [f, setF] = useState(() => ({
    enabled: cfg.enabled, trigger_below_pct: cfg.trigger_below_pct, trigger_consecutive_months: cfg.trigger_consecutive_months,
    critical_below_pct: cfg.critical_below_pct, lookback_months: cfg.lookback_months, duration_days: cfg.duration_days,
    target_pct: cfg.target_pct, review_days: (cfg.review_days || []).join(", "), extension_days: (cfg.extension_days || []).join(", "),
  }));
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const nums = (s) => String(s).split(",").map((x) => Number(x.trim())).filter((n) => Number.isFinite(n) && n > 0);

  const save = async () => {
    try {
      setBusy(true); setNote(null);
      const r = await axios.put(`${API}/config`, {
        enabled: f.enabled, trigger_below_pct: Number(f.trigger_below_pct), trigger_consecutive_months: Number(f.trigger_consecutive_months),
        critical_below_pct: Number(f.critical_below_pct), lookback_months: Number(f.lookback_months), duration_days: Number(f.duration_days),
        target_pct: Number(f.target_pct), review_days: nums(f.review_days), extension_days: nums(f.extension_days),
      });
      onSaved(r.data.data);
      setNote({ text: "Rules saved. They apply to the next check and to new PIPs.", type: "ok" });
    } catch (e) { setNote({ text: errMsg(e), type: "error" }); }
    finally { setBusy(false); }
  };

  const row = (label, key, hint, type = "number") => (
    <div style={{ marginBottom: 12 }}>
      <Label>{label}</Label>
      <input type={type} style={{ ...input, maxWidth: 260 }} disabled={!canEdit} value={f[key]} onChange={(e) => set(key, e.target.value)} />
      {hint && <p style={{ margin: "4px 0 0", fontSize: 11, color: C.sub }}>{hint}</p>}
    </div>
  );

  return (
    <div style={{ maxWidth: 640 }}>
      {!canEdit && <p style={{ padding: "10px 14px", background: "#fffbeb", color: C.amber, borderRadius: 8, fontSize: 13 }}>Only Admin can change these rules. You can view them.</p>}
      <Box>
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, fontWeight: 600 }}>
          <input type="checkbox" disabled={!canEdit} checked={!!f.enabled} onChange={(e) => set("enabled", e.target.checked)} /> Automatic PIP alerts are ON
        </label>
        {row("A month counts as low when KPI is below (%)", "trigger_below_pct")}
        {row("Alert after this many low months in a row", "trigger_consecutive_months")}
        {row("Alert at once when one month is below (%)", "critical_below_pct", "Must be lower than the low-month %")}
        {row("Only look at months from the last (months)", "lookback_months", "Stops very old scores from creating alerts")}
        {row("PIP length (days)", "duration_days")}
        {row("Target KPI to reach (%)", "target_pct")}
        {row("Suggested review days", "review_days", "Comma separated, e.g. 7, 14, 21, 30", "text")}
        {row("Extension options (days)", "extension_days", "Comma separated, e.g. 15, 30", "text")}
        {canEdit && <button disabled={busy} style={btn(C.blue)} onClick={save}>{busy ? "Saving..." : "Save rules"}</button>}
        <Note msg={note} />
        {cfg.updated_by_name && <p style={{ fontSize: 11, color: C.sub, margin: "12px 0 0" }}>Last changed by {cfg.updated_by_name}</p>}
      </Box>
    </div>
  );
}

/* ───────────────────────── page ───────────────────────── */
export default function PipManagement() {
  const [list, setList] = useState([]);
  const [cfg, setCfg] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tab, setTab] = useState("alert");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [checking, setChecking] = useState(false);

  const load = useCallback(async () => {
    try {
      const [l, c] = await Promise.all([axios.get(API), axios.get(`${API}/config`)]);
      setList(l.data.data || []);
      setCfg(c.data.data);
      setIsAdmin(!!c.data.can_edit);
    } catch (e) { setMsg({ text: errMsg(e), type: "error" }); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const runCheck = async () => {
    try {
      setChecking(true); setMsg(null);
      const r = await axios.post(`${API}/evaluate`);
      const d = r.data.data || {};
      setMsg({ text: d.skipped ? "Automatic alerts are switched off in Rules." : `Checked ${d.checked} employees. ${d.created} new alert${d.created === 1 ? "" : "s"}.`, type: "ok" });
      await load();
    } catch (e) { setMsg({ text: errMsg(e), type: "error" }); }
    finally { setChecking(false); }
  };

  const current = TABS.find((t) => t.key === tab);
  const rows = current?.match ? list.filter((p) => current.match.includes(p.status)) : [];
  const count = (t) => (t.match ? list.filter((p) => t.match.includes(p.status)).length : null);

  if (loading) return <p style={{ padding: 32, color: C.sub }}>Loading...</p>;

  return (
    <div style={{ padding: "28px 32px", maxWidth: 1200 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, color: C.text }}>Performance Improvement Plans</h1>
          <p style={{ margin: "6px 0 0", color: C.sub, fontSize: 13 }}>A PIP is a 30-day support plan, not a punishment. HR verifies each alert, Admin approves, HR tracks the reviews.</p>
        </div>
        <button disabled={checking} style={btn("#fff", C.text, `1px solid ${C.border}`)} onClick={runCheck}>{checking ? "Checking..." : "Check for new alerts now"}</button>
      </div>
      <Note msg={msg} />

      <div style={{ display: "flex", gap: 6, margin: "20px 0 14px", flexWrap: "wrap" }}>
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            padding: "8px 14px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer",
            border: `1px solid ${tab === t.key ? C.blue : C.border}`, background: tab === t.key ? "#eff6ff" : "#fff", color: tab === t.key ? C.blue : C.text,
          }}>
            {t.label}{count(t) !== null ? ` (${count(t)})` : ""}
          </button>
        ))}
      </div>

      {tab === "rules" && cfg && <RulesTab cfg={cfg} canEdit={isAdmin} onSaved={setCfg} />}

      {tab !== "rules" && (
        <div style={{ border: `1px solid ${C.border}`, borderRadius: 12, background: "#fff", overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 820 }}>
            <thead>
              <tr>
                <th style={th}>Employee</th><th style={th}>Department</th><th style={th}>Reason</th><th style={th}>KPI</th><th style={th}>Status</th><th style={th}>Dates</th><th style={th}></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td style={{ ...td, color: C.sub }} colSpan={7}>Nothing here.</td></tr>}
              {rows.map((p) => (
                <tr key={p._id} style={{ cursor: "pointer" }} onClick={() => setOpenId(p._id)}>
                  <td style={td}><b>{p.employee_name}</b><br /><span style={{ fontSize: 12, color: C.sub }}>{p.pip_ref} · {p.employee_code}</span></td>
                  <td style={td}>{p.department || "—"}</td>
                  <td style={{ ...td, maxWidth: 280, fontSize: 13, color: C.sub }}>{p.trigger_reason}</td>
                  <td style={td}>{p.initial_score != null ? `${p.initial_score}%` : "—"}</td>
                  <td style={td}><Chip status={p.status} /></td>
                  <td style={{ ...td, fontSize: 13, whiteSpace: "nowrap" }}>{p.start_date ? `${fmt(p.start_date)} to ${fmt(p.end_date)}` : `Raised ${fmt(p.createdAt)}`}</td>
                  <td style={td}><span style={{ color: C.blue, fontWeight: 600, fontSize: 13 }}>Open</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {openId && <PipDetail key={openId} id={openId} cfg={cfg} isAdmin={isAdmin} onClose={() => setOpenId(null)} onChanged={load} />}
    </div>
  );
}