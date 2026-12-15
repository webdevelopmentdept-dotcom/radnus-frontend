import React, { useState, useEffect } from "react";
import { Eye, Download, X } from "lucide-react";
import { API, adminHeaders, fmtDate, downloadFile } from "../admission/admissionShared";

const CSS = `
.adx-root{--border:#E4E7EE;--text:#101828;--muted:#64748B;--bg:#F6F7FB;--primary:#2A3EB1;font-family:"Inter","Segoe UI",system-ui,sans-serif;color:var(--text)}
.adx-card{background:#fff;border:1px solid var(--border);border-radius:14px;box-shadow:0 1px 2px rgba(16,24,40,.06)}
.adx-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:18px}
.adx-stat{padding:16px}
.adx-stat b{display:block;font-size:26px}
.adx-stat span{font-size:12px;color:var(--muted);text-transform:uppercase;font-weight:700}
.adx-chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.adx-chip{font-size:12px;font-weight:600;background:#fff;border:1px solid var(--border);border-radius:20px;padding:5px 13px;cursor:pointer}
.adx-chip.on{background:var(--primary);color:#fff;border-color:var(--primary)}
.adx-filters{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px}
.adx-filters input{padding:9px 12px;border:1px solid var(--border);border-radius:8px;font-size:14px;background:#fff;min-width:170px}
.adx-btn{border:none;border-radius:8px;padding:9px 16px;font-weight:600;font-size:14px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.adx-btn.primary{background:var(--primary);color:#fff}
.adx-btn.ghost{background:#fff;border:1px solid var(--border);color:var(--text)}
.adx-btn.sm{padding:6px 11px;font-size:12.5px}
.adx-btn:disabled{opacity:.6;cursor:not-allowed}
.adx-alert{padding:10px 14px;border-radius:8px;margin-bottom:14px;font-size:14px;background:#FEF2F2;color:#B42318}

.adx-wrap{overflow-x:auto}
.adx-table{width:100%;border-collapse:collapse;font-size:14px;min-width:960px}
.adx-table th{background:var(--bg);font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);text-align:left;padding:12px 14px;border-bottom:1px solid var(--border);white-space:nowrap}
.adx-table td{padding:12px 14px;border-bottom:1px solid var(--border);vertical-align:middle}
.adx-table tbody tr:last-child td{border-bottom:none}
.adx-table tbody tr:hover{background:var(--bg)}
.adx-badge{font-size:11px;font-weight:700;color:var(--primary);background:#EEF1FD;padding:3px 9px;border-radius:20px;white-space:nowrap}
.adx-cust{display:flex;align-items:center;gap:10px}
.adx-avatar{width:38px;height:38px;border-radius:50%;object-fit:cover;border:1px solid var(--border);flex-shrink:0}
.adx-actions{display:flex;gap:6px;flex-wrap:nowrap}
.adx-empty{text-align:center;color:var(--muted);padding:28px}

.adx-overlay{position:fixed;inset:0;background:rgba(16,24,40,.55);z-index:2000;display:flex;align-items:center;justify-content:center;padding:16px}
.adx-modal{background:#fff;border-radius:16px;max-width:760px;width:100%;max-height:90vh;overflow:auto;padding:22px;position:relative}
.adx-close{position:absolute;top:12px;right:14px;border:none;background:#F2F4F7;border-radius:50%;width:32px;height:32px;cursor:pointer;display:flex;align-items:center;justify-content:center}
.adx-vgrid{display:grid;grid-template-columns:150px 1fr;gap:18px}
.adx-vphoto{width:150px;height:185px;object-fit:cover;border-radius:10px;border:1px solid var(--border)}
.adx-vrow{display:flex;gap:10px;padding:7px 0;border-bottom:1px dashed var(--border);font-size:14px}
.adx-vrow span:first-child{color:var(--muted);min-width:110px;font-weight:600}
.adx-vdoc{max-width:100%;max-height:320px;border-radius:10px;border:1px solid var(--border);margin-top:8px}
@media(max-width:640px){.adx-vgrid{grid-template-columns:1fr}}
`;

