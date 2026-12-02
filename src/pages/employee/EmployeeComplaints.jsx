import { useState, useEffect, useCallback, useRef } from "react";
import { Search, X, Paperclip, ShieldCheck } from "lucide-react";
import EmployeeLayout from "./EmployeeLayout";
import {
  complaintApi, errMsg, CATEGORIES, catLabel, STATUS, fmtDate, fmtDateTime,
  ui, ink, muted, line, accent,
} from "../../components/complaints/complaintShared";

const api = () => complaintApi("emp");

/* ───────────────────────── Raise form ───────────────────────── */
function RaiseForm({ onDone }) {
  const [category, setCategory] = useState("");
  const [accused, setAccused] = useState([]); // { employeeId?, name, department }
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [manual, setManual] = useState({ name: "", department: "" });
  const [incidentDate, setIncidentDate] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [witnesses, setWitnesses] = useState("");
  const [files, setFiles] = useState([]);
  const [reporterName, setReporterName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      try {
        const { data } = await api().get("/employees/search", { params: { q } });
        setResults(data.data || []);
      } catch { setResults([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const addEmp = (e) => {
    if (accused.some((a) => a.employeeId === e._id)) return;
    setAccused([...accused, { employeeId: e._id, name: e.name, department: e.department || "" }]);
    setQ(""); setResults([]);
  };
  const addManual = () => {
    if (!manual.name.trim()) return;
    setAccused([...accused, { name: manual.name.trim(), department: manual.department.trim() }]);
    setManual({ name: "", department: "" });
  };
  const pickFiles = (e) => {
    const picked = [...e.target.files];
    setFiles((f) => [...f, ...picked].slice(0, 5));
    e.target.value = "";
  };

  const submit = async () => {
    setError("");
    if (!category) return setError("Please choose a category.");
    if (!accused.length) return setError("Add at least one person the complaint is about.");
    if (description.trim().length < 20) return setError("Please describe what happened (at least 20 characters).");
    if (files.some((f) => f.size > 15 * 1024 * 1024)) return setError("Each file must be under 15 MB.");

    const fd = new FormData();
    fd.append("category", category);
    fd.append("accused", JSON.stringify(accused));
    fd.append("description", description.trim());
    fd.append("incidentDate", incidentDate);
    fd.append("location", location);
    fd.append("witnesses", witnesses);
    fd.append("reporterName", reporterName.trim());
    files.forEach((f) => fd.append("evidence", f));

    setBusy(true);
    try {
      const { data } = await api().post("/", fd);
      onDone(data.complaintNo);
    } catch (e) {
      setError(errMsg(e, "Could not submit the complaint."));
    } finally {
      setBusy(false);
    }
  };

  const chip = (on) => ({
    padding: "7px 13px", borderRadius: 99, fontSize: 13, fontWeight: 600, cursor: "pointer",
    border: `1px solid ${on ? accent : "#cbd2dc"}`, background: on ? accent : "#fff", color: on ? "#fff" : ink,
  });

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ ...ui.card, background: "#f4f6fa", display: "flex", gap: 10, alignItems: "flex-start" }}>
        <ShieldCheck size={18} color={accent} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 13, color: ink }}>
          Complaints are confidential. They go only to the Admin and the Internal Complaint Committee — <b>HR cannot see them</b>.
          Please report only what you believe to be true.
        </div>
      </div>

      <div style={ui.card}>
        <label style={ui.label}>What is this about?</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" style={chip(category === c.id)} onClick={() => setCategory(c.id)}>{c.label}</button>
          ))}
        </div>
      </div>

      <div style={ui.card}>
        <label style={ui.label}>Who is the complaint against?</label>
        <div style={{ position: "relative" }}>
          <Search size={15} color={muted} style={{ position: "absolute", left: 10, top: 12 }} />
          <input style={{ ...ui.input, paddingLeft: 32 }} placeholder="Search employee by name or ID" value={q} onChange={(e) => setQ(e.target.value)} />
          {results.length > 0 && (
            <div style={{ position: "absolute", zIndex: 5, left: 0, right: 0, top: "100%", background: "#fff", border: `1px solid ${line}`, borderRadius: 8, marginTop: 4, maxHeight: 240, overflowY: "auto", boxShadow: "0 6px 18px rgba(0,0,0,.08)" }}>
              {results.map((r) => (
                <div key={r._id} onClick={() => addEmp(r)} style={{ padding: "9px 12px", cursor: "pointer", borderBottom: `1px solid ${line}` }}>
                  <div style={{ fontWeight: 600 }}>{r.name} <span style={{ color: muted, fontWeight: 400 }}>· {r.employeeId}</span></div>
                  <div style={{ fontSize: 12, color: muted }}>{r.department || "—"}{r.designation ? ` · ${r.designation}` : ""}</div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div style={{ ...ui.hint, marginTop: 10 }}>Not in the list (e.g. a customer or visitor)? Add by name:</div>
        <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
          <input style={{ ...ui.input, flex: "1 1 160px" }} placeholder="Name" value={manual.name} onChange={(e) => setManual({ ...manual, name: e.target.value })} />
          <input style={{ ...ui.input, flex: "1 1 160px" }} placeholder="Department (optional)" value={manual.department} onChange={(e) => setManual({ ...manual, department: e.target.value })} />
          <button type="button" style={ui.btnGhost} onClick={addManual}>Add</button>
        </div>
        {accused.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            {accused.map((a, i) => (
              <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#f3f4f6", borderRadius: 99, padding: "5px 6px 5px 12px", fontSize: 13 }}>
                {a.name}{a.department ? ` · ${a.department}` : ""}
                <X size={14} style={{ cursor: "pointer" }} onClick={() => setAccused(accused.filter((_, k) => k !== i))} />
              </span>
            ))}
          </div>
        )}
      </div>

      <div style={ui.card}>
        <div style={{ display: "grid", gap: 14 }}>
          <div>
            <label style={ui.label}>What happened?</label>
            <textarea style={{ ...ui.input, minHeight: 130, resize: "vertical" }} value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the incident: what was said or done, how often, and how it affected you." />
            <div style={ui.hint}>{description.trim().length} characters (minimum 20)</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
            <div>
              <label style={ui.label}>When did it happen? (optional)</label>
              <input type="date" style={ui.input} value={incidentDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setIncidentDate(e.target.value)} />
            </div>
            <div>
              <label style={ui.label}>Where? (optional)</label>
              <input style={ui.input} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Office, WhatsApp, phone call…" />
            </div>
          </div>
          <div>
            <label style={ui.label}>Witnesses (optional)</label>
            <input style={ui.input} value={witnesses} onChange={(e) => setWitnesses(e.target.value)} placeholder="Names of anyone who saw or heard it" />
          </div>
        </div>
      </div>

      <div style={ui.card}>
        <label style={ui.label}>Evidence (optional)</label>
        <div style={ui.hint}>Screenshots, photos, voice recordings, videos or PDF. Up to 5 files, 15 MB each.</div>
        <input ref={fileRef} type="file" multiple hidden accept="image/jpeg,image/png,image/webp,application/pdf,audio/*,video/mp4,video/webm,video/quicktime" onChange={pickFiles} />
        <button type="button" style={{ ...ui.btnGhost, marginTop: 10, display: "inline-flex", alignItems: "center", gap: 6 }} onClick={() => fileRef.current?.click()}>
          <Paperclip size={14} /> Attach files
        </button>
        {files.map((f, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 13, background: "#f9fafb", padding: "6px 10px", borderRadius: 6 }}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name} <span style={{ color: muted }}>({(f.size / 1048576).toFixed(1)} MB)</span></span>
            <X size={14} style={{ cursor: "pointer", flexShrink: 0 }} onClick={() => setFiles(files.filter((_, k) => k !== i))} />
          </div>
        ))}
      </div>

      <div style={ui.card}>
        <label style={ui.label}>Your name (optional)</label>
        <input style={ui.input} value={reporterName} onChange={(e) => setReporterName(e.target.value)} placeholder="Leave empty to stay anonymous" />
        <div style={ui.hint}>
          <b>Empty</b> → the complaint is shown only by its complaint number. <b>Filled</b> → your name and department are visible to the Admin and
          Complaint Committee only. Either way you can track this complaint from your own account; that link is private and is not shown to anyone.
        </div>
      </div>

      {error && <div style={{ background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", padding: "10px 12px", borderRadius: 8 }}>{error}</div>}
      <div><button style={{ ...ui.btn, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={submit}>{busy ? "Submitting…" : "Submit complaint"}</button></div>
    </div>
  );
}

/* ───────────────────────── My complaints ───────────────────────── */
function MyComplaints({ refreshKey }) {
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(null);
  const [detail, setDetail] = useState(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try { const { data } = await api().get("/mine"); setList(data.data || []); }
    catch (e) { setErr(errMsg(e)); setList([]); }
  }, []);
  useEffect(() => { load(); }, [load, refreshKey]);

  const loadDetail = useCallback(() => {
    if (!open) { setDetail(null); return; }
    api().get(`/mine/${open}`).then(({ data }) => setDetail(data.data)).catch((e) => setErr(errMsg(e)));
  }, [open]);
  useEffect(() => { setMsg(""); loadDetail(); }, [loadDetail]);

  const sendMsg = async () => {
    if (!msg.trim()) return;
    setSending(true);
    try { await api().post(`/mine/${open}/messages`, { text: msg }); setMsg(""); loadDetail(); }
    catch (e) { alert(errMsg(e)); }
    finally { setSending(false); }
  };

  const withdraw = async () => {
    if (!window.confirm("Withdraw this complaint?")) return;
    try { await api().post(`/mine/${open}/withdraw`); setOpen(null); load(); }
    catch (e) { alert(errMsg(e)); }
  };

  if (!list) return <div style={{ color: muted }}>Loading…</div>;
  return (
    <>
      {err && <div style={{ color: "#b91c1c", marginBottom: 10 }}>{err}</div>}
      {!list.length ? (
        <div style={{ ...ui.card, color: muted }}>You have not raised any complaints.</div>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {list.map((c) => (
            <div key={c._id} onClick={() => setOpen(c._id)} style={{ ...ui.card, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontWeight: 700 }}>{c.complaintNo}</div>
                <div style={{ fontSize: 13, color: muted }}>{catLabel(c.category)} · raised {fmtDate(c.createdAt)}</div>
              </div>
              <span style={ui.pill(STATUS[c.status] || STATUS.submitted)}>{(STATUS[c.status] || {}).label || c.status}</span>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div onClick={() => setOpen(null)} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.45)", zIndex: 9000, display: "flex", justifyContent: "flex-end" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", width: "min(520px,100%)", height: "100%", overflowY: "auto", padding: 22, color: ink }}>
            {!detail ? <div style={{ color: muted }}>Loading…</div> : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 700 }}>{detail.complaintNo}</div>
                    <div style={{ fontSize: 13, color: muted }}>{catLabel(detail.category)} · {fmtDate(detail.createdAt)}</div>
                  </div>
                  <X style={{ cursor: "pointer" }} onClick={() => setOpen(null)} />
                </div>
                <div style={{ margin: "12px 0" }}><span style={ui.pill(STATUS[detail.status] || STATUS.submitted)}>{(STATUS[detail.status] || {}).label}</span></div>

                <div style={{ fontSize: 13, color: muted, marginBottom: 4 }}>Against</div>
                <div style={{ marginBottom: 12 }}>{detail.accused.map((a) => a.name + (a.department ? ` (${a.department})` : "")).join(", ")}</div>
                <div style={{ fontSize: 13, color: muted, marginBottom: 4 }}>Your description</div>
                <div style={{ whiteSpace: "pre-wrap", marginBottom: 12 }}>{detail.description}</div>
                <div style={{ fontSize: 13, color: muted, marginBottom: 12 }}>
                  {detail.identityShared ? "Your name was shared with the Admin and Committee." : "You are anonymous — only the complaint number is shown."}
                </div>

                {detail.evidence.length > 0 && (
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 13, color: muted, marginBottom: 4 }}>Evidence</div>
                    {detail.evidence.map((e) => <div key={e._id}><a href={e.url} target="_blank" rel="noreferrer" style={{ color: accent }}>{e.originalName}</a></div>)}
                  </div>
                )}

                <div style={{ fontWeight: 700, margin: "16px 0 8px" }}>Progress</div>
                {detail.timeline.map((t, i) => (
                  <div key={i} style={{ borderLeft: `2px solid ${line}`, paddingLeft: 12, marginBottom: 12 }}>
                    <div style={{ fontWeight: 600 }}>{t.action}</div>
                    {t.message && <div style={{ fontSize: 13 }}>{t.message}</div>}
                    <div style={{ fontSize: 12, color: muted }}>{fmtDateTime(t.at)}</div>
                  </div>
                ))}

                <div style={{ fontWeight: 700, margin: "18px 0 8px" }}>Messages</div>
                <div style={{ fontSize: 12, color: muted, marginBottom: 8 }}>
                  The Complaint Committee may ask you for more details here.{!detail.identityShared && " Your identity stays hidden."}
                </div>
                {!detail.messages.length && <div style={{ fontSize: 13, color: muted, marginBottom: 8 }}>No messages yet.</div>}
                {detail.messages.map((m, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: m.from === "you" ? "flex-end" : "flex-start", marginBottom: 8 }}>
                    <div style={{ maxWidth: "85%", padding: "8px 11px", borderRadius: 10, background: m.from === "you" ? "#e3e9f4" : "#f3f4f6" }}>
                      <div style={{ fontSize: 11, color: muted, marginBottom: 2 }}>{m.from === "you" ? "You" : "Complaint Committee"} · {fmtDateTime(m.at)}</div>
                      <div style={{ whiteSpace: "pre-wrap" }}>{m.text}</div>
                    </div>
                  </div>
                ))}
                {detail.canMessage && (
                  <div style={{ marginTop: 6 }}>
                    <textarea style={{ ...ui.input, minHeight: 60 }} placeholder="Write a reply" value={msg} onChange={(e) => setMsg(e.target.value)} />
                    <button style={{ ...ui.btnGhost, marginTop: 6, opacity: sending ? 0.6 : 1 }} disabled={sending} onClick={sendMsg}>Send</button>
                  </div>
                )}

                {detail.canWithdraw && <button style={{ ...ui.btnDanger, marginTop: 8 }} onClick={withdraw}>Withdraw complaint</button>}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/* ───────────────────────── Page ───────────────────────── */
export default function EmployeeComplaints() {
  const [tab, setTab] = useState("raise");
  const [doneNo, setDoneNo] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const tabBtn = (id, label) => (
    <button onClick={() => { setTab(id); setDoneNo(""); }} style={{
      padding: "9px 16px", border: "none", background: "none", cursor: "pointer", fontSize: 14, fontWeight: 600,
      color: tab === id ? accent : muted, borderBottom: `2px solid ${tab === id ? accent : "transparent"}`,
    }}>{label}</button>
  );

  return (
    <EmployeeLayout pageTitle="Complaints">
      <div style={{ ...ui.page, maxWidth: 780, margin: "0 auto", padding: "8px 4px 40px" }}>
        <div style={{ borderBottom: `1px solid ${line}`, marginBottom: 18 }}>
          {tabBtn("raise", "Raise a complaint")}
          {tabBtn("mine", "My complaints")}
        </div>

        {tab === "raise" && (doneNo ? (
          <div style={{ ...ui.card, textAlign: "center", padding: 32 }}>
            <div style={{ fontSize: 15, color: muted }}>Your complaint has been submitted. Your complaint number is</div>
            <div style={{ fontSize: 28, fontWeight: 800, margin: "10px 0", letterSpacing: 0.5 }}>{doneNo}</div>
            <div style={{ fontSize: 13, color: muted, marginBottom: 18 }}>Keep this number for reference. You will be notified when the status changes.</div>
            <button style={ui.btn} onClick={() => { setTab("mine"); setDoneNo(""); setRefreshKey((k) => k + 1); }}>View my complaints</button>
          </div>
        ) : (
          <RaiseForm onDone={(no) => { setDoneNo(no); setRefreshKey((k) => k + 1); window.scrollTo({ top: 0 }); }} />
        ))}

        {tab === "mine" && <MyComplaints refreshKey={refreshKey} />}
      </div>
    </EmployeeLayout>
  );
}