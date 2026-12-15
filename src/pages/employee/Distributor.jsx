import React, { useState, useEffect } from "react";
import { Eye, Download, MessageCircle, Pencil } from "lucide-react";
import EmployeeLayout from "./EmployeeLayout";
import { API, empHeaders, fmtDate, downloadFile } from "../../components/admission/admissionShared";
import { DST_CSS, EnrollmentViewModal } from "../../components/distributor/distributorShared";
import tnDistrictData from "../../components/radnusconnect/TnDistrictData";

const BLANK = {
  customerName: "", contactNo: "", email: "", shopName: "",
  address: "", district: "", state: "Tamil Nadu", pincode: "", aadhaarNo: "",
};
const digits = (v, max) => String(v).replace(/\D/g, "").slice(0, max);

const STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
];
const TN_DISTRICTS = Object.keys(tnDistrictData).filter((d) => d !== "Pondicherry").sort();
const PUDUCHERRY_DISTRICTS = ["Puducherry", "Karaikal", "Mahe", "Yanam"];

// Districts for the chosen state (empty list → plain text box).
// Keeps an old/custom value visible when editing.
const districtOptions = (state, current) => {
  const list = state === "Tamil Nadu" ? TN_DISTRICTS : state === "Puducherry" ? PUDUCHERRY_DISTRICTS : [];
  return current && list.length && !list.includes(current) ? [current, ...list] : list;
};

const LIST_CSS = `
.dst-tablewrap{padding:0;overflow-x:auto}
.dst-table{width:100%;border-collapse:collapse;font-size:14px;min-width:980px}
.dst-table th{background:#F6F7FB;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#64748B;text-align:left;padding:12px 14px;border-bottom:1px solid #E4E7EE;white-space:nowrap}
.dst-table td{padding:12px 14px;border-bottom:1px solid #E4E7EE;vertical-align:middle}
.dst-table tbody tr:last-child td{border-bottom:none}
.dst-table tbody tr:hover{background:#F6F7FB}
.dst-avatar{width:38px;height:38px;border-radius:50%;object-fit:cover;border:1px solid #E4E7EE;flex-shrink:0}
.dst-cust{display:flex;align-items:center;gap:10px}
.dst-btn.sm{padding:6px 10px;font-size:12.5px}
.dst-actions{display:flex;gap:6px;flex-wrap:nowrap}
.dst-success{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
`;

