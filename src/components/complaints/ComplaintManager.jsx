import { useState, useEffect, useCallback } from "react";
import { X } from "lucide-react";
import {
  complaintApi, errMsg, CATEGORIES, catLabel, STATUS, SEVERITY, fmtDate, fmtDateTime,
  ui, ink, muted, line, accent,
} from "./complaintShared";

const ADMIN_STATUSES = ["under_review", "inquiry", "action_taken", "escalated", "closed", "rejected", "reopened"];
const COMMITTEE_STATUSES = ["under_review", "inquiry", "action_taken", "escalated"];

// mobile: table rows become cards, drawer gets tighter padding
const CM_CSS = `
@media (max-width: 720px){
  .cm-table{min-width:0 !important}
  .cm-table thead{display:none}
  .cm-table, .cm-table tbody, .cm-table tr, .cm-table td{display:block;width:100%;box-sizing:border-box}
  .cm-table tr{padding:12px 14px;border-bottom:1px solid #e5e7eb}
  .cm-table td{padding:3px 0 !important;display:flex;gap:10px;align-items:center}
  .cm-table td::before{min-width:78px;font-size:12px;color:#6b7280;font-weight:600}
  .cm-table td:nth-child(1)::before{content:"Complaint"}
  .cm-table td:nth-child(2)::before{content:"Category"}
  .cm-table td:nth-child(3)::before{content:"Raised by"}
  .cm-table td:nth-child(4)::before{content:"Against"}
  .cm-table td:nth-child(5)::before{content:"Severity"}
  .cm-table td:nth-child(6)::before{content:"Status"}
  .cm-table td:nth-child(7)::before{content:"Date"}
  .cm-table td[colspan]::before{display:none}
  .cm-drawer{padding:14px !important}
}`;

const Section = ({ title, children }) => (
  <div style={{ marginBottom: 18 }}>
    <div style={{ fontSize: 13, fontWeight: 700, color: muted, marginBottom: 6 }}>{title}</div>
    {children}
  </div>
);

