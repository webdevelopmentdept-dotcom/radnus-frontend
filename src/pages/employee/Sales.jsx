import React, { useState, useEffect, useMemo, useRef } from "react";
import EmployeeLayout from "./EmployeeLayout";
import { API, empHeaders, ADM_CSS, fmtMoney, fmtDate, PAY_MODES } from "../../components/admission/admissionShared";

const SALES_CSS = `
/* every form row is one grid: equal columns, same height controls, no empty gaps */
.sl-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px 16px; align-items:end; margin-bottom:14px; }
.sl-grid.fit { grid-template-columns:repeat(auto-fit,minmax(210px,1fr)); }
.sl-grid:last-child { margin-bottom:0; }
.sl-grid > * { min-width:0; }
.sl-full { grid-column:1 / -1; }

.sl-root .adm-card { padding:20px; margin-bottom:16px; border-radius:12px; }
.sl-root .adm-card h6 { margin:0 0 16px; font-size:15px; }
.sl-root .adm-field label { margin-bottom:6px; font-size:12.5px; font-weight:600; color:#475467; }
.sl-root .adm-field input:not([type=radio]), .sl-root .adm-field select { height:40px; padding:0 12px; border-radius:8px; font-size:14px; }
.sl-root .adm-field textarea { height:40px; min-height:40px; padding:9px 12px; border-radius:8px; font-size:14px; line-height:20px; resize:vertical; }
.sl-root .adm-btn { height:40px; padding:0 20px; justify-content:center; }
.sl-root .adm-btn.sm { height:36px; padding:0 14px; }

/* radio buttons: one row, same height as an input */
.sl-radios { display:flex; flex-wrap:wrap; align-items:center; gap:8px 28px; min-height:40px; }
.sl-root .sl-radios label { display:inline-flex; align-items:center; gap:8px; margin:0; font-size:14px; font-weight:500; color:var(--text); cursor:pointer; white-space:nowrap; }
.sl-root .sl-radios input { width:16px; height:16px; min-width:16px; padding:0; margin:0; accent-color:var(--primary); }

/* product rows */
.sl-prow { display:grid; grid-template-columns:minmax(0,1fr) 110px 40px; gap:10px; align-items:center; padding:8px 0; border-bottom:1px solid var(--border); }
.sl-prow > * { min-width:0; }
.sl-prow-h { font-size:12.5px; font-weight:600; color:#475467; padding:0 0 6px; border-bottom:none; }
.sl-root .sl-prow input, .sl-root .sl-pick input { width:100%; height:40px; padding:0 12px; border:1px solid var(--border); border-radius:8px; font-size:14px; background:#fff; color:var(--text); }
.sl-root .sl-prow input:focus, .sl-root .sl-pick input:focus { outline:none; border-color:var(--primary); box-shadow:0 0 0 3px var(--primary-soft); }
.sl-root .sl-prow input:disabled, .sl-root .sl-pick input:disabled { background:#F1F3F8; color:var(--muted); }
.sl-x { width:40px; height:40px; border:none; background:none; color:var(--muted); font-size:16px; cursor:pointer; border-radius:8px; }
.sl-x:hover:not(:disabled) { background:var(--danger-soft); color:var(--danger); }
.sl-x:disabled { opacity:.4; cursor:not-allowed; }
.sl-note { color:var(--muted); font-size:13.5px; margin:0 0 12px; }
.sl-btns { display:flex; gap:10px; flex-wrap:wrap; margin-top:14px; }

/* product dropdown */
.sl-pick { position:relative; }
.sl-pop { position:absolute; z-index:30; left:0; right:0; top:100%; margin-top:4px; background:#fff; border:1px solid var(--border);
  border-radius:10px; box-shadow:0 8px 24px rgba(16,24,40,.15); max-height:280px; overflow-y:auto; }
.sl-brand { position:sticky; top:0; background:var(--bg); font-size:11px; font-weight:700; letter-spacing:.05em; color:var(--muted); padding:5px 12px; }
.sl-opt { padding:8px 12px; font-size:13.5px; cursor:pointer; overflow-wrap:anywhere; }
.sl-opt:hover { background:var(--primary-soft); }
.sl-none { padding:12px; font-size:13px; color:var(--muted); }

/* totals */
.sl-sum { margin-left:auto; max-width:340px; border-top:1px solid var(--border); margin-top:16px; padding-top:10px; }
.sl-sum .r { display:flex; justify-content:space-between; padding:5px 0; font-size:14px; }
.sl-sum .r.big { font-size:17px; font-weight:800; }

@media (max-width:900px) { .sl-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media (max-width:560px) {
  .sl-grid { grid-template-columns:minmax(0,1fr); }
  .sl-prow { grid-template-columns:minmax(0,1fr) 84px 40px; gap:8px; }
  .sl-sum { max-width:none; }
  .sl-root .adm-btn { width:100%; } .sl-root .adm-btn.sm { width:auto; }
}
`;

const today = () => new Date().toISOString().slice(0, 10);
const digits = (v, max) => String(v).replace(/\D/g, "").slice(0, max);
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
let _k = 0;
const newKey = () => `k${++_k}`;

const istDate = (d = new Date()) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });


