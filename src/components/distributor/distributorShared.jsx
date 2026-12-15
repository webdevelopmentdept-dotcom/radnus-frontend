import React, { useState, useEffect } from "react";
import { Download, MessageCircle, Pencil, Eye } from "lucide-react";
import { API, fmtDate, maskAadhaar, downloadFile } from "../admission/admissionShared";

export const DST_CSS = `
.dst-root{--bg:#F6F7FB;--border:#E4E7EE;--text:#101828;--muted:#64748B;--primary:#2A3EB1;font-family:"Inter","Segoe UI",system-ui,sans-serif;color:var(--text)}
.dst-card{background:#fff;border:1px solid var(--border);border-radius:14px;padding:16px;box-shadow:0 1px 2px rgba(16,24,40,.06)}
.dst-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px}
.dst-form{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}
.dst-full{grid-column:1/-1}
.dst-form label{font-size:12px;font-weight:600;color:var(--muted);display:block;margin-bottom:4px}
.dst-form input,.dst-form textarea,.dst-form select{width:100%;padding:9px 12px;border:1px solid var(--border);border-radius:8px;font-size:14px;background:#fff}
.dst-filters{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px}
.dst-filters input,.dst-filters select{padding:9px 12px;border:1px solid var(--border);border-radius:8px;font-size:14px;background:#fff;min-width:170px}
.dst-btn{border:none;border-radius:8px;padding:9px 16px;font-weight:600;font-size:14px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.dst-btn.primary{background:var(--primary);color:#fff}
.dst-btn.ghost{background:#fff;border:1px solid var(--border);color:var(--text)}
.dst-btn.wa{background:#25D366;color:#fff}
.dst-btn:disabled{opacity:.6;cursor:not-allowed}
.dst-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:18px}
.dst-stat b{display:block;font-size:26px}
.dst-stat span{font-size:12px;color:var(--muted);text-transform:uppercase;font-weight:700}
.dst-badge{font-size:11px;font-weight:700;color:var(--primary);background:#EEF1FD;padding:3px 9px;border-radius:20px}
.dst-chip{font-size:12px;font-weight:600;background:#fff;border:1px solid var(--border);border-radius:20px;padding:4px 12px;cursor:pointer}
.dst-chip.on{background:var(--primary);color:#fff;border-color:var(--primary)}
.dst-row{display:flex;gap:6px;font-size:13px;margin-top:4px}
.dst-row span:first-child{color:var(--muted);min-width:76px}
.dst-photo{width:64px;height:78px;object-fit:cover;border-radius:8px;border:1px solid var(--border)}
.dst-alert{padding:10px 14px;border-radius:8px;margin-bottom:14px;font-size:14px}
.dst-alert.err{background:#FEF2F2;color:#B42318}
.dst-alert.ok{background:#ECFDF3;color:#067647}
.dst-tabs{display:flex;gap:8px;margin-bottom:16px}
.dst-overlay{position:fixed;inset:0;background:rgba(16,24,40,.55);z-index:2000;display:flex;align-items:center;justify-content:center;padding:16px}
.dst-modal{background:#fff;border-radius:16px;max-width:760px;width:100%;max-height:90vh;overflow:auto;padding:22px;position:relative}
.dst-close{position:absolute;top:12px;right:14px;border:none;background:#F2F4F7;border-radius:50%;width:32px;height:32px;cursor:pointer;font-size:15px}
.dst-vgrid{display:grid;grid-template-columns:150px 1fr;gap:18px}
.dst-vphoto{width:150px;height:185px;object-fit:cover;border-radius:10px;border:1px solid var(--border)}
.dst-vrow{display:flex;gap:10px;padding:7px 0;border-bottom:1px dashed var(--border);font-size:14px}
.dst-vrow span:first-child{color:var(--muted);min-width:110px;font-weight:600}
.dst-vdoc{max-width:100%;max-height:320px;border-radius:10px;border:1px solid var(--border);margin-top:8px}
@media(max-width:640px){.dst-form{grid-template-columns:1fr}.dst-vgrid{grid-template-columns:1fr}}
`;