export default function Distributor() {
  const [tab, setTab] = useState("new");
  const [form, setForm] = useState(BLANK);
  const [photo, setPhoto] = useState(null);
  const [aadhaar, setAadhaar] = useState(null);
  const [editing, setEditing] = useState(null);
  const [list, setList] = useState([]);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [created, setCreated] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const loadMine = async () => {
    try {
      const p = new URLSearchParams();
      if (search) p.append("search", search);
      const res = await fetch(`${API}/api/distributor/my?${p}`, { headers: empHeaders() });
      const json = await res.json();
      if (json.success) setList(json.data || []);
    } catch (e) { console.error("LOAD DISTRIBUTORS", e); }
  };

  useEffect(() => {
    if (tab !== "list") return;
    const t = setTimeout(loadMine, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [tab, search]);

  const reset = () => { setForm(BLANK); setPhoto(null); setAadhaar(null); setEditing(null); };

  const startEdit = (e) => {
    setForm({
      customerName: e.customerName || "", contactNo: e.contactNo || "", email: e.email || "",
      shopName: e.shopName || "", address: e.address || "", district: e.district || "",
      state: e.state || "Tamil Nadu", pincode: e.pincode || "", aadhaarNo: e.aadhaarNo || "",
    });
    setPhoto(null); setAadhaar(null); setEditing(e._id); setCreated(null);
    setMsg({ type: "", text: "" });
    setViewing(null);
    setTab("new");
    window.scrollTo(0, 0);
  };

  const downloadPdf = async (e) => {
    setBusyId(e._id);
    try {
      await downloadFile(`${API}/api/distributor/${e._id}/pdf`, `${e.applicationNo}.pdf`, empHeaders());
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const whatsapp = (e) => {
    const text = encodeURIComponent(
      `Hi ${e.customerName}, your Radnus Distributor Enrollment (${e.applicationNo}) is completed. Please find the enrollment form attached.`
    );
    window.open(`https://wa.me/91${e.contactNo}?text=${text}`, "_blank");
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setMsg({ type: "", text: "" });
    if (!editing && (!photo || !aadhaar)) return setMsg({ type: "err", text: "Upload the photo and the Aadhaar document" });

    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (photo) fd.append("photo", photo);
      if (aadhaar) fd.append("aadhaar", aadhaar);

      const res = await fetch(editing ? `${API}/api/distributor/${editing}` : `${API}/api/distributor/create`, {
        method: editing ? "PUT" : "POST",
        headers: empHeaders(), // no Content-Type — browser sets the multipart boundary
        body: fd,
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Failed");

      setCreated(json.data);
      setMsg({ type: "ok", text: editing ? "Updated successfully" : `Enrolled! Application No: ${json.data.applicationNo}` });
      reset();
      window.scrollTo(0, 0);
    } catch (e) {
      setMsg({ type: "err", text: e.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <EmployeeLayout>
      <div className="dst-root container-fluid px-4 py-4">
        <style>{DST_CSS}</style>
        <style>{LIST_CSS}</style>
        <h4 style={{ fontWeight: 700, marginBottom: 14 }}>Distributor Enrollment</h4>

        <div className="dst-tabs">
          <button className={`dst-btn ${tab === "new" ? "primary" : "ghost"}`} onClick={() => setTab("new")}>{editing ? "Edit Enrollment" : "New Enrollment"}</button>
          <button className={`dst-btn ${tab === "list" ? "primary" : "ghost"}`} onClick={() => setTab("list")}>My Enrollments</button>
        </div>

        {msg.text && <div className={`dst-alert ${msg.type}`}>{msg.text}</div>}

        {/* ───────── NEW / EDIT FORM ───────── */}
        {tab === "new" && (
          <>
            {created && (
              <div className="dst-card dst-success" style={{ marginBottom: 18 }}>
                <div>
                  <span className="dst-badge">{created.applicationNo}</span>
                  <div style={{ fontWeight: 700, marginTop: 4 }}>{created.customerName}</div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="dst-btn primary" disabled={busyId === created._id} onClick={() => downloadPdf(created)}>
                    <Download size={15} /> PDF
                  </button>
                  <button className="dst-btn wa" onClick={() => whatsapp(created)}>
                    <MessageCircle size={15} /> WhatsApp
                  </button>
                </div>
              </div>
            )}

            <form className="dst-card dst-form" onSubmit={submit}>
              <div>
                <label>Customer Name *</label>
                <input value={form.customerName} onChange={(e) => set("customerName", e.target.value)} required />
              </div>
              <div>
                <label>Contact No *</label>
                <input value={form.contactNo} inputMode="numeric" onChange={(e) => set("contactNo", digits(e.target.value, 10))} placeholder="10 digits" required />
              </div>
              <div>
                <label>Shop Name *</label>
                <input value={form.shopName} onChange={(e) => set("shopName", e.target.value)} required />
              </div>
              <div>
                <label>Email (optional)</label>
                <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
              </div>
              <div className="dst-full">
                <label>Address *</label>
                <textarea rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} required />
              </div>
              <div>
                <label>State *</label>
                <select
                  value={form.state}
                  onChange={(e) => setForm((p) => ({ ...p, state: e.target.value, district: "" }))}
                  required
                >
                  {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label>District *</label>
                {districtOptions(form.state, form.district).length > 0 ? (
                  <select value={form.district} onChange={(e) => set("district", e.target.value)} required>
                    <option value="">Select District</option>
                    {districtOptions(form.state, form.district).map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                ) : (
                  <input value={form.district} onChange={(e) => set("district", e.target.value)} placeholder="Enter district" required />
                )}
              </div>
              <div>
                <label>Pincode *</label>
                <input value={form.pincode} inputMode="numeric" onChange={(e) => set("pincode", digits(e.target.value, 6))} placeholder="6 digits" required />
              </div>
              <div>
                <label>Aadhaar No *</label>
                <input value={form.aadhaarNo} inputMode="numeric" onChange={(e) => set("aadhaarNo", digits(e.target.value, 12))} placeholder="12 digits" required />
              </div>
              <div>
                <label>Photo {editing ? "(leave empty to keep old)" : "*"}</label>
                <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0] || null)} />
              </div>
              <div>
                <label>Aadhaar Card {editing ? "(leave empty to keep old)" : "*"}</label>
                <input type="file" accept="image/*,application/pdf" onChange={(e) => setAadhaar(e.target.files[0] || null)} />
              </div>
              <div className="dst-full" style={{ display: "flex", gap: 10 }}>
                <button className="dst-btn primary" disabled={saving}>{saving ? "Saving..." : editing ? "Update" : "Submit & Generate PDF"}</button>
                {editing && <button type="button" className="dst-btn ghost" onClick={() => { reset(); setMsg({ type: "", text: "" }); }}>Cancel</button>}
              </div>
            </form>
          </>
        )}

        {/* ───────── MY ENROLLMENTS (straight list) ───────── */}
        {tab === "list" && (
          <>
            <div className="dst-filters">
              <input placeholder="Search name / mobile / shop / app no" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            <div className="dst-card dst-tablewrap">
              <table className="dst-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Application No</th>
                    <th>Customer</th>
                    <th>Shop</th>
                    <th>Contact</th>
                    <th>District</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((e, i) => (
                    <tr key={e._id}>
                      <td>{i + 1}</td>
                      <td><span className="dst-badge">{e.applicationNo}</span></td>
                      <td>
                        <div className="dst-cust">
                          {e.documents?.photo?.url && <img className="dst-avatar" src={e.documents.photo.url} alt="" />}
                          <b>{e.customerName}</b>
                        </div>
                      </td>
                      <td>{e.shopName}</td>
                      <td>{e.contactNo}</td>
                      <td>{e.district}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{fmtDate(e.enrollmentDate)}</td>
                      <td>
                        <div className="dst-actions">
                          <button className="dst-btn ghost sm" onClick={() => setViewing(e)}><Eye size={14} /> View</button>
                          <button className="dst-btn primary sm" disabled={busyId === e._id} onClick={() => downloadPdf(e)}>
                            <Download size={14} /> {busyId === e._id ? "..." : "PDF"}
                          </button>
                          <button className="dst-btn wa sm" onClick={() => whatsapp(e)}><MessageCircle size={14} /> WhatsApp</button>
                          <button className="dst-btn ghost sm" onClick={() => startEdit(e)}><Pencil size={14} /> Edit</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {list.length === 0 && (
                    <tr><td colSpan={8} style={{ textAlign: "center", color: "var(--muted)", padding: 28 }}>No enrollments yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {viewing && <EnrollmentViewModal e={viewing} onClose={() => setViewing(null)} />}
      </div>
    </EmployeeLayout>
  );
}