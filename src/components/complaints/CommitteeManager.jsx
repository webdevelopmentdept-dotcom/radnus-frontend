import { useState, useEffect, useCallback } from "react";
import { complaintApi, errMsg, ui, ink, muted, line, accent } from "./complaintShared";

const api = () => complaintApi("admin");

const CSS = `
.cc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}
.cc-card{background:#fff;border:1px solid ${line};border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:12px;min-width:0}
.cc-actions{display:flex;gap:8px;flex-wrap:wrap}
.cc-actions > *{flex:1 1 auto}
@media (max-width:600px){
  .cc-grid{grid-template-columns:1fr}
  .cc-actions > *{flex:1 1 100%}
  .cc-add{flex-direction:column}
  .cc-add > *{width:100%;flex:none !important}
}`;

const initials = (n = "") =>
  n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "?";

const pill = (bg, color) => ({
  display: "inline-block", padding: "2px 9px", borderRadius: 99, fontSize: 12, fontWeight: 600, background: bg, color,
});

export default function CommitteeManager() {
  const [members, setMembers] = useState([]);
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [role, setRole] = useState("member");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try { const { data } = await api().get("/committee/members"); setMembers(data.data || []); setError(""); }
    catch (e) { setError(errMsg(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      try { const { data } = await api().get("/employees/search", { params: { q } }); setResults(data.data || []); }
      catch { setResults([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const add = async (emp) => {
    try { await api().post("/committee/members", { employeeId: emp._id, role }); setQ(""); setResults([]); load(); }
    catch (e) { alert(errMsg(e)); }
  };
  const toggle = async (m) => { try { await api().patch(`/committee/members/${m._id}`, { active: !m.active }); load(); } catch (e) { alert(errMsg(e)); } };
  const setMemberRole = async (m, r) => { try { await api().patch(`/committee/members/${m._id}`, { role: r }); load(); } catch (e) { alert(errMsg(e)); } };
  const remove = async (m) => {
    if (!window.confirm(`Remove ${m.name} from the committee? They will also be unassigned from all complaints.`)) return;
    try { await api().delete(`/committee/members/${m._id}`); load(); } catch (e) { alert(errMsg(e)); }
  };

  const activeCount = members.filter((m) => m.active).length;
  const hasPresiding = members.some((m) => m.active && m.role === "presiding");

  return (
    <div style={ui.page}>
      <style>{CSS}</style>

      {/* add member */}
      <div style={{ ...ui.card, marginBottom: 16 }}>
        <div style={{ fontWeight: 700, marginBottom: 10 }}>Add committee member</div>
        <div className="cc-add" style={{ display: "flex", gap: 8 }}>
          <input
            style={{ ...ui.input, flex: "2 1 220px" }}
            placeholder="Search employee by name or ID"
            value={q} onChange={(e) => setQ(e.target.value)}
          />
          <select style={{ ...ui.input, flex: "1 1 160px" }} value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="member">Member</option>
            <option value="presiding">Presiding officer</option>
          </select>
        </div>

        {results.length > 0 && (
          <div style={{ border: `1px solid ${line}`, borderRadius: 8, marginTop: 8, maxHeight: 240, overflowY: "auto" }}>
            {results.map((r) => (
              <div key={r._id} style={{ padding: "9px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, borderBottom: `1px solid ${line}` }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{r.name} <span style={{ color: muted, fontWeight: 400 }}>· {r.employeeId}</span></div>
                  <div style={{ fontSize: 12, color: muted }}>{r.department || "—"}</div>
                </div>
                <button style={ui.btnGhost} onClick={() => add(r)}>Add</button>
              </div>
            ))}
          </div>
        )}
        <div style={ui.hint}>
          New complaints are sent automatically to all active members. A member named in a complaint is skipped for that complaint.
        </div>
      </div>

      {error && <div style={{ color: "#b91c1c", marginBottom: 10 }}>{error}</div>}

      {!loading && members.length > 0 && !hasPresiding && (
        <div style={{ background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13 }}>
          No active Presiding Officer is set. Choose one from the member's role dropdown below.
        </div>
      )}

      {/* summary */}
      {members.length > 0 && (
        <div style={{ fontSize: 13, color: muted, marginBottom: 10 }}>
          {activeCount} active · {members.length - activeCount} inactive · {members.length} total
        </div>
      )}

      {/* members */}
      {loading ? (
        <div style={{ color: muted }}>Loading…</div>
      ) : !members.length ? (
        <div style={{ ...ui.card, color: muted }}>No committee members yet. Search an employee above to add one.</div>
      ) : (
        <div className="cc-grid">
          {members.map((m) => (
            <div key={m._id} className="cc-card" style={{ opacity: m.active ? 1 : 0.6 }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center", minWidth: 0 }}>
                <div style={{
                  width: 42, height: 42, borderRadius: "50%", background: "#e0e7ff", color: accent,
                  display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, flexShrink: 0,
                }}>{initials(m.name)}</div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, color: ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: muted }}>{m.employeeCode || "—"} · {m.department || "—"}</div>
                </div>
              </div>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span style={m.role === "presiding" ? pill("#e0e7ff", "#3730a3") : pill("#f3f4f6", "#374151")}>
                  {m.role === "presiding" ? "Presiding officer" : "Member"}
                </span>
                <span style={m.active ? pill("#dcfce7", "#15803d") : pill("#f3f4f6", "#6b7280")}>
                  {m.active ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="cc-actions">
                <select style={{ ...ui.input, padding: "8px 10px" }} value={m.role} onChange={(e) => setMemberRole(m, e.target.value)}>
                  <option value="member">Member</option>
                  <option value="presiding">Presiding officer</option>
                </select>
                <button style={ui.btnGhost} onClick={() => toggle(m)}>{m.active ? "Deactivate" : "Activate"}</button>
                <button style={ui.btnDanger} onClick={() => remove(m)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}