export function EnrollmentCard({ e, headers, canShare, onEdit, onView, showBda }) {
  const [busy, setBusy] = useState(false);

  const pdf = async () => {
    setBusy(true);
    try {
      await downloadFile(`${API}/api/distributor/${e._id}/pdf`, `${e.applicationNo}.pdf`, headers());
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  };

  const share = () => {
    const msg = encodeURIComponent(
      `Hi ${e.customerName}, your Radnus Distributor Enrollment (${e.applicationNo}) is completed. Please find the enrollment form attached.`
    );
    window.open(`https://wa.me/91${e.contactNo}?text=${msg}`, "_blank");
  };

  return (
    <div className="dst-card">
      <div style={{ display: "flex", gap: 12 }}>
        {e.documents?.photo?.url && <img className="dst-photo" src={e.documents.photo.url} alt="" />}
        <div style={{ flex: 1, minWidth: 0 }}>
          <span className="dst-badge">{e.applicationNo}</span>
          <div style={{ fontWeight: 700, fontSize: 16, marginTop: 6 }}>{e.customerName}</div>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>{e.shopName}</div>
        </div>
      </div>

      <div style={{ marginTop: 8 }}>
        <div className="dst-row"><span>Contact</span><span>{e.contactNo}</span></div>
        {e.email && <div className="dst-row"><span>Email</span><span>{e.email}</span></div>}
        <div className="dst-row"><span>Aadhaar</span><span>{maskAadhaar(e.aadhaarNo)}</span></div>
        <div className="dst-row"><span>Address</span><span>{e.address}, {e.district}, {e.state} - {e.pincode}</span></div>
        <div className="dst-row"><span>Date</span><span>{fmtDate(e.enrollmentDate)}</span></div>
        {showBda && <div className="dst-row"><span>Enrolled by</span><span>{e.staffName}</span></div>}
        {e.documents?.aadhaar?.url && (
          <div className="dst-row"><span>Aadhaar doc</span><a href={e.documents.aadhaar.url} target="_blank" rel="noreferrer">View</a></div>
        )}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button className="dst-btn primary" disabled={busy} onClick={pdf}><Download size={15} /> {busy ? "..." : "PDF"}</button>
        {canShare && <button className="dst-btn wa" onClick={share}><MessageCircle size={15} /> WhatsApp</button>}
        {onEdit && <button className="dst-btn ghost" onClick={() => onEdit(e)}><Pencil size={15} /> Edit</button>}
        {onView && <button className="dst-btn ghost" onClick={() => onView(e)}><Eye size={15} /> View</button>}
      </div>
    </div>
  );
}

// Admin-only popup: full details + photo + Aadhaar document
export function EnrollmentViewModal({ e, onClose }) {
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
    <div className="dst-overlay" onClick={onClose}>
      <div className="dst-modal" onClick={(ev) => ev.stopPropagation()}>
        <button className="dst-close" onClick={onClose}>✕</button>
        <h5 style={{ fontWeight: 700, marginBottom: 14 }}>Distributor Details</h5>

        <div className="dst-vgrid">
          <div>
            {e.documents?.photo?.url
              ? <img className="dst-vphoto" src={e.documents.photo.url} alt="Photo" />
              : <div style={{ color: "var(--muted)", fontSize: 13 }}>No photo</div>}
          </div>
          <div>
            {rows.map(([k, v]) => (
              <div className="dst-vrow" key={k}><span>{k}</span><span>{v || "—"}</span></div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>Aadhaar Document</div>
          {!aadhaarUrl && <div style={{ color: "var(--muted)", fontSize: 13 }}>Not uploaded</div>}
          {aadhaarUrl && !isPdf && <img className="dst-vdoc" src={aadhaarUrl} alt="Aadhaar" />}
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

// Used by BOTH the employee report page and the admin page
// enableView = true → shows the "View" button (admin only)
export function ReportView({ listUrl, exportUrl, headers, enableView }) {
  const [filters, setFilters] = useState({ search: "", from: "", to: "", staffId: "" });
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [staffOpts, setStaffOpts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [error, setError] = useState("");

  const qs = () => {
    const p = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && p.append(k, v));
    return p.toString();
  };

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${listUrl}?${qs()}`, { headers: headers() });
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
      await downloadFile(`${exportUrl}?${qs()}`, `distributors-${new Date().toISOString().slice(0, 10)}.xlsx`, headers());
    } catch (e) {
      setError(e.message);
    } finally {
      setExporting(false);
    }
  };

  const set = (k, v) => setFilters((p) => ({ ...p, [k]: v }));

  return (
    <>
      {error && <div className="dst-alert err">{error}</div>}

      {summary && (
        <div className="dst-stats">
          <div className="dst-card dst-stat"><b>{summary.total}</b><span>Total</span></div>
          <div className="dst-card dst-stat"><b>{summary.today}</b><span>Today</span></div>
          <div className="dst-card dst-stat"><b>{summary.thisMonth}</b><span>This month</span></div>
        </div>
      )}

      {staffOpts.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
          <button className={`dst-chip ${!filters.staffId ? "on" : ""}`} onClick={() => set("staffId", "")}>All employees</button>
          {staffOpts.map((s) => (
            <button key={s.staffId} className={`dst-chip ${filters.staffId === s.staffId ? "on" : ""}`} onClick={() => set("staffId", s.staffId)}>
              {s.name} · {s.count}
            </button>
          ))}
        </div>
      )}

      <div className="dst-filters">
        <input placeholder="Search name / mobile / shop / app no" value={filters.search} onChange={(e) => set("search", e.target.value)} />
        <input type="date" value={filters.from} onChange={(e) => set("from", e.target.value)} />
        <input type="date" value={filters.to} onChange={(e) => set("to", e.target.value)} />
        <button className="dst-btn ghost" onClick={exportXlsx} disabled={exporting}><Download size={15} /> {exporting ? "Exporting..." : "Excel"}</button>
      </div>

      {loading && data.length === 0 && <div style={{ color: "var(--muted)" }}>Loading…</div>}
      <div className="dst-grid">
        {data.map((e) => (
          <EnrollmentCard key={e._id} e={e} headers={headers} showBda onView={enableView ? setViewing : undefined} />
        ))}
      </div>
      {!loading && data.length === 0 && <div style={{ color: "var(--muted)" }}>No enrollments found.</div>}

      {viewing && <EnrollmentViewModal e={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}