export default function ComplaintManager({ mode = "admin" }) {
  const isAdmin = mode === "admin";
  const api = () => complaintApi(isAdmin ? "admin" : "emp");

  const [stats, setStats] = useState(null);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [filters, setFilters] = useState({ status: "", category: "", severity: "", q: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [openId, setOpenId] = useState(null);
  const [d, setD] = useState(null);
  const [members, setMembers] = useState([]);
  const [statusSel, setStatusSel] = useState("");
  const [remark, setRemark] = useState("");
  const [visible, setVisible] = useState(true);
  const [note, setNote] = useState("");
  const [assignSel, setAssignSel] = useState([]);
  const [msgText, setMsgText] = useState("");
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);
  const [recuseOpen, setRecuseOpen] = useState(false);
  const [recuseReason, setRecuseReason] = useState("");

  const loadList = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data } = await api().get("/manage", { params: { ...filters, page } });
      setRows(data.data || []); setTotal(data.total || 0); setPages(data.pages || 1);
      if (isAdmin) { const s = await api().get("/manage/stats"); setStats(s.data); }
    } catch (e) { setError(errMsg(e, "Could not load complaints")); }
    finally { setLoading(false); }
    // eslint-disable-next-line
  }, [filters, page, isAdmin]);
  useEffect(() => { loadList(); }, [loadList]);

  useEffect(() => {
    if (!isAdmin) return;
    api().get("/committee/members").then(({ data }) => setMembers((data.data || []).filter((m) => m.active))).catch(() => {});
    // eslint-disable-next-line
  }, [isAdmin]);

  const loadDetail = useCallback(async (id) => {
    try {
      const { data } = await api().get(`/manage/${id}`);
      setD(data.data);
      setAssignSel((data.data.assignedTo || []).map((m) => m._id));
      if (isAdmin) api().get(`/manage/${id}/access-log`).then((r) => setLog(r.data.data || [])).catch(() => {});
    } catch (e) { alert(errMsg(e)); setOpenId(null); }
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    if (!openId) { setD(null); return; }
    setStatusSel(""); setRemark(""); setVisible(true); setNote(""); setMsgText(""); setLog([]);
    setRecuseOpen(false); setRecuseReason("");
    loadDetail(openId);
  }, [openId, loadDetail]);

  const run = async (fn) => {
    setBusy(true);
    try { await fn(); await loadDetail(openId); loadList(); }
    catch (e) { alert(errMsg(e)); }
    finally { setBusy(false); }
  };

  const updateStatus = () => {
    if (!statusSel) return alert("Choose a status");
    if (statusSel === "rejected" && !remark.trim()) return alert("A reason is required to reject");
    run(async () => {
      await api().patch(`/manage/${openId}/status`, { status: statusSel, remark, visibleToReporter: visible });
      setStatusSel(""); setRemark("");
    });
  };
  const setSeverity = (severity) => run(() => api().patch(`/manage/${openId}/status`, { severity }));
  const addNote = () => { if (!note.trim()) return; run(async () => { await api().post(`/manage/${openId}/notes`, { text: note }); setNote(""); }); };
  const sendMsg = () => { if (!msgText.trim()) return; run(async () => { await api().post(`/manage/${openId}/messages`, { text: msgText }); setMsgText(""); }); };
  const saveAssign = () => run(() => api().patch(`/manage/${openId}/assign`, { memberIds: assignSel }));
  const submitRecuse = async () => {
    if (recuseReason.trim().length < 5) return alert("Please give a short reason");
    setBusy(true);
    try {
      await api().post(`/manage/${openId}/recuse`, { reason: recuseReason });
      setRecuseOpen(false); setRecuseReason(""); setOpenId(null); loadList(); // complaint leaves this member's inbox
    } catch (e) { alert(errMsg(e)); }
    finally { setBusy(false); }
  };

  const exportXlsx = async () => {
    setBusy(true);
    try {
      const r = await api().get("/export", { params: filters, responseType: "blob" });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `complaints-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch (e) { alert("Export failed. Please try again."); }
    finally { setBusy(false); }
  };

  const statusOptions = isAdmin ? ADMIN_STATUSES : COMMITTEE_STATUSES;
  const canAct = d && (isAdmin || !["closed", "rejected", "withdrawn"].includes(d.status));
  const setF = (k, v) => { setPage(1); setFilters({ ...filters, [k]: v }); };

  return (
    <div style={ui.page}>
      <style>{CM_CSS}</style>
      {isAdmin && stats && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
          {[
            ["Total", stats.total],
            ["Submitted", stats.byStatus?.submitted || 0],
            ["Under review", stats.byStatus?.under_review || 0],
            ["Inquiry", stats.byStatus?.inquiry || 0],
            ["Closed", stats.byStatus?.closed || 0],
            ["Waiting past SLA", stats.unattended],
          ].map(([l, n]) => (
            <div key={l} style={{ ...ui.card, padding: "10px 16px", minWidth: 110, borderColor: l.startsWith("Waiting") && n ? "#f59e0b" : line }}>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{n}</div>
              <div style={{ fontSize: 12, color: muted }}>{l}</div>
            </div>
          ))}
        </div>
      )}

      <div style={{ ...ui.card, display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <input style={{ ...ui.input, flex: "2 1 200px" }} placeholder="Search complaint no. or name" value={filters.q} onChange={(e) => setF("q", e.target.value)} />
        <select style={{ ...ui.input, flex: "1 1 140px" }} value={filters.status} onChange={(e) => setF("status", e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select style={{ ...ui.input, flex: "1 1 140px" }} value={filters.category} onChange={(e) => setF("category", e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <select style={{ ...ui.input, flex: "1 1 120px" }} value={filters.severity} onChange={(e) => setF("severity", e.target.value)}>
          <option value="">Any severity</option>
          {Object.entries(SEVERITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {isAdmin && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
          <button style={ui.btnGhost} disabled={busy} onClick={exportXlsx}>Export to Excel</button>
        </div>
      )}
      {error && <div style={{ color: "#b91c1c", marginBottom: 10 }}>{error}</div>}

      <div style={{ ...ui.card, padding: 0, overflowX: "auto" }}>
        <table className="cm-table" style={{ width: "100%", borderCollapse: "collapse", minWidth: 720 }}>
          <thead>
            <tr style={{ textAlign: "left", color: muted, fontSize: 12 }}>
              {["Complaint", "Category", "Raised by", "Against", "Severity", "Status", "Date"].map((h) => (
                <th key={h} style={{ padding: "11px 14px", borderBottom: `1px solid ${line}`, fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ padding: 20, color: muted }}>Loading…</td></tr>
            ) : !rows.length ? (
              <tr><td colSpan={7} style={{ padding: 20, color: muted }}>{isAdmin ? "No complaints found." : "No complaints have been assigned to you."}</td></tr>
            ) : rows.map((r) => (
              <tr key={r._id} onClick={() => setOpenId(r._id)} style={{ cursor: "pointer", borderBottom: `1px solid ${line}` }}>
                <td style={{ padding: "11px 14px", fontWeight: 700 }}>{r.complaintNo}</td>
                <td style={{ padding: "11px 14px" }}>{catLabel(r.category)}</td>
                <td style={{ padding: "11px 14px" }}>{r.reporter.disclosed ? `${r.reporter.name}${r.reporter.department ? ` (${r.reporter.department})` : ""}` : <span style={{ color: muted }}>Anonymous</span>}</td>
                <td style={{ padding: "11px 14px" }}>{r.accused.map((a) => a.name).join(", ")}</td>
                <td style={{ padding: "11px 14px", color: SEVERITY[r.severity]?.color, fontWeight: 600 }}>{SEVERITY[r.severity]?.label}</td>
                <td style={{ padding: "11px 14px" }}><span style={ui.pill(STATUS[r.status])}>{STATUS[r.status]?.label}</span></td>
                <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>{fmtDate(r.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10, fontSize: 13, color: muted }}>
        <span>{total} complaint{total === 1 ? "" : "s"}</span>
        <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button style={ui.btnGhost} disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
          {page} / {pages}
          <button style={ui.btnGhost} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </span>
      </div>

      {openId && (
        <div onClick={() => setOpenId(null)} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.5)", zIndex: 9000, display: "flex", justifyContent: "flex-end" }}>
          <div className="cm-drawer" onClick={(e) => e.stopPropagation()} style={{ background: "#fff", color: ink, width: "min(640px,100%)", height: "100%", overflowY: "auto", padding: 22 }}>
            {!d ? <div style={{ color: muted }}>Loading…</div> : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 800 }}>{d.complaintNo}</div>
                    <div style={{ fontSize: 13, color: muted }}>{catLabel(d.category)} · raised {fmtDateTime(d.createdAt)}</div>
                  </div>
                  <X style={{ cursor: "pointer" }} onClick={() => setOpenId(null)} />
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center", margin: "12px 0 18px" }}>
                  <span style={ui.pill(STATUS[d.status])}>{STATUS[d.status]?.label}</span>
                  <select disabled={!canAct || busy} style={{ ...ui.input, width: "auto", padding: "4px 8px" }} value={d.severity} onChange={(e) => setSeverity(e.target.value)}>
                    {Object.entries(SEVERITY).map(([k, v]) => <option key={k} value={k}>{v.label} severity</option>)}
                  </select>
                </div>

                <Section title="Raised by">
                  {d.reporter.disclosed
                    ? <div><b>{d.reporter.name}</b>{d.reporter.employeeCode ? ` · ${d.reporter.employeeCode}` : ""}{d.reporter.department ? ` · ${d.reporter.department}` : ""}</div>
                    : <div style={{ color: muted }}>Anonymous — identified only by the complaint number.</div>}
                </Section>
                <Section title="Complaint against">
                  {d.accused.map((a, i) => <div key={i}>{a.name}{a.department ? ` · ${a.department}` : ""}{a.designation ? ` · ${a.designation}` : ""}</div>)}
                </Section>
                {d.accusedHistory?.length > 0 && (
                  <div style={{ background: "#fffbeb", border: "1px solid #fcd34d", color: "#92400e", borderRadius: 8, padding: "9px 12px", marginBottom: 18, fontSize: 13 }}>
                    <b>Repeat complaint:</b>{" "}
                    {d.accusedHistory.map((h) => `${h.name} is named in ${h.otherComplaints} other complaint${h.otherComplaints > 1 ? "s" : ""}`).join("; ")}.
                  </div>
                )}
                <Section title="Description"><div style={{ whiteSpace: "pre-wrap" }}>{d.description}</div></Section>
                {(d.incidentDate || d.location || d.witnesses) && (
                  <Section title="Details">
                    {d.incidentDate && <div>Date: {fmtDate(d.incidentDate)}</div>}
                    {d.location && <div>Where: {d.location}</div>}
                    {d.witnesses && <div>Witnesses: {d.witnesses}</div>}
                  </Section>
                )}

                {d.evidence.length > 0 && (
                  <Section title="Evidence">
                    <div style={{ display: "grid", gap: 10 }}>
                      {d.evidence.map((e) => (
                        <div key={e._id}>
                          {e.kind === "image" && <a href={e.url} target="_blank" rel="noreferrer"><img src={e.url} alt={e.originalName} style={{ maxWidth: "100%", maxHeight: 260, borderRadius: 8, border: `1px solid ${line}` }} /></a>}
                          {e.kind === "audio" && <audio controls src={e.url} style={{ width: "100%" }} />}
                          {e.kind === "video" && <video controls src={e.url} style={{ width: "100%", maxHeight: 280, borderRadius: 8 }} />}
                          <div style={{ fontSize: 12 }}><a href={e.url} target="_blank" rel="noreferrer" style={{ color: accent }}>{e.originalName}</a></div>
                        </div>
                      ))}
                    </div>
                  </Section>
                )}

                {isAdmin && (
                  <Section title="Assigned committee members">
                    {!members.length ? <div style={{ color: muted, fontSize: 13 }}>No active committee members. Add them in the Committee tab.</div> : (
                      <>
                        {members.map((m) => (
                          <label key={m._id} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}>
                            <input type="checkbox" checked={assignSel.includes(m._id)}
                              onChange={(e) => setAssignSel(e.target.checked ? [...assignSel, m._id] : assignSel.filter((x) => x !== m._id))} />
                            {m.name}{m.role === "presiding" ? " (Presiding)" : ""}{m.department ? ` · ${m.department}` : ""}
                          </label>
                        ))}
                        <button style={{ ...ui.btnGhost, marginTop: 8 }} disabled={busy} onClick={saveAssign}>Save assignment</button>
                      </>
                    )}
                  </Section>
                )}
                {!isAdmin && d.assignedTo?.length > 0 && (
                  <>
                    <Section title="Assigned to">{d.assignedTo.map((m) => m.name).join(", ")}</Section>
                    {canAct && (
                      <Section title="Conflict of interest">
                        {!recuseOpen ? (
                          <button style={ui.btnDanger} disabled={busy} onClick={() => setRecuseOpen(true)}>
                            I have a conflict, recuse me
                          </button>
                        ) : (
                          <div>
                            <textarea
                              style={{ ...ui.input, minHeight: 70 }}
                              maxLength={500}
                              placeholder="Short reason (visible to Admin only)"
                              value={recuseReason}
                              onChange={(e) => setRecuseReason(e.target.value)}
                            />
                            <div style={ui.hint}>Do not write any person's name or personal details here. You will be removed from this complaint.</div>
                            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                              <button style={ui.btnDanger} disabled={busy} onClick={submitRecuse}>Confirm recuse</button>
                              <button style={ui.btnGhost} disabled={busy} onClick={() => { setRecuseOpen(false); setRecuseReason(""); }}>Cancel</button>
                            </div>
                          </div>
                        )}
                      </Section>
                    )}
                  </>
                )}

                {canAct && (
                  <Section title="Update status">
                    <select style={ui.input} value={statusSel} onChange={(e) => setStatusSel(e.target.value)}>
                      <option value="">Choose new status…</option>
                      {statusOptions.filter((s) => s !== d.status).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
                    </select>
                    <textarea style={{ ...ui.input, marginTop: 8, minHeight: 70 }} placeholder={statusSel === "rejected" ? "Reason (required)" : "Message / remark (optional)"} value={remark} onChange={(e) => setRemark(e.target.value)} />
                    <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, margin: "8px 0" }}>
                      <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
                      Show this update and remark to the reporter
                    </label>
                    <button style={{ ...ui.btn, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={updateStatus}>Update status</button>
                  </Section>
                )}

                <Section title="Conversation with reporter">
                  <div style={{ fontSize: 12, color: muted, marginBottom: 8 }}>
                    {d.reporter.disclosed ? "The reporter sees these messages as coming from the Complaint Committee." : "The reporter stays anonymous; messages are shown to them as coming from the Complaint Committee."}
                  </div>
                  {!d.messages.length && <div style={{ fontSize: 13, color: muted, marginBottom: 8 }}>No messages yet.</div>}
                  {d.messages.map((m, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: m.from === "team" ? "flex-end" : "flex-start", marginBottom: 8 }}>
                      <div style={{ maxWidth: "85%", padding: "8px 11px", borderRadius: 10, background: m.from === "team" ? "#e3e9f4" : "#f3f4f6" }}>
                        <div style={{ fontSize: 11, color: muted, marginBottom: 2 }}>{m.from === "team" ? m.byName : (d.reporter.disclosed ? d.reporter.name : "Reporter")} · {fmtDateTime(m.at)}</div>
                        <div style={{ whiteSpace: "pre-wrap" }}>{m.text}</div>
                      </div>
                    </div>
                  ))}
                  {canAct && (
                    <>
                      <textarea style={{ ...ui.input, minHeight: 60 }} placeholder="Ask the reporter for more details…" value={msgText} onChange={(e) => setMsgText(e.target.value)} />
                      <button style={{ ...ui.btnGhost, marginTop: 6 }} disabled={busy} onClick={sendMsg}>Send message</button>
                    </>
                  )}
                </Section>

                {isAdmin && d.recusals?.length > 0 && (
                  <Section title="Recused members (admin only)">
                    {d.recusals.map((r, i) => (
                      <div key={i} style={{ fontSize: 13, marginBottom: 6 }}>
                        <b>{r.memberName}</b> · {fmtDateTime(r.at)}
                        <div style={{ color: muted }}>{r.reason}</div>
                      </div>
                    ))}
                  </Section>
                )}
                <Section title="Internal notes (never shown to the reporter)">
                  {d.notes.map((n, i) => (
                    <div key={i} style={{ background: "#f9fafb", border: `1px solid ${line}`, borderRadius: 8, padding: "8px 10px", marginBottom: 8 }}>
                      <div style={{ whiteSpace: "pre-wrap" }}>{n.text}</div>
                      <div style={{ fontSize: 12, color: muted }}>{n.byName} · {fmtDateTime(n.at)}</div>
                    </div>
                  ))}
                  {canAct && (
                    <>
                      <textarea style={{ ...ui.input, minHeight: 60 }} placeholder="Add a private note" value={note} onChange={(e) => setNote(e.target.value)} />
                      <button style={{ ...ui.btnGhost, marginTop: 6 }} disabled={busy} onClick={addNote}>Add note</button>
                    </>
                  )}
                </Section>

                {isAdmin && (
                  <Section title="Access log">
                    {!log.length ? <div style={{ fontSize: 13, color: muted }}>No activity recorded.</div> : log.slice(0, 15).map((l) => (
                      <div key={l._id} style={{ fontSize: 13, marginBottom: 3 }}>
                        <b>{l.actorName}</b> {l.action} <span style={{ color: muted }}>· {fmtDateTime(l.at)}</span>
                      </div>
                    ))}
                  </Section>
                )}

                <Section title="Timeline">
                  {[...d.timeline].reverse().map((t, i) => (
                    <div key={i} style={{ borderLeft: `2px solid ${line}`, paddingLeft: 12, marginBottom: 10 }}>
                      <div style={{ fontWeight: 600 }}>{t.action}{!t.visibleToReporter && <span style={{ color: muted, fontWeight: 400 }}> · internal</span>}</div>
                      {t.message && <div style={{ fontSize: 13 }}>{t.message}</div>}
                      <div style={{ fontSize: 12, color: muted }}>{t.byName} · {fmtDateTime(t.at)}</div>
                    </div>
                  ))}
                </Section>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}