const BLANK = {
  customerName: "", customerName: "", shopName: "", contactNo: "", alternateContactNo: "", address: "",
  whiteLabel: "", itemsTotal: "", deliveryMode: "", courierCharge: "", quotationNo: "", remarks: "",
};
const BLANK_PAY = () => ({ type: "None", amount: "", mode: "Cash", refNo: "", paidDate: today() }); // None | Advance | Full

// which tab an order belongs to
const tabFor = (o) =>
  o.status === "DRAFT" ? "drafts" : o.status === "QUOTATION_PENDING" ? "qpending" : o.status === "PAYMENT_PENDING" ? "ppending" : "full";

const orderToForm = (o) => ({
    ...BLANK,
  orderDate: o.orderDate ? istDate(o.orderDate) : "",
  customerName: o.customerName || "",
  shopName: o.shopName || "",
  contactNo: o.contactNo || "",
  alternateContactNo: o.alternateContactNo || "",
  address: o.address || "",
  whiteLabel: o.whiteLabel || "",
  itemsTotal: o.itemsTotal ? String(o.itemsTotal) : "",
  deliveryMode: o.deliveryMode || "",
  courierCharge: o.courierCharge ? String(o.courierCharge) : "",
  quotationNo: o.quotationNo || "",
  remarks: o.remarks || "",
});
const orderToItems = (o) =>
  (o.items || []).map((i) => ({ key: newKey(), productId: i.productId || "", brand: i.brand, name: i.name, qty: String(i.qty) }));

/* ───────────── searchable product dropdown ───────────── */
function ProductPicker({ products, item, excludeIds, onPick, disabled }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const label = item.productId ? `${item.brand} — ${item.name}` : "";
  const shown = useMemo(() => {
    const words = q.trim().toUpperCase().split(/\s+/).filter(Boolean);
    return products
      .filter((p) => !excludeIds.has(p._id))
      .filter((p) => { const hay = `${p.brand} ${p.name}`; return words.every((w) => hay.includes(w)); })
      .slice(0, 60);
  }, [products, q, excludeIds]);

  let lastBrand = "";
  return (
    <div className="sl-pick" ref={ref}>
      <input
        placeholder="Search brand or product…"
        value={open ? q : label}
        disabled={disabled}
        onFocus={() => { setOpen(true); setQ(""); }}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
      />
      {open && !disabled && (
        <div className="sl-pop">
          {shown.length === 0 && <div className="sl-none">No match. Use “+ New product” to add it.</div>}
          {shown.map((p) => {
            const head = p.brand !== lastBrand ? <div className="sl-brand" key={`b-${p._id}`}>{p.brand}</div> : null;
            lastBrand = p.brand;
            return (
              <React.Fragment key={p._id}>
                {head}
                <div className="sl-opt" onMouseDown={(e) => { e.preventDefault(); onPick(p); setOpen(false); }}>{p.name}</div>
              </React.Fragment>
            );
          })}
          {shown.length === 60 && <div className="sl-none">Showing the first 60. Type more to narrow down.</div>}
        </div>
      )}
    </div>
  );
}

