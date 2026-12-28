import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import EmployeeLayout from "./EmployeeLayout";
import useKpiClassification from "../../hooks/useKpiClassification";

// Employee view of their own Performance Improvement Plan:
// read it, follow the review journey (Day 7 -> 14 -> 21 -> 30), confirm each review, write own comments.
const API = `${import.meta.env.VITE_API_BASE_URL}/api/pip`;
const DAY = 86400000;
const C = { text: "#111827", sub: "#6b7280", border: "#e5e7eb", blue: "#2563eb", green: "#047857", red: "#b91c1c", amber: "#b45309" };

const errMsg = (e) => e?.response?.data?.message || e?.message || "Something went wrong";
const fmt = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");

const STATUS = {
  active:       { label: "In progress",  color: "#15803d", bg: "#dcfce7" },
  extended:     { label: "Extended",     color: "#c2410c", bg: "#ffedd5" },
  successful:   { label: "Completed",    color: "#047857", bg: "#d1fae5" },
  unsuccessful: { label: "Ended",        color: "#6b7280", bg: "#f3f4f6" },
};

const card = { background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, padding: 18, marginBottom: 16, color: C.text };
const h3 = { margin: "0 0 12px", fontSize: 15, color: C.text };
const btn = (bg, color = "#fff", border = "none") => ({ padding: "10px 18px", background: bg, color, border, borderRadius: 8, fontWeight: 600, fontSize: 14, cursor: "pointer" });

const Stat = ({ label, value, color }) => (
  <div style={{ flex: "1 1 140px", background: "#f9fafb", borderRadius: 10, padding: "12px 14px" }}>
    <p style={{ margin: 0, fontSize: 12, color: C.sub }}>{label}</p>
    <p style={{ margin: "4px 0 0", fontSize: 22, fontWeight: 700, color: color || C.text }}>{value}</p>
  </div>
);

// ───────── review journey: Day 7 -> Day 14 -> Day 21 -> Day 30 ─────────
const STEP_LOOK = {
  done:     { bg: "#d1fae5", border: "#6ee7b7", color: "#047857", label: "Completed" },
  confirm:  { bg: "#fef3c7", border: "#fcd34d", color: "#b45309", label: "Please confirm" },
  due:      { bg: "#dbeafe", border: "#93c5fd", color: "#1d4ed8", label: "Review due" },
  upcoming: { bg: "#f3f4f6", border: "#e5e7eb", color: "#6b7280", label: "Upcoming" },
  none:     { bg: "#f3f4f6", border: "#e5e7eb", color: "#6b7280", label: "No review" },
};

function buildSteps(pip, running) {
  const days = [...(pip.review_days?.length ? pip.review_days : [7, 14, 21, 30])].sort((a, b) => a - b);
  const reviews = pip.reviews || [];
  const start = new Date(pip.start_date).getTime();
  const todayStart = new Date().setHours(0, 0, 0, 0);

  const make = (day, review) => {
    const due = new Date(start + (day - 1) * DAY);
    let state;
    if (review) state = review.employee_confirmed_at ? "done" : "confirm";
    else if (!running) state = "none";
    else state = new Date(due).setHours(0, 0, 0, 0) <= todayStart ? "due" : "upcoming";
    return { key: `d${day}`, day, due, review, state };
  };

  const steps = days.map((d, i) => {
    const from = i === 0 ? 0 : days[i - 1];
    const inWindow = reviews.filter((r) => r.day > from && r.day <= d);
    return make(d, inWindow[inWindow.length - 1]);
  });
  // reviews added after the last planned checkpoint (for example in an extension) get their own step
  reviews.filter((r) => r.day > days[days.length - 1]).forEach((r) => steps.push(make(r.day, r)));
  return steps;
}

function Journey({ pip, classify, running, hint }) {
  const steps = buildSteps(pip, running);
  return (
    <div style={card}>
      <h3 style={h3}>Your review journey</h3>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "stretch", gap: 6 }}>
        {steps.map((s, i) => {
          const look = STEP_LOOK[s.state];
          return (
            <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ minWidth: 118, background: look.bg, border: `1px solid ${look.border}`, borderRadius: 10, padding: "10px 12px", color: look.color }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Day {s.day} {s.state === "done" ? "✔" : ""}</div>
                <div style={{ fontSize: 12, marginTop: 2 }}>{s.review ? `${s.review.score}% · ${classify(s.review.score).label}` : fmt(s.due)}</div>
                <div style={{ fontSize: 12, fontWeight: 600, marginTop: 4 }}>{look.label}</div>
              </div>
              {i < steps.length - 1 && <span aria-hidden="true" style={{ fontSize: 20, color: C.sub }}>→</span>}
            </div>
          );
        })}
      </div>
      {hint && <p style={{ margin: "12px 0 0", fontSize: 12, color: C.sub }}>After each review, please read it below and press <b>I have read this review</b>. HR can then see that you have seen it.</p>}
    </div>
  );
}