function ViewModal({ e, onClose }) {
  const rows = [
    ["Application No", e.applicationNo],
    ["Date", fmtDate(e.enrollmentDate)],
    ["Customer Name", e.customerName],
    ["Shop Name", e.shopName],
    ["Contact", e.contactNo],
    ["Email", e.email || "—"],
    ["Aadhaar No", e.aadhaarNo],
    ["Address", e.address],
    ["District", e.district],
    ["State", e.state],
    ["Pincode", e.pincode],
    ["Enrolled by", e.staffName],
  ];
  const aadhaarUrl = e.documents?.aadhaar?.url || "";
  const isPdf = /\.pdf($|\?)/i.test(aadhaarUrl);

  return (
    <div className="adx-overlay" onClick={onClose}>
      <div className="adx-modal" onClick={(ev) => ev.stopPropagation()}>
        <button className="adx-close" onClick={onClose}><X size={16} /></button>
        <h5 style={{ fontWeight: 700, marginBottom: 14 }}>Distributor Details</h5>

        <div className="adx-vgrid">
          <div>
            {e.documents?.photo?.url
              ? <img className="adx-vphoto" src={e.documents.photo.url} alt="Photo" />
              : <div style={{ color: "var(--muted)", fontSize: 13 }}>No photo</div>}
          </div>
          <div>
            {rows.map(([k, v]) => (
              <div className="adx-vrow" key={k}><span>{k}</span><span>{v || "—"}</span></div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>Aadhaar Document</div>
          {!aadhaarUrl && <div style={{ color: "var(--muted)", fontSize: 13 }}>Not uploaded</div>}
          {aadhaarUrl && !isPdf && <img className="adx-vdoc" src={aadhaarUrl} alt="Aadhaar" />}
          {aadhaarUrl && (
            <div style={{ marginTop: 8 }}>
              <a href={aadhaarUrl} target="_blank" rel="noreferrer">Open in new tab</a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminDistributor() {
  const [filters, setFilters] = useState({ search: "", from: "", to: "", staffId: "" });
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [staffOpts, setStaffOpts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const set = (k, v) => setFilters((p) => ({ ...p, [k]: v }));

  const qs = () => {
    const p = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && p.append(k, v));
    return p.toString();
  };

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/admin-distributor/report?${qs()}`, { headers: adminHeaders() });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Failed to load");
      setData(json.data || []);
      setSummary(json.summary);
      if (!filters.staffId) setStaffOpts(json.summary?.byEmployee || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [filters]);

  const exportXlsx = async () => {
    setExporting(true);
    try {
      await downloadFile(
        `${API}/api/admin-distributor/export?${qs()}`,
        `distributors-${new Date().toISOString().slice(0, 10)}.xlsx`,
        adminHeaders()
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setExporting(false);
    }
  };

  const downloadPdf = async (e) => {
    setBusyId(e._id);
    try {
      await downloadFile(`${API}/api/distributor/${e._id}/pdf`, `${e.applicationNo}.pdf`, adminHeaders());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="adx-root">
      <style>{CSS}</style>
      <h4 style={{ fontWeight: 700, marginBottom: 14 }}>Distributor Enrollments</h4>

      {error && <div className="adx-alert">{error}</div>}

      {summary && (
        <div className="adx-stats">
          <div className="adx-card adx-stat"><b>{summary.total}</b><span>Total</span></div>
          <div className="adx-card adx-stat"><b>{summary.today}</b><span>Today</span></div>
          <div className="adx-card adx-stat"><b>{summary.thisMonth}</b><span>This month</span></div>
        </div>
      )}

      {staffOpts.length > 0 && (
        <div className="adx-chips">
          <button className={`adx-chip ${!filters.staffId ? "on" : ""}`} onClick={() => set("staffId", "")}>All employees</button>
          {staffOpts.map((s) => (
            <button key={s.staffId} className={`adx-chip ${filters.staffId === s.staffId ? "on" : ""}`} onClick={() => set("staffId", s.staffId)}>
              {s.name} · {s.count}
            </button>
          ))}
        </div>
      )}

      <div className="adx-filters">
        <input placeholder="Search name / mobile / shop / app no" value={filters.search} onChange={(e) => set("search", e.target.value)} />
        <input type="date" value={filters.from} onChange={(e) => set("from", e.target.value)} />
        <input type="date" value={filters.to} onChange={(e) => set("to", e.target.value)} />
        <button className="adx-btn ghost" onClick={exportXlsx} disabled={exporting}>
          <Download size={15} /> {exporting ? "Exporting..." : "Excel"}
        </button>
      </div>

      <div className="adx-card adx-wrap">
        <table className="adx-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Application No</th>
              <th>Customer</th>
              <th>Shop</th>
              <th>Contact</th>
              <th>District</th>
              <th>Enrolled By</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.map((e, i) => (
              <tr key={e._id}>
                <td>{i + 1}</td>
                <td><span className="adx-badge">{e.applicationNo}</span></td>
                <td>
                  <div className="adx-cust">
                    {e.documents?.photo?.url && <img className="adx-avatar" src={e.documents.photo.url} alt="" />}
                    <b>{e.customerName}</b>
                  </div>
                </td>
                <td>{e.shopName}</td>
                <td>{e.contactNo}</td>
                <td>{e.district}</td>
                <td>{e.staffName}</td>
                <td style={{ whiteSpace: "nowrap" }}>{fmtDate(e.enrollmentDate)}</td>
                <td>
                  <div className="adx-actions">
                    <button className="adx-btn ghost sm" onClick={() => setViewing(e)}><Eye size={14} /> View</button>
                    <button className="adx-btn primary sm" disabled={busyId === e._id} onClick={() => downloadPdf(e)}>
                      <Download size={14} /> {busyId === e._id ? "..." : "PDF"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {loading && data.length === 0 && <tr><td colSpan={9} className="adx-empty">Loading…</td></tr>}
            {!loading && data.length === 0 && <tr><td colSpan={9} className="adx-empty">No enrollments found.</td></tr>}
          </tbody>
        </table>
      </div>

      {viewing && <ViewModal e={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}