/* ───────────── order card (all stages) ───────────── */
function OrderCard({ o, onEdit, onDelete, onChanged }) {
  const [open, setOpen] = useState(false);
  const [pay, setPay] = useState({ amount: "", mode: "Cash", refNo: "", paidDate: today() });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [qno, setQno] = useState("");
  const [qErr, setQErr] = useState("");
  const draft = o.status === "DRAFT";

  const saveQuotation = async () => {
    setQErr("");
    if (!qno.trim()) return setQErr("Enter the Quotation No.");
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/sales/${o._id}/quotation`, {
        method: "PUT", headers: { ...empHeaders(), "Content-Type": "application/json" }, body: JSON.stringify({ quotationNo: qno }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      onChanged(data.data);
      setQno("");
    } catch (e) { setQErr(e.message); } finally { setBusy(false); }
  };

  const addPayment = async () => {
    setErr("");
    const amount = Number(pay.amount);
    if (!(amount > 0)) return setErr("Enter a valid amount.");
    if (amount > o.balance) return setErr(`Amount is more than the balance (${fmtMoney(o.balance)}).`);
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/sales/${o._id}/payments`, {
        method: "POST", headers: { ...empHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ ...pay, amount }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      onChanged(data.data);
      setPay({ amount: "", mode: "Cash", refNo: "", paidDate: today() });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  const removePayment = async (p) => {
    if (!window.confirm(`Remove this ${fmtMoney(p.amount)} payment?`)) return;
    try {
      const res = await fetch(`${API}/api/sales/${o._id}/payments/${p._id}`, { method: "DELETE", headers: empHeaders() });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      onChanged(data.data);
    } catch (e) { alert(e.message || "Failed to remove payment"); }
  };

  const kv = (k, v, full) => (<div style={full ? { gridColumn: "1 / -1" } : undefined}><div className="k">{k}</div><div className="val">{v || "—"}</div></div>);

  return (
    <div className="adm-student">
      <div className="adm-student-head" onClick={() => setOpen((x) => !x)}>
        <div className="hn">
          <div className="adm-name">{o.customerName}</div>
          <div className="adm-sub">{o.shopName || "—"} · {o.contactNo}</div>
        </div>
        <div className="hc">
          <div className="adm-name">{draft ? "Draft" : o.quotationNo || "Quotation pending"}</div>
          <div className="adm-sub">{o.whiteLabel === "WITH" ? "With" : o.whiteLabel === "WITHOUT" ? "Without" : "—"} white labelling · {o.deliveryMode === "COURIER" ? "Courier" : o.deliveryMode === "DIRECT" ? "Direct buy" : "—"}</div>
        </div>
        <div className="hm">
          <div className="adm-name">{fmtMoney(o.grandTotal)}</div>
          <div className="adm-sub">Paid {fmtMoney(o.paidAmount)} · Balance {fmtMoney(o.balance)}</div>
        </div>
        <div className="hb">
          {draft && <span className="adm-badge draft">Draft</span>}
          {o.status === "QUOTATION_PENDING" && <span className="adm-badge pending">Quotation Pending</span>}
          {o.status === "QUOTATION_PENDING" && (
            <span className={`adm-badge ${o.paymentStatus === "PAID" ? "paid" : o.paymentStatus === "PARTIAL" ? "partial" : "pending"}`}>
              {o.paymentStatus === "PAID" ? "Fully Paid" : o.paymentStatus === "PARTIAL" ? "Part Paid" : "Payment Pending"}
            </span>
          )}
          {o.status === "PAYMENT_PENDING" && <span className={`adm-badge ${o.paymentStatus === "PARTIAL" ? "partial" : "pending"}`}>{o.paymentStatus === "PARTIAL" ? "Part Paid" : "Payment Pending"}</span>}
          {o.status === "FULLY_COMPLETED" && <span className="adm-badge full">Fully Completed</span>}
        </div>
        <div className="hx">{open ? "▲" : "▼"}</div>
      </div>

      {open && (
        <div className="adm-body">
          <div className="adm-kv">
            {kv("Shop name", o.shopName)}
            {kv("Contact No", o.contactNo)}
            {kv("Alternate contact", o.alternateContactNo)}
            {kv("White labelling", o.whiteLabel === "WITH" ? "With white labelling" : o.whiteLabel === "WITHOUT" ? "Without white labelling" : "")}
            {kv("Delivery", o.deliveryMode === "COURIER" ? "Courier" : o.deliveryMode === "DIRECT" ? "Direct buy" : "")}
            {kv("Date", fmtDate(o.orderDate))}
            {kv("Employee", o.staffName)}
            {kv("Address", o.address, true)}
            {o.remarks ? kv("Remarks", o.remarks, true) : null}
          </div>

          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Brand</th><th>Product</th><th>Qty</th></tr></thead>
              <tbody>
                {(o.items || []).map((i) => (
                  <tr key={i._id}><td>{i.brand}</td><td>{i.name}</td><td>{i.qty}</td></tr>
                ))}
                {(o.items || []).length === 0 && <tr><td colSpan={3} style={{ color: "var(--muted)" }}>No products added.</td></tr>}
                <tr><td colSpan={2} style={{ textAlign: "right" }}>Products amount</td><td>{fmtMoney(o.itemsTotal)}</td></tr>
                {o.deliveryMode === "COURIER" && (
                  <tr><td colSpan={2} style={{ textAlign: "right" }}>Courier charge</td><td>{fmtMoney(o.courierCharge)}</td></tr>
                )}
                <tr><td colSpan={2} style={{ textAlign: "right", fontWeight: 700 }}>Total</td><td style={{ fontWeight: 700 }}>{fmtMoney(o.grandTotal)}</td></tr>
                {!draft && (
                  <>
                    <tr><td colSpan={2} style={{ textAlign: "right" }}>Paid</td><td style={{ color: "var(--accent)" }}>{fmtMoney(o.paidAmount)}</td></tr>
                    <tr><td colSpan={2} style={{ textAlign: "right", fontWeight: 700 }}>Balance</td><td style={{ fontWeight: 700, color: o.balance > 0 ? "var(--danger)" : "var(--accent)" }}>{fmtMoney(o.balance)}</td></tr>
                  </>
                )}
              </tbody>
            </table>
          </div>

          {!draft && (
            <>
              {o.status === "QUOTATION_PENDING" && (
                <div className="adm-card" style={{ marginBottom: 12 }}>
                  <h6>Quotation No is pending</h6>
                  {qErr && <div className="adm-alert error">{qErr}</div>}
                  <div className="sl-grid fit">
                    <div className="adm-field"><label>Quotation No (from the office)</label>
                      <input value={qno} onChange={(e) => setQno(e.target.value)} />
                    </div>
                    <div>
                      <button className="adm-btn success" disabled={busy} onClick={saveQuotation}>{busy ? "Saving…" : "Save Quotation No"}</button>
                    </div>
                  </div>
                </div>
              )}
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Mode</th><th>Ref No</th><th>Received by</th><th></th></tr></thead>
                  <tbody>
                    {(o.payments || []).map((p) => (
                      <tr key={p._id}>
                        <td>{fmtDate(p.paidDate)}</td><td>{p.type}</td><td>{fmtMoney(p.amount)}</td><td>{p.mode}</td>
                        <td>{p.refNo || "—"}</td><td>{p.receivedByName || "—"}</td>
                        <td><button className="adm-btn danger sm" onClick={() => removePayment(p)}>Remove</button></td>
                      </tr>
                    ))}
                    {(o.payments || []).length === 0 && <tr><td colSpan={7} style={{ color: "var(--muted)" }}>No payments recorded yet.</td></tr>}
                  </tbody>
                </table>
              </div>

              {o.balance > 0 && (
                <div className="adm-card" style={{ marginBottom: 12 }}>
                  <h6>Add payment (balance {fmtMoney(o.balance)})</h6>
                  {err && <div className="adm-alert error">{err}</div>}
                  <div className="sl-grid fit">
                    <div className="adm-field"><label>Amount (₹)</label>
                      <input type="number" min="0" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} placeholder={String(o.balance)} />
                    </div>
                    <div className="adm-field"><label>Date</label>
                      <input type="date" value={pay.paidDate} onChange={(e) => setPay({ ...pay, paidDate: e.target.value })} />
                    </div>
                    <div className="adm-field"><label>Mode</label>
                      <select value={pay.mode} onChange={(e) => setPay({ ...pay, mode: e.target.value })}>{PAY_MODES.map((m) => <option key={m}>{m}</option>)}</select>
                    </div>
                    <div className="adm-field"><label>Ref No (optional)</label>
                      <input value={pay.refNo} onChange={(e) => setPay({ ...pay, refNo: e.target.value })} />
                    </div>
                    <div className="adm-actions">
                      <button className="adm-btn success" disabled={busy} onClick={addPayment}>{busy ? "Saving…" : "Add payment"}</button>
                      <button className="adm-btn" disabled={busy} onClick={() => setPay({ ...pay, amount: String(o.balance) })}>Full balance</button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="adm-actions">
            <button className="adm-btn primary sm" onClick={() => onEdit(o)}>{draft ? "Continue editing" : "Edit"}</button>
            <button className="adm-btn danger sm" onClick={() => onDelete(o)}>Delete</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═════════════════════════ PAGE ═════════════════════════ */
export default function Sales() {
  const [tab, setTab] = useState("form"); // form | drafts | qpending | ppending | full
  const [access, setAccess] = useState({ loaded: false, canManage: false });
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState(BLANK);
  const [items, setItems] = useState([]);
  const [pay, setPay] = useState(BLANK_PAY());
  const [editingId, setEditingId] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const [pm, setPm] = useState({ open: false, brand: "", name: "", saving: false, error: "" }); // "new product" modal

  /* ── data ── */
  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/sales/my`, { headers: empHeaders() });
      const data = await res.json();
      if (data.success) setOrders(data.data || []);
    } catch (e) { console.error("SALES LOAD ERROR", e); } finally { setLoading(false); }
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/api/sales/my-access`, { headers: empHeaders() });
        const data = await res.json();
        const ok = !!data.canManage;
        setAccess({ loaded: true, canManage: ok });
        if (!ok) return;
        const p = await fetch(`${API}/api/sales/products`, { headers: empHeaders() }).then((x) => x.json());
        if (p.success) { setProducts(p.data || []); setBrands(p.brands || []); }
        loadOrders();
      } catch { setAccess({ loaded: true, canManage: false }); }
    })();
  }, []);

  /* ── derived ── */
  const editingDone = !!editingOrder && editingOrder.status !== "DRAFT";
  const locked = editingDone && (editingOrder.payments || []).length > 0; // items / delivery / courier frozen
  const itemsTotal = round2(form.itemsTotal); // typed by the employee
  const courier = form.deliveryMode === "COURIER" ? round2(form.courierCharge) : 0;
  const grand = round2(itemsTotal + courier);
  const payNow = pay.type === "Full" ? grand : pay.type === "Advance" ? round2(pay.amount) : 0;
  const balanceAfter = round2(Math.max(0, grand - payNow));
  const usedIds = useMemo(() => new Set(items.map((i) => i.productId).filter(Boolean)), [items]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setItem = (key, patch) => setItems((arr) => arr.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  const addRow = (p) => setItems((arr) => [...arr, { key: newKey(), productId: p?._id || "", brand: p?.brand || "", name: p?.name || "", qty: "1" }]);

  const resetForm = () => {
    setForm({ ...BLANK }); setItems([]); setPay(BLANK_PAY());
    setEditingId(null); setEditingOrder(null); setError("");
  };

  const startEdit = (o) => {
    setForm(orderToForm(o)); setItems(orderToItems(o)); setPay(BLANK_PAY());
    setEditingId(o._id); setEditingOrder(o); setError(""); setSuccess("");
    setTab("form"); window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ── "+ New product" modal ── */
  const saveNewProduct = async () => {
    const brand = pm.brand.trim(), name = pm.name.trim();
    if (!brand) return setPm({ ...pm, error: "Select or type a brand." });
    if (!name) return setPm({ ...pm, error: "Enter the product name." });
    setPm({ ...pm, saving: true, error: "" });
    try {
      const res = await fetch(`${API}/api/sales/products`, {
        method: "POST", headers: { ...empHeaders(), "Content-Type": "application/json" }, body: JSON.stringify({ brand, name }),
      });
      const data = await res.json();
      let prod = data.data;
      if (res.status === 409 && data.duplicate && prod) {
        // already exists: just use the existing one
        const existing = products.find((p) => p._id === prod._id) || prod;
        if (!usedIds.has(existing._id)) addRow(existing);
        setPm({ open: false, brand: "", name: "", saving: false, error: "" });
        setSuccess(`${existing.brand} — ${existing.name} already existed, so it was selected for you.`);
        return;
      }
      if (!data.success) throw new Error(data.message || "Could not add the product");
      setProducts((arr) => [...arr, prod].sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name)));
      setBrands((arr) => (arr.includes(prod.brand) ? arr : [...arr, prod.brand]));
      addRow(prod);
      setPm({ open: false, brand: "", name: "", saving: false, error: "" });
    } catch (e) { setPm((s) => ({ ...s, saving: false, error: e.message })); }
  };

  /* ── save / submit ── */
  const buildBody = (strict) => ({
    ...form,
    contactNo: form.contactNo, alternateContactNo: form.alternateContactNo,
    courierCharge: form.deliveryMode === "COURIER" ? Number(form.courierCharge) || 0 : 0,
    itemsTotal: Number(form.itemsTotal) || 0,
    items: items
      .filter((i) => i.productId || strict)
      .map((i) => ({ productId: i.productId, qty: Number(i.qty) })),
  });

  const clientCheck = (needPayment) => {
    if (!form.customerName.trim()) return "Customer name is required.";
    if (!form.shopName.trim()) return "Shop name is required.";
    if (form.contactNo.length !== 10) return "Contact No must be 10 digits.";
    if (form.alternateContactNo && form.alternateContactNo.length !== 10) return "Alternate contact must be 10 digits.";
    if (!form.address.trim()) return "Full address is required.";
    if (!form.whiteLabel) return "Select With / Without White Labelling.";
    if (items.length === 0) return "Add at least one product.";
    if (items.some((i) => !i.productId)) return "Select a product in every row (or remove the empty row).";
    if (items.some((i) => !(Number(i.qty) >= 1) || !Number.isInteger(Number(i.qty)))) return "Quantity must be a whole number, 1 or more.";
    if (!(Number(form.itemsTotal) > 0)) return "Enter the total amount of the products.";
    if (!form.deliveryMode) return "Select Courier or Direct Buy.";
    if (form.deliveryMode === "COURIER" && !(Number(form.courierCharge) > 0)) return "Enter the courier charge.";
    if (needPayment && pay.type !== "None") {
      if (!(payNow > 0)) return "Enter the payment amount.";
      if (payNow > grand) return "Payment is more than the total amount.";
      if (pay.type === "Advance" && payNow >= grand) return "Advance must be less than the total. Select Full payment instead.";
    }
    return "";
  };

  const saveDraft = async () => {
    setError(""); setSuccess("");
    if (!form.customerName.trim()) return setError("Customer name is required.");
    if (!form.contactNo) return setError("Contact No is required.");
    if (items.some((i) => i.productId && !(Number(i.qty) >= 1))) return setError("Quantity must be 1 or more.");
    setSaving("draft");
    try {
      const res = await fetch(editingId ? `${API}/api/sales/${editingId}` : `${API}/api/sales/create`, {
        method: editingId ? "PUT" : "POST", headers: { ...empHeaders(), "Content-Type": "application/json" }, body: JSON.stringify(buildBody(false)),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Failed to save");
      setSuccess("Draft saved. You can finish it later from the Drafts tab.");
      resetForm(); await loadOrders(); setTab("drafts");
    } catch (e) { setError(e.message); window.scrollTo({ top: 0, behavior: "smooth" }); } finally { setSaving(""); }
  };

  const submitOrder = async () => {
    setError(""); setSuccess("");
    const msg = clientCheck(true);
    if (msg) { setError(msg); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setSaving("submit");
    try {
      // 1) create / update the draft
      const res = await fetch(editingId ? `${API}/api/sales/${editingId}` : `${API}/api/sales/create`, {
        method: editingId ? "PUT" : "POST", headers: { ...empHeaders(), "Content-Type": "application/json" }, body: JSON.stringify(buildBody(true)),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Failed to save");
      const saved = data.data;

      // 2) submit (quotation no. and payment are optional, whatever is missing stays pending)
      const sRes = await fetch(`${API}/api/sales/${saved._id}/submit`, {
        method: "POST", headers: { ...empHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          quotationNo: form.quotationNo,
          payment: pay.type === "None" ? undefined : { type: pay.type, amount: payNow, mode: pay.mode, refNo: pay.refNo, paidDate: pay.paidDate },
        }),
      });
      const sData = await sRes.json();
      if (!sData.success) {
        setEditingId(saved._id); // draft is saved; a retry updates the same record
        throw new Error(sData.message || "Could not submit the order");
      }
      const done = sData.data;
      setSuccess(
        `Order for ${done.customerName} submitted. ` +
        (done.quotationNo ? "" : "Quotation is pending. ") +
        (done.balance <= 0 ? "Full amount received." : done.paidAmount > 0 ? `Received ${fmtMoney(done.paidAmount)}, balance ${fmtMoney(done.balance)}.` : "Payment is pending.")
      );
      resetForm(); await loadOrders(); setTab(tabFor(done));
    } catch (e) { setError(e.message); window.scrollTo({ top: 0, behavior: "smooth" }); } finally { setSaving(""); }
  };

  const saveChanges = async () => {
    setError(""); setSuccess("");
    const msg = clientCheck(false);
    if (msg) { setError(msg); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setSaving("changes");
    try {
      const res = await fetch(`${API}/api/sales/${editingId}`, {
        method: "PUT", headers: { ...empHeaders(), "Content-Type": "application/json" }, body: JSON.stringify(buildBody(true)),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Failed to save changes");
      const saved = data.data;
      setSuccess(`Changes saved for ${saved.customerName} (${saved.quotationNo || "quotation pending"}).`);
      resetForm(); await loadOrders(); setTab(tabFor(saved));
    } catch (e) { setError(e.message); window.scrollTo({ top: 0, behavior: "smooth" }); } finally { setSaving(""); }
  };

  const deleteOrder = async (o) => {
    const draft = o.status === "DRAFT";
    if (!draft && (o.payments || []).length > 0) {
      alert("This order has recorded payments.\nRemove the payments first (Remove button in the payments table), then delete the order.");
      return;
    }
    if (!window.confirm(draft ? `Delete the draft for ${o.customerName}?` : `Delete order ${o.quotationNo || "(no quotation no.)"} (${o.customerName})?\n\nThis cannot be undone.`)) return;
    try {
      const res = await fetch(`${API}/api/sales/${o._id}`, { method: "DELETE", headers: empHeaders() });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      setOrders((p) => p.filter((x) => x._id !== o._id));
      if (editingId === o._id) resetForm();
      setSuccess(draft ? "Draft deleted." : `Order ${o.quotationNo || o.customerName} deleted.`);
    } catch (e) { alert(e.message || "Failed to delete"); }
  };

  const replaceOrder = (u) => setOrders((p) => p.map((x) => (x._id === u._id ? u : x)));

  /* ── lists ── */
  const matches = (o) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [o.customerName, o.shopName, o.contactNo, o.quotationNo].some((v) => String(v || "").toLowerCase().includes(q));
  };
  const drafts = orders.filter((o) => o.status === "DRAFT");
  const qpending = orders.filter((o) => o.status === "QUOTATION_PENDING");
  const ppending = orders.filter((o) => o.status === "PAYMENT_PENDING");
  const full = orders.filter((o) => o.status === "FULLY_COMPLETED");
  const live = [...qpending, ...ppending, ...full];
  const stats = {
    count: live.length,
    total: live.reduce((a, o) => a + (o.grandTotal || 0), 0),
    collected: live.reduce((a, o) => a + (o.paidAmount || 0), 0),
    balance: live.reduce((a, o) => a + (o.balance || 0), 0),
  };

  const list = (arr) => {
    const rows = arr.filter(matches);
    if (rows.length === 0) return <div className="adm-empty">{loading ? "Loading…" : "No orders here yet."}</div>;
    return rows.map((o) => <OrderCard key={o._id} o={o} onEdit={startEdit} onDelete={deleteOrder} onChanged={replaceOrder} />);
  };

  const field = (label, node, opts = {}) => (
    <div className={`adm-field ${opts.span || ""}`}>
      <label>{label}{opts.req && <span className="req"> *</span>}</label>
      {node}
      {opts.hint && <div className="hint">{opts.hint}</div>}
    </div>
  );
  const newBrand = pm.brand.trim() && !brands.includes(pm.brand.trim().replace(/\s+/g, " ").toUpperCase());

  /* ── render ── */
  return (
    <EmployeeLayout>
      <div className="adm-root sl-root adm-page container-fluid px-4 py-4">
        <style>{ADM_CSS}{SALES_CSS}</style>

        <h4 style={{ fontWeight: 700, marginBottom: 4 }}>Sales</h4>
        <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 20 }}>
          Create customer orders and track the quotation and payments.
        </p>

        {access.loaded && !access.canManage && <div className="adm-alert error">You don't have access to the Sales module.</div>}

        {access.canManage && (
          <>
            <div className="adm-stats">
              <div className="adm-stat"><div className="v">{stats.count}</div><div className="l">Orders submitted</div></div>
              <div className="adm-stat"><div className="v">{fmtMoney(stats.total)}</div><div className="l">Total amount</div></div>
              <div className="adm-stat"><div className="v" style={{ color: "var(--accent)" }}>{fmtMoney(stats.collected)}</div><div className="l">Collected</div></div>
              <div className="adm-stat"><div className="v" style={{ color: "var(--danger)" }}>{fmtMoney(stats.balance)}</div><div className="l">Balance</div></div>
            </div>

            <div className="adm-tabs">
              <button className={`adm-tab ${tab === "form" ? "active" : ""}`} onClick={() => setTab("form")}>
                {editingId ? (editingDone ? "Editing Order" : "Editing Draft") : "New Order"}
              </button>
              <button className={`adm-tab ${tab === "drafts" ? "active" : ""}`} onClick={() => setTab("drafts")}>Drafts ({drafts.length})</button>
              <button className={`adm-tab ${tab === "qpending" ? "active" : ""}`} onClick={() => setTab("qpending")}>Quotation Pending ({qpending.length})</button>
              <button className={`adm-tab ${tab === "ppending" ? "active" : ""}`} onClick={() => setTab("ppending")}>Payment Pending ({ppending.length})</button>
              <button className={`adm-tab ${tab === "full" ? "active" : ""}`} onClick={() => setTab("full")}>Fully Completed ({full.length})</button>
            </div>

            {success && <div className="adm-alert ok">{success}</div>}

            {/* ═════════ FORM ═════════ */}
            {tab === "form" && (
              <div>
                {error && <div className="adm-alert error">{error}</div>}
                {locked && <div className="adm-alert warn">Payments are recorded on this order, so products, total amount, delivery and courier charge are locked. You can still edit the customer details, white labelling and quotation no.</div>}

                <div className="adm-card">
                  <h6>Customer details</h6>
                  <div className="sl-grid">
                    {field("Order date", <input type="date" max={istDate()} value={form.orderDate || istDate()} onChange={(e) => set("orderDate", e.target.value)} />, { req: true })}
                    {field("Customer name", <input value={form.customerName} onChange={(e) => set("customerName", e.target.value)} />, { req: true })}
                    {field("Shop name", <input value={form.shopName} onChange={(e) => set("shopName", e.target.value)} />, { req: true })}
                    {field("Contact No", <input inputMode="numeric" value={form.contactNo} onChange={(e) => set("contactNo", digits(e.target.value, 10))} />, { req: true })}
                    {field("Alternate contact", <input inputMode="numeric" value={form.alternateContactNo} onChange={(e) => set("alternateContactNo", digits(e.target.value, 10))} />)}
                    {field("Full address", <textarea rows={1} value={form.address} onChange={(e) => set("address", e.target.value)} />, { req: true, span: "sl-full" })}
                    {field("White labelling", (
                      <div className="sl-radios">
                        <label><input type="radio" checked={form.whiteLabel === "WITH"} onChange={() => set("whiteLabel", "WITH")} /> With white labelling</label>
                        <label><input type="radio" checked={form.whiteLabel === "WITHOUT"} onChange={() => set("whiteLabel", "WITHOUT")} /> Without white labelling</label>
                      </div>
                    ), { req: true, span: "sl-full" })}
                  </div>
                </div>

                <div className="adm-card">
                  <h6>Products</h6>
                  {items.length === 0 && <p className="sl-note">No products added yet.</p>}
                  {items.length > 0 && <div className="sl-prow sl-prow-h"><span>Product</span><span>Qty</span><span /></div>}
                  {items.map((i) => (
                    <div className="sl-prow" key={i.key}>
                      <ProductPicker products={products} item={i} excludeIds={usedIds} disabled={locked}
                        onPick={(p) => setItem(i.key, { productId: p._id, brand: p.brand, name: p.name })} />
                      <input type="number" min="1" disabled={locked} value={i.qty} onChange={(e) => setItem(i.key, { qty: e.target.value })} />
                      <button type="button" className="sl-x" disabled={locked} title="Remove" onClick={() => setItems((arr) => arr.filter((x) => x.key !== i.key))}>✕</button>
                    </div>
                  ))}
                  {!locked && (
                    <div className="sl-btns">
                      <button type="button" className="adm-btn primary sm" onClick={() => addRow()}>+ Add product</button>
                      <button type="button" className="adm-btn sm" onClick={() => setPm({ open: true, brand: "", name: "", saving: false, error: "" })}>+ New product (not in list)</button>
                    </div>
                  )}
                </div>

                <div className="adm-card">
                  <h6>Amount and delivery</h6>
                  <div className="sl-grid fit">
                    {field("Total amount of the products (₹)", (
                      <input type="number" min="0" disabled={locked} value={form.itemsTotal} onChange={(e) => set("itemsTotal", e.target.value)} />
                    ), { req: true })}
                    {field("Delivery type", (
                      <div className="sl-radios">
                        <label><input type="radio" disabled={locked} checked={form.deliveryMode === "COURIER"} onChange={() => set("deliveryMode", "COURIER")} /> Courier</label>
                        <label><input type="radio" disabled={locked} checked={form.deliveryMode === "DIRECT"} onChange={() => set("deliveryMode", "DIRECT")} /> Direct buy</label>
                      </div>
                    ), { req: true })}
                    {form.deliveryMode === "COURIER" &&
                      field("Courier charge (₹)", <input type="number" min="0" disabled={locked} value={form.courierCharge} onChange={(e) => set("courierCharge", e.target.value)} />, { req: true })}
                  </div>
                </div>

                <div className="adm-card">
                  <h6>Quotation and payment</h6>
                  <div className="sl-grid fit">
                    {field("Quotation No (leave blank if pending)", <input value={form.quotationNo} onChange={(e) => set("quotationNo", e.target.value)} />)}
                    {field("Remarks", <input value={form.remarks} onChange={(e) => set("remarks", e.target.value)} />)}
                  </div>

                  {!editingDone && (
                    <div className="sl-grid fit">
                      {field("Payment received now", (
                        <div className="sl-radios">
                          <label><input type="radio" checked={pay.type === "None"} onChange={() => setPay({ ...pay, type: "None" })} /> Not yet</label>
                          <label><input type="radio" checked={pay.type === "Advance"} onChange={() => setPay({ ...pay, type: "Advance" })} /> Advance</label>
                          <label><input type="radio" checked={pay.type === "Full"} onChange={() => setPay({ ...pay, type: "Full" })} /> Full amount</label>
                        </div>
                      ))}
                      {pay.type !== "None" && field("Amount (₹)", (
                        <input type="number" min="0" readOnly={pay.type === "Full"} value={pay.type === "Full" ? grand || "" : pay.amount}
                          onChange={(e) => setPay({ ...pay, amount: e.target.value })} />
                      ), { req: true })}
                      {pay.type !== "None" && field("Date", <input type="date" value={pay.paidDate} onChange={(e) => setPay({ ...pay, paidDate: e.target.value })} />)}
                      {pay.type !== "None" && field("Mode", <select value={pay.mode} onChange={(e) => setPay({ ...pay, mode: e.target.value })}>{PAY_MODES.map((m) => <option key={m}>{m}</option>)}</select>)}
                      {pay.type !== "None" && field("Ref No (optional)", <input value={pay.refNo} onChange={(e) => setPay({ ...pay, refNo: e.target.value })} />)}
                    </div>
                  )}

                  <div className="sl-sum">
                    <div className="r"><span>Products total</span><span>{fmtMoney(itemsTotal)}</span></div>
                    {form.deliveryMode === "COURIER" && <div className="r"><span>Courier charge</span><span>{fmtMoney(courier)}</span></div>}
                    <div className="r big"><span>Total amount</span><span>{fmtMoney(grand)}</span></div>
                    {!editingDone && (
                      <>
                        {payNow > 0 && <div className="r"><span>Paying now</span><span style={{ color: "var(--accent)" }}>{fmtMoney(payNow)}</span></div>}
                        <div className="r"><span>Balance</span><span style={{ color: balanceAfter > 0 ? "var(--danger)" : "var(--accent)" }}>{fmtMoney(balanceAfter)}</span></div>
                      </>
                    )}
                  </div>
                </div>

                <div className="adm-actions" style={{ marginBottom: 40 }}>
                  {editingDone ? (
                    <>
                      <button className="adm-btn success" disabled={!!saving} onClick={saveChanges}>{saving === "changes" ? "Saving…" : "Save Changes"}</button>
                      <button className="adm-btn" disabled={!!saving} onClick={() => { resetForm(); setTab(tabFor(editingOrder)); }}>Cancel</button>
                    </>
                  ) : (
                    <>
                      <button className="adm-btn success" disabled={!!saving} onClick={submitOrder}>{saving === "submit" ? "Submitting…" : "Submit Order"}</button>
                      <button className="adm-btn" disabled={!!saving} onClick={saveDraft}>{saving === "draft" ? "Saving…" : "Save as Draft"}</button>
                      {(editingId || form.customerName || items.length > 0) && <button className="adm-btn" disabled={!!saving} onClick={resetForm}>Clear form</button>}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* ═════════ LISTS ═════════ */}
            {tab !== "form" && (
              <div className="adm-filters">
                <input placeholder="Search name, shop, contact, quotation no…" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            )}
            {tab === "drafts" && list(drafts)}
            {tab === "qpending" && list(qpending)}
            {tab === "ppending" && list(ppending)}
            {tab === "full" && list(full)}
          </>
        )}

        {/* ═════════ NEW PRODUCT MODAL ═════════ */}
        {pm.open && (
          <div className="adm-modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget && !pm.saving) setPm({ ...pm, open: false }); }}>
            <div className="adm-modal">
              <h6>Add a new product</h6>
              {pm.error && <div className="adm-alert error">{pm.error}</div>}
              <div className="adm-field" style={{ marginBottom: 12 }}>
                <label>Brand <span className="req">*</span></label>
                <input list="sl-brands" value={pm.brand} placeholder="Pick a brand or type a new one" onChange={(e) => setPm({ ...pm, brand: e.target.value })} />
                <datalist id="sl-brands">{brands.map((b) => <option key={b} value={b} />)}</datalist>
                {newBrand && <div className="hint">“{pm.brand.trim().replace(/\s+/g, " ").toUpperCase()}” is a new brand and will be created.</div>}
              </div>
              <div className="adm-field" style={{ marginBottom: 16 }}>
                <label>Product name <span className="req">*</span></label>
                <input value={pm.name} onChange={(e) => setPm({ ...pm, name: e.target.value })} />
                <div className="hint">The same name under a different brand is fine. The same brand and name cannot be added twice.</div>
              </div>
              <div className="adm-actions">
                <button className="adm-btn success" disabled={pm.saving} onClick={saveNewProduct}>{pm.saving ? "Adding…" : "Add product"}</button>
                <button className="adm-btn" disabled={pm.saving} onClick={() => setPm({ ...pm, open: false })}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </EmployeeLayout>
  );
}