function ReviewRow({ r, classify, onConfirm, busyId }) {
  const l = classify(r.score);
  return (
    <div style={{ borderTop: `1px solid ${C.border}`, padding: "12px 0", fontSize: 14, color: C.text }}>
      <b>Day {r.day}</b> · {fmt(r.date)} · <span style={{ color: l.color, fontWeight: 700 }}>{r.score}% ({l.label})</span>
      {r.manager_feedback && <p style={{ margin: "4px 0 0", color: C.sub }}>Manager: {r.manager_feedback}</p>}
      {r.hr_comment && <p style={{ margin: "4px 0 0", color: C.sub }}>HR: {r.hr_comment}</p>}
      <div style={{ marginTop: 8 }}>
        {r.employee_confirmed_at ? (
          <span style={{ fontSize: 13, color: C.green, fontWeight: 600 }}>✔ You confirmed this review on {fmt(r.employee_confirmed_at)}</span>
        ) : (
          <button disabled={busyId === r._id} style={{ ...btn(C.blue), padding: "8px 14px", fontSize: 13 }} onClick={() => onConfirm(r._id)}>I have read this review</button>
        )}
      </div>
    </div>
  );
}

function OlderPlan({ pip, classify, onChanged }) {
  const [open, setOpen] = useState(false);
  const st = STATUS[pip.status] || STATUS.unsuccessful;
  return (
    <div style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ fontSize: 14 }}>
          <b>{pip.pip_ref}</b> · {fmt(pip.start_date)} to {fmt(pip.end_date)} · <span style={{ color: st.color, fontWeight: 600 }}>{st.label}</span>
          {pip.outcome?.remark && <p style={{ margin: "6px 0 0", fontSize: 13, color: C.sub }}>{pip.outcome.remark}</p>}
        </div>
        <button onClick={() => setOpen(!open)} style={{ ...btn("#fff", C.blue, `1px solid ${C.border}`), padding: "8px 14px", fontSize: 13 }}>{open ? "Hide details" : "View details"}</button>
      </div>
      {open && <div style={{ marginTop: 16 }}><PlanCard pip={pip} classify={classify} onChanged={onChanged} defaultOpen /></div>}
    </div>
  );
}

