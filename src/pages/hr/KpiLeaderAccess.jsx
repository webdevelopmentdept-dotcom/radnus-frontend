import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import ActionedBy from "../../components/hr/ActionedBy";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("hrToken")}` },
});

const S = {
  page: { padding: 24, fontFamily: "inherit" },
  card: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 16, padding: 20, marginBottom: 20 },
  btn: { padding: "8px 16px", borderRadius: 10, border: "none", background: "#3d5af1", color: "#fff", fontWeight: 600, cursor: "pointer" },
  btnGhost: { padding: "6px 12px", borderRadius: 8, border: "1px solid #d1d5db", background: "#fff", cursor: "pointer" },
  input: { padding: "8px 12px", borderRadius: 8, border: "1px solid #d1d5db", width: "100%" },
  th: { textAlign: "left", padding: "10px 12px", fontSize: 12, color: "#6b7280", textTransform: "uppercase" },
  td: { padding: "12px", borderTop: "1px solid #f1f5f9", fontSize: 14, verticalAlign: "top" },
  chip: { display: "inline-block", padding: "4px 10px", borderRadius: 999, background: "#eef2ff", color: "#3730a3", fontSize: 12, margin: 2 },
  overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 },
  modal: { background: "#fff", borderRadius: 16, padding: 24, width: "min(720px, 94vw)", maxHeight: "90vh", overflowY: "auto" },
};

export default function KpiLeaderAccess() {
  const [employees, setEmployees] = useState([]);
  const [mappings, setMappings] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [loading, setLoading] = useState(true);

  // modal state
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [leaderDept, setLeaderDept] = useState("");
  const [leaderId, setLeaderId] = useState("");
  const [teamName, setTeamName] = useState("");
  const [memberDept, setMemberDept] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);
  const [permKpi, setPermKpi] = useState(true);
  const [permLeave, setPermLeave] = useState(true);
  // Team Lead incentive: memberId -> "senior" | "junior"
  const [levels, setLevels] = useState({});
  const [originalIds, setOriginalIds] = useState([]);

  const load = async () => {
    setLoading(true);
    try {
      const [e, m, s] = await Promise.all([
        axios.get(`${API_BASE}/api/hr/employees`),
        axios.get(`${API_BASE}/api/kpi-leader`, authHeader()),
        axios.get(`${API_BASE}/api/kpi-leader/suggested-leaders`, authHeader()),
      ]);
      const empList = Array.isArray(e.data) ? e.data : (e.data?.data || []);
      setEmployees(
        empList.filter(
          x => ["active", "approved"].includes(x.status) && !x.exitType && !x.accessDeactivated
        )
      );
      setMappings(m.data?.data || []);
      setSuggested(s.data?.data || []);
    } catch (err) {
      alert(err.response?.data?.message || "Load failed");
    }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const departments = useMemo(
    () => [...new Set(employees.map(e => e.department).filter(Boolean))].sort(),
    [employees]
  );

  // memberId -> leader name (for "Already under X")
  const memberOwner = useMemo(() => {
    const map = {};
    mappings.forEach(m => {
      if (m._id === editId) return;
      m.member_ids.forEach(mem => { map[mem._id] = m.leader_id?.name; });
    });
    return map;
  }, [mappings, editId]);

  // a leader can lead more than one team, so leaders who already have a team stay selectable
  const leaderOptions = employees.filter(e =>
    (!leaderDept || e.department === leaderDept)
  );
  const isTL = e => /(team\s*lead|team\s*leader|\bTL\b)/i.test(e.designation || "");

  const memberList = employees.filter(e =>
    e._id !== leaderId &&
    (!memberDept || e.department === memberDept) &&
    (!search || `${e.name} ${e.email}`.toLowerCase().includes(search.toLowerCase()))
  );
  const selectable = memberList.filter(e => !memberOwner[e._id]);

  const openCreate = (preLeader) => {
    setEditId(null);
    setLeaderId(preLeader?._id || "");
    setLeaderDept(preLeader?.department || "");
    setTeamName("");
    setMemberDept(""); setSearch(""); setSelected([]);
    setPermKpi(true); setPermLeave(true);
    setLevels({}); setOriginalIds([]);
    setOpen(true);
  };
  const openEdit = (m) => {
    setEditId(m._id);
    setLeaderId(m.leader_id._id);
    setLeaderDept(m.leader_id.department || "");
    setTeamName(m.teamName || "");
    setMemberDept(""); setSearch("");
    setSelected(m.member_ids.map(x => x._id));
    setPermKpi(m.permissions?.kpi_view !== false);
    setPermLeave(m.permissions?.leave_approval !== false);
    setLevels(Object.fromEntries((m.member_levels || []).map(l => [String(l.member_id), l.level])));
    setOriginalIds(m.member_ids.map(x => x._id));
    setOpen(true);
  };

  const toggle = id => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const allSelected = selectable.length > 0 && selectable.every(e => selected.includes(e._id));
  const toggleAll = () => {
    const ids = selectable.map(e => e._id);
    setSelected(s => allSelected ? s.filter(x => !ids.includes(x)) : [...new Set([...s, ...ids])]);
  };

  const save = async () => {
    if (!teamName.trim()) return alert("Enter a team name");
    if (!leaderId) return alert("Select a leader");
    if (!selected.length) return alert("Select at least 1 team member");
    if (!permKpi && !permLeave) return alert("Select at least one access (KPI view / Leave approval)");
    const permissions = { kpi_view: permKpi, leave_approval: permLeave };
    // Senior / Junior is compulsory for new team / newly added members (old unmarked ones may stay unmarked)
    const needMark = selected.filter(id => !levels[id] && (!editId || !originalIds.includes(id)));
    if (needMark.length) {
      const names = employees.filter(e => needMark.includes(e._id)).map(e => e.name).slice(0, 3).join(", ");
      return alert(`Mark Senior or Junior for: ${names}${needMark.length > 3 ? ` +${needMark.length - 3} more` : ""}`);
    }
    const member_levels = selected.filter(id => levels[id]).map(id => ({ member_id: id, level: levels[id] }));
    setSaving(true);
    try {
      if (editId) {
        await axios.put(`${API_BASE}/api/kpi-leader/${editId}`, { teamName: teamName.trim(), member_ids: selected, permissions, member_levels }, authHeader());
      } else {
        await axios.post(`${API_BASE}/api/kpi-leader`, { leader_id: leaderId, teamName: teamName.trim(), member_ids: selected, permissions, member_levels }, authHeader());
      }
      setOpen(false);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || "Save failed");
    }
    setSaving(false);
  };

  const remove = async (m) => {
    if (!window.confirm(`Remove ${m.leader_id?.name}'s team? Leave requests waiting for this Team Lead will be forwarded to HR.`)) return;
    try {
      await axios.delete(`${API_BASE}/api/kpi-leader/${m._id}`, authHeader());
      load();
    } catch (err) { alert(err.response?.data?.message || "Failed"); }
  };

  return (
    <div className="tl-page" style={S.page}>
      <style>{`
        /* MOBILE: table -> one labelled card per team leader.
           Before: 6 columns were forced into a sideways-scrolling box, so
           Members / Access / Action were hidden off the right edge. */
        @media (max-width: 768px) {
          .tl-page { padding: 4px !important; }
          .tl-header { flex-direction: column !important; align-items: stretch !important; gap: 12px; }
          .tl-add-btn { width: 100%; padding: 12px 16px !important; }
          .tl-card { padding: 0 !important; background: transparent !important; border: none !important; }
          .tl-scroll { overflow: visible !important; }
          .tl-table, .tl-table tbody { display: block; width: 100%; }
          .tl-table thead { display: none; }
          .tl-table tbody tr {
            display: grid; grid-template-columns: 1fr 1fr; gap: 12px 14px;
            padding: 14px; margin-bottom: 12px; background: #fff;
            border: 1px solid #e5e7eb; border-radius: 14px;
            box-shadow: 0 1px 3px rgba(15,23,42,0.05);
          }
          .tl-table td { display: block; padding: 0 !important; border-top: none !important; min-width: 0; overflow-wrap: anywhere; }
          .tl-table td::before {
            content: attr(data-label); display: block; margin-bottom: 4px;
            font-size: 10px; font-weight: 700; color: #94a3b8;
            text-transform: uppercase; letter-spacing: 0.6px;
          }
          .tl-table td[data-label="Leader"]::before,
          .tl-table td[data-label="Action"]::before { display: none; }
          .tl-table td[data-label="Leader"],
          .tl-table td[data-label="Members"],
          .tl-table td[data-label="Access"],
          .tl-table td[data-label="Action"] { grid-column: 1 / -1; }
          .tl-table td[data-label="Action"] { display: flex; gap: 8px; }
          .tl-table td[data-label="Action"] button { flex: 1; padding: 10px 12px !important; }
        }
      `}</style>
      <div className="tl-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0 }}>Team Leaders &amp; Members</h2>
          <p style={{ margin: "4px 0 0", color: "#6b7280" }}>
            Assign team members to a team leader (from any department) and choose what the leader can access: KPI view and Leave approval.
          </p>
        </div>
        <button className="tl-add-btn" style={S.btn} onClick={() => openCreate(null)}>+ Add Team Leader</button>
      </div>

      {suggested.length > 0 && (
        <div style={{ ...S.card, background: "#fffbeb", borderColor: "#fde68a" }}>
          <b>Team leaders without a team: {suggested.length}</b>
          <div style={{ marginTop: 8 }}>
            {suggested.map(s => (
              <button key={s._id} style={{ ...S.btnGhost, margin: 4 }} onClick={() => openCreate(s)}>
                {s.name} <span style={{ color: "#6b7280" }}>· {s.department}</span> →
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="tl-card" style={S.card}>
        {loading ? "Loading..." : mappings.length === 0 ? (
          <div style={{ color: "#6b7280" }}>No leader teams yet.</div>
        ) : (
          <div className="tl-scroll" style={{ overflowX: "auto" }}>
            <table className="tl-table" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={S.th}>Leader</th><th style={S.th}>Department</th>
                  <th style={S.th}>Team</th><th style={S.th}>Members</th><th style={S.th}>Access</th><th style={S.th}>Action</th>
                </tr>
              </thead>
              <tbody>
                {mappings.map(m => (
                  <tr key={m._id}>
                    <td data-label="Leader" style={S.td}><b>{m.leader_id?.name}</b><div style={{ color: "#6b7280", fontSize: 12 }}>{m.leader_id?.designation}</div><ActionedBy id={m._id} /></td>
                    <td data-label="Department" style={S.td}>{m.leader_id?.department}</td>
                    <td data-label="Team" style={S.td}>
                      {m.teamName ? <b>{m.teamName}</b> : <span style={{ color: "#9ca3af", fontStyle: "italic" }}>Not named</span>}
                      <div style={{ color: "#6b7280", fontSize: 12 }}>{m.member_ids.length} member{m.member_ids.length === 1 ? "" : "s"}</div>
                    </td>
                    <td data-label="Members" style={S.td}>{m.member_ids.map(x => {
                      const lv = (m.member_levels || []).find(l => String(l.member_id) === String(x._id))?.level;
                      return (
                        <span key={x._id} style={S.chip}>
                          {x.name}
                          <b style={{ marginLeft: 6, fontSize: 10, color: lv === "senior" ? "#047857" : lv === "junior" ? "#b45309" : "#9ca3af" }}>
                            {lv === "senior" ? "SR" : lv === "junior" ? "JR" : "unmarked"}
                          </b>
                        </span>
                      );
                    })}</td>
                    <td data-label="Access" style={S.td}>
                      {m.permissions?.kpi_view !== false && <span style={{ ...S.chip, background: "#ecfdf5", color: "#047857" }}>KPI view</span>}
                      {m.permissions?.leave_approval !== false && <span style={{ ...S.chip, background: "#eff6ff", color: "#1d4ed8" }}>Leave approval</span>}
                    </td>
                    <td data-label="Action" style={S.td}>
                      <button style={S.btnGhost} onClick={() => openEdit(m)}>Edit</button>{" "}
                      <button style={{ ...S.btnGhost, color: "#dc2626" }} onClick={() => remove(m)}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {open && (
        <div style={S.overlay} onClick={() => setOpen(false)}>
          <div style={S.modal} onClick={e => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>{editId ? "Edit Team" : "Add Team Leader"}</h3>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", marginBottom: 4 }}>Team Name <span style={{ color: "#dc2626" }}>*</span></label>
              <input
                style={S.input}
                placeholder="e.g. Sales Team A"
                maxLength={60}
                value={teamName}
                onChange={e => setTeamName(e.target.value)}
                autoFocus
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              <div>
                <label>1. Department</label>
                <select style={S.input} value={leaderDept} disabled={!!editId}
                  onChange={e => { setLeaderDept(e.target.value); setLeaderId(""); }}>
                  <option value="">All departments</option>
                  {departments.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label>2. Leader</label>
                <select style={S.input} value={leaderId} disabled={!!editId}
                  onChange={e => { setLeaderId(e.target.value); setSelected(s => s.filter(x => x !== e.target.value)); }}>
                  <option value="">Select leader</option>
                  {[...leaderOptions].sort((a, b) => isTL(b) - isTL(a)).map(e => (
                    <option key={e._id} value={e._id}>{isTL(e) ? "★ TL · " : ""}{e.name} ({e.department})</option>
                  ))}
                </select>
              </div>
            </div>

            <label>3. Team members (cross-department allowed)</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, margin: "6px 0 10px" }}>
              <select style={S.input} value={memberDept} onChange={e => setMemberDept(e.target.value)}>
                <option value="">All departments</option>
                {departments.map(d => <option key={d}>{d}</option>)}
              </select>
              <input style={S.input} placeholder="Search name / email" value={search} onChange={e => setSearch(e.target.value)} />
            </div>

            <label style={{ display: "block", marginBottom: 6 }}>
              <input type="checkbox" checked={allSelected} onChange={toggleAll} /> Select all ({selectable.length})
            </label>

            <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, maxHeight: 280, overflowY: "auto" }}>
              {memberList.map(e => {
                const owner = memberOwner[e._id];
                return (
                  <label key={e._id} style={{
                    display: "flex", gap: 10, padding: "8px 12px", borderBottom: "1px solid #f1f5f9",
                    opacity: owner ? 0.45 : 1, cursor: owner ? "not-allowed" : "pointer",
                  }}>
                    <input type="checkbox" disabled={!!owner} checked={selected.includes(e._id)} onChange={() => toggle(e._id)} />
                    <span style={{ flex: 1 }}>{e.name} <span style={{ color: "#6b7280", fontSize: 12 }}>· {e.department} · {e.designation}</span></span>
                    {owner && <span style={{ fontSize: 12, color: "#b45309" }}>Already under {owner}</span>}
                    {!owner && selected.includes(e._id) && (
                      <select
                        value={levels[e._id] || ""}
                        onClick={ev => ev.stopPropagation()}
                        onChange={ev => setLevels(l => ({ ...l, [e._id]: ev.target.value }))}
                        style={{
                          padding: "4px 8px", borderRadius: 8, fontSize: 12,
                          border: `1px solid ${levels[e._id] ? "#d1d5db" : "#f59e0b"}`
                        }}>
                        <option value="">Senior / Junior?</option>
                        <option value="senior">Senior</option>
                        <option value="junior">Junior</option>
                      </select>
                    )}
                  </label>
                );
              })}
              {memberList.length === 0 && <div style={{ padding: 16, color: "#6b7280" }}>No employees</div>}
            </div>

            <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <span style={{ color: "#6b7280" }}>Set all selected as:</span>
              <select style={{ ...S.input, width: "auto", padding: "4px 8px" }} value=""
                onChange={ev => { const v = ev.target.value; if (v) setLevels(l => ({ ...l, ...Object.fromEntries(selected.map(id => [id, v])) })); }}>
                <option value="">Choose…</option>
                <option value="senior">Senior</option>
                <option value="junior">Junior</option>
              </select>
              <span style={{ color: "#6b7280", fontSize: 12 }}>(Team Lead incentive: Senior / Junior of each member. Unmarked members earn nothing.)</span>
            </div>

            <div style={{ marginTop: 16, padding: 12, border: "1px solid #e5e7eb", borderRadius: 10, background: "#f9fafb" }}>
              <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>4. Leader access for this team</label>
              <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4, cursor: "pointer" }}>
                <input type="checkbox" checked={permKpi} onChange={e => setPermKpi(e.target.checked)} />
                KPI view <span style={{ color: "#6b7280", fontSize: 12 }}>(My Team KPI - view only)</span>
              </label>
              <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
                <input type="checkbox" checked={permLeave} onChange={e => setPermLeave(e.target.checked)} />
                Leave approval <span style={{ color: "#6b7280", fontSize: 12 }}>(member leave goes to leader first, then HR)</span>
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16 }}>
              <span style={{ color: "#6b7280" }}>{selected.length} selected</span>
              <div>
                <button style={S.btnGhost} onClick={() => setOpen(false)}>Cancel</button>{" "}
                <button style={S.btn} disabled={saving} onClick={save}>{saving ? "Saving..." : "Save"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}