function PlanCard({ pip, classify, onChanged, defaultOpen }) {
  const running = pip.status === "active" || pip.status === "extended";
  const reviews = pip.reviews || [];
  const waiting = reviews.filter((r) => !r.employee_confirmed_at).length;
  // A running plan always shows everything. A closed plan shows a short summary; details open on request
  // (or straight away if some review still waits for the employee's confirmation).
  const [open, setOpen] = useState(running || waiting > 0 || !!defaultOpen);
  const [text, setText] = useState(pip.employee_explanation || "");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [note, setNote] = useState(null);

  const total = pip.start_date && pip.end_date ? Math.max(1, Math.round((new Date(pip.end_date) - new Date(pip.start_date)) / DAY)) : 30;
  const day = pip.start_date ? Math.min(total, Math.max(1, Math.floor((Date.now() - new Date(pip.start_date)) / DAY) + 1)) : 1;
  const daysLeft = pip.end_date ? Math.max(0, Math.ceil((new Date(pip.end_date) - Date.now()) / DAY)) : 0;
  const pct = running ? Math.round((day / total) * 100) : 100;
  const last = reviews.length ? reviews[reviews.length - 1].score : null;
  const status = STATUS[pip.status] || STATUS.unsuccessful;

  const post = async (path, body, okText) => {
    try {
      setBusy(true); setNote(null);
      await axios.post(`${API}/my/${pip._id}/${path}`, body);
      await onChanged();
      setNote({ text: okText, type: "ok" });
    } catch (e) { setNote({ text: errMsg(e), type: "error" }); }
    finally { setBusy(false); }
  };

  const confirmReview = async (reviewId) => {
    try {
      setBusyId(reviewId); setNote(null);
      await axios.post(`${API}/my/${pip._id}/reviews/${reviewId}/confirm`, {});
      await onChanged();
      setNote({ text: "Thank you. HR can see that you read this review.", type: "ok" });
    } catch (e) { setNote({ text: errMsg(e), type: "error" }); }
    finally { setBusyId(null); }
  };

  const resultCard = pip.outcome?.result ? (
    <div style={card}>
      <h3 style={h3}>Result</h3>
      <p style={{ margin: 0, fontSize: 14 }}><b>{status.label}</b>{pip.outcome.final_score != null ? ` · last score ${pip.outcome.final_score}%` : ""}</p>
      <p style={{ margin: "8px 0 0", fontSize: 14, color: C.sub }}>{pip.outcome.remark}</p>
    </div>
  ) : null;

  return (
    <div>
      <div style={{ ...card, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <p style={{ margin: 0, fontSize: 12, color: C.sub }}>{pip.pip_ref}</p>
          <p style={{ margin: "2px 0 0", fontSize: 14, color: C.text }}>{fmt(pip.start_date)} to {fmt(pip.end_date)}</p>
        </div>
        <span style={{ background: status.bg, color: status.color, padding: "4px 12px", borderRadius: 999, fontWeight: 600, fontSize: 12 }}>{status.label}</span>
      </div>

      {waiting > 0 && (
        <div style={{ ...card, background: "#fffbeb", border: "1px solid #fcd34d", color: C.amber, fontSize: 14, fontWeight: 600 }}>
          You have {waiting} review{waiting === 1 ? "" : "s"} waiting for your confirmation. Please read {waiting === 1 ? "it" : "them"} below.
        </div>
      )}

      {!running && resultCard}

      {running && (
        <div style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 8 }}>
            <b>Day {day} of {total}</b><span style={{ color: C.sub }}>{daysLeft} day{daysLeft === 1 ? "" : "s"} left</span>
          </div>
          <div style={{ height: 10, background: "#e5e7eb", borderRadius: 999, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: C.blue }} />
          </div>
        </div>
      )}

      <div style={{ ...card, display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Stat label="Your KPI when the plan began" value={pip.initial_score != null ? `${pip.initial_score}%` : "—"} />
        <Stat label="Latest review" value={last != null ? `${last}%` : "No review yet"} color={last != null ? classify(last).color : C.sub} />
        <Stat label="Target to reach" value={`${pip.target_pct}%`} color={C.green} />
      </div>

      <Journey pip={pip} classify={classify} running={running} hint={running || waiting > 0} />

      {!running && (
        <button onClick={() => setOpen(!open)} style={{ ...btn("#fff", C.blue, `1px solid ${C.border}`), width: "100%", marginBottom: 16 }}>
          {open ? "Hide full details ▴" : "Show full details ▾"}
        </button>
      )}

      {open && (<>

      <div style={card}>
        <h3 style={h3}>Why this plan</h3>
        <p style={{ margin: 0, fontSize: 14, color: C.text }}>{pip.trigger_reason}</p>
        {pip.root_cause && <p style={{ margin: "8px 0 0", fontSize: 14, color: C.sub }}>Discussed reason: {pip.root_cause}</p>}
      </div>

      {pip.training?.length > 0 && (
        <div style={card}>
          <h3 style={h3}>Support and training planned for you</h3>
          <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14, color: C.text, lineHeight: 1.7 }}>
            {pip.training.map((t) => <li key={t._id}>{t.title}</li>)}
          </ul>
        </div>
      )}

      <div style={card}>
        <h3 style={h3}>Your reviews</h3>
        {reviews.length === 0 && <p style={{ margin: 0, fontSize: 14, color: C.sub }}>Your first review will appear here.</p>}
        {reviews.map((r) => <ReviewRow key={r._id} r={r} classify={classify} onConfirm={confirmReview} busyId={busyId} />)}
      </div>

      {running && (
        <div style={card}>
          <h3 style={h3}>Your response</h3>
          {pip.employee_acknowledged_at ? (
            <p style={{ margin: "0 0 12px", fontSize: 14, color: C.green }}>You acknowledged this plan on {fmt(pip.employee_acknowledged_at)}.</p>
          ) : (
            <div style={{ marginBottom: 14 }}>
              <p style={{ margin: "0 0 8px", fontSize: 14, color: C.sub }}>Please confirm you have read this plan. It does not mean you agree with every point; you can add your side below.</p>
              <button disabled={busy} style={btn(C.blue)} onClick={() => post("acknowledge", {}, "Thank you. Your acknowledgement is recorded.")}>I have read this plan</button>
            </div>
          )}
          <label style={{ display: "block", fontSize: 13, color: C.sub, fontWeight: 600, marginBottom: 6 }}>Your explanation or comments (optional)</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={4}
            placeholder="Tell HR anything that affected your work, or what help you need."
            style={{ width: "100%", boxSizing: "border-box", padding: 10, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", color: C.text, background: "#fff" }} />
          <button disabled={busy} style={{ ...btn("#fff", C.text, `1px solid ${C.border}`), marginTop: 10 }} onClick={() => {
            if (text.trim().length < 3) return setNote({ text: "Please write something first", type: "error" });
            post("explanation", { explanation: text }, "Your comments are saved and HR can see them.");
          }}>Save my comments</button>
        </div>
      )}

      </>)}

      {note && <p style={{ fontSize: 14, color: note.type === "error" ? C.red : C.green }}>{note.text}</p>}
    </div>
  );
}

function HowPipWorks({ rules }) {
  if (!rules) return null;
  const items = [
    "A PIP is support to help you improve. It is not a punishment.",
    `HR gets an alert if your monthly KPI is below ${rules.trigger_below_pct}% for ${rules.trigger_consecutive_months} months in a row, or below ${rules.critical_below_pct}% in any one month.`,
    "An alert is not a PIP. HR checks the facts first, and a plan starts only after Admin approves it.",
    `A plan runs for ${rules.duration_days} days, with reviews on Day ${(rules.review_days || []).join(", ")}. The target is ${rules.target_pct}%.`,
    `At the end the plan is completed, extended (${(rules.extension_days || []).join(" or ")} days) or closed as unsuccessful, followed by an HR review.`,
    "A PIP does not end your job automatically.",
    "You can explain your side, read every review and ask for training or support.",
  ];
  return (
    <div style={{ ...card, marginTop: 16 }}>
      <h3 style={h3}>How PIP works</h3>
      <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14, lineHeight: 1.8 }}>
        {items.map((t) => <li key={t}>{t}</li>)}
      </ul>
      <p style={{ margin: "12px 0 0", fontSize: 12, color: C.sub }}>If you have any question, please talk to HR.</p>
    </div>
  );
}

export default function MyPip() {
  const { classify } = useKpiClassification();
  const [plans, setPlans] = useState([]);
  const [rules, setRules] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  const load = useCallback(async () => {
    try {
      const r = await axios.get(`${API}/my`);
      setPlans(r.data.data || []);
      setRules(r.data.rules || null);
      setErr(null);
    } catch (e) { setErr(errMsg(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const current = plans.find((p) => p.status === "active" || p.status === "extended") || plans[0];
  const older = plans.filter((p) => p !== current);

  return (
    <EmployeeLayout pageTitle={plans.length ? "My PIP" : "PIP Guide"}>
      <div style={{ padding: "28px 32px", background: "#f4f6fb", minHeight: "100vh", boxSizing: "border-box" }}>
        <div style={{ maxWidth: 820 }}>
          <h1 style={{ margin: 0, fontSize: 24, color: C.text }}>{plans.length ? "My Performance Improvement Plan" : "Performance Improvement Plan (PIP)"}</h1>
          <p style={{ margin: "6px 0 20px", fontSize: 14, color: C.sub }}>{plans.length ? "This plan is here to support you. It is not a punishment. Your manager and HR will help you reach the target." : "Know the rules early, so there are no surprises."}</p>

          {loading && <p style={{ color: C.sub }}>Loading...</p>}
          {err && <p style={{ color: C.red }}>{err}</p>}
          {!loading && !err && plans.length === 0 && (
            <div style={card}><p style={{ margin: 0, fontSize: 14, color: C.sub }}>You do not have a Performance Improvement Plan.</p></div>
          )}

          {current && <PlanCard key={current._id} pip={current} classify={classify} onChanged={load} />}

                    {!loading && !err && <HowPipWorks rules={rules} />}

          {older.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <h3 style={{ ...h3, fontSize: 14, color: C.sub }}>Earlier plans</h3>
              {older.map((p) => <OlderPlan key={p._id} pip={p} classify={classify} onChanged={load} />)}
            </div>
          )}
        </div>
      </div>
    </EmployeeLayout>
  );
}