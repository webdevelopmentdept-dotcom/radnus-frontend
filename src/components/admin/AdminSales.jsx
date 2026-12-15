import React, { useState, useEffect } from "react";
import { API, adminHeaders, ADM_CSS, fmtMoney, downloadFile } from "../admission/admissionShared";
import { SalesOrderView } from "../sales/salesShared";

const EMPTY_FILTERS = { status: "", search: "", from: "", to: "", staffId: "" };

// View-only: the admin can see every order but only the employee who created it can edit it
export default function AdminSales() {
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [staffOptions, setStaffOptions] = useState([]); // [{id, name}] — never shrinks while filtering
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  const qs = () => {
    const p = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && p.append(k, v));
    return p.toString();
  };

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/sales/report?${qs()}`, { headers: adminHeaders() });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Failed to load");
      const list = json.data || [];
      setOrders(list);
      setSummary(json.summary || null);
      setStaffOptions((prev) => {
        const m = new Map(prev.map((s) => [s.id, s.name]));
        list.forEach((o) => { if (o.staffId) m.set(String(o.staffId), o.staffName || "—"); });
        return [...m].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
      });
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

  const set = (k, v) => setFilters((f) => ({ ...f, [k]: v }));

  const downloadExcel = async () => {
    setExporting(true);
    try {
      await downloadFile(`${API}/api/sales/report/export?${qs()}`, `sales-${new Date().toISOString().slice(0, 10)}.xlsx`, adminHeaders());
    } catch (e) {
      alert(e.message || "Failed to download Excel");
    } finally {
      setExporting(false);
    }
  };

  // per-employee totals (from the orders currently shown, drafts excluded)
  const byEmployee = (() => {
    const m = new Map();
    orders.filter((o) => o.status !== "DRAFT").forEach((o) => {
      const k = String(o.staffId);
      const r = m.get(k) || { staffId: k, name: o.staffName || "—", orders: 0, fullyPaid: 0, total: 0, collected: 0 };
      r.orders += 1;
      if (o.status === "FULLY_COMPLETED") r.fullyPaid += 1;
      r.total += o.grandTotal || 0;
      r.collected += o.paidAmount || 0;
      m.set(k, r);
    });
    return [...m.values()].sort((a, b) => b.total - a.total);
  })();

  return (
    <div className="adm-root">
      <style>{ADM_CSS}</style>
      <h4 style={{ fontWeight: 700, marginBottom: 4 }}>Sales</h4>
      <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 20 }}>
        Every employee's sales orders — view products, payments and download Excel. Only the employee can edit.
      </p>

      {error && <div className="adm-alert error">{error}</div>}

      {summary && (
        <div className="adm-stats">
          <div className="adm-stat"><div className="v">{summary.quotationPending + summary.paymentPending + summary.fullyCompleted}</div><div className="l">Orders · {summary.drafts} drafts</div></div>
          <div className="adm-stat"><div className="v">{fmtMoney(summary.totalAmount)}</div><div className="l">Total amount</div></div>
          <div className="adm-stat"><div className="v" style={{ color: "var(--accent)" }}>{fmtMoney(summary.collected)}</div><div className="l">Collected</div></div>
          <div className="adm-stat"><div className="v" style={{ color: "var(--danger)" }}>{fmtMoney(summary.balance)}</div><div className="l">Balance · {summary.fullyCompleted} fully completed</div></div>
        </div>
      )}

      {byEmployee.length > 0 && (
        <div className="adm-card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="adm-table-wrap">
            <table className="adm-table" style={{ margin: 0 }}>
              <thead><tr><th>Employee</th><th>Orders</th><th>Fully completed</th><th>Total amount</th><th>Collected</th></tr></thead>
              <tbody>
                {byEmployee.map((t) => (
                  <tr
                    key={t.staffId}
                    onClick={() => set("staffId", filters.staffId === t.staffId ? "" : t.staffId)}
                    style={{ cursor: "pointer", background: filters.staffId === t.staffId ? "rgba(42,62,177,0.08)" : undefined }}
                  >
                    <td style={{ fontWeight: 600 }}>{t.name}</td>
                    <td>{t.orders}</td>
                    <td>{t.fullyPaid}</td>
                    <td>{fmtMoney(t.total)}</td>
                    <td>{fmtMoney(t.collected)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="adm-filters adm-filters-admin">
        <input className="f-search" placeholder="Search name, shop, contact, quotation no…" value={filters.search} onChange={(e) => set("search", e.target.value)} />
        <select value={filters.status} onChange={(e) => set("status", e.target.value)}>
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="QUOTATION_PENDING">Quotation Pending</option>
          <option value="PAYMENT_PENDING">Payment Pending</option>
          <option value="FULLY_COMPLETED">Fully Completed</option>
        </select>
        <select value={filters.staffId} onChange={(e) => set("staffId", e.target.value)}>
          <option value="">All employees</option>
          {staffOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input type="date" value={filters.from} onChange={(e) => set("from", e.target.value)} title="From" />
        <input type="date" value={filters.to} onChange={(e) => set("to", e.target.value)} title="To" />
        <button className="adm-excel-btn" onClick={downloadExcel} disabled={exporting}>{exporting ? "Preparing…" : "⬇ Excel"}</button>
      </div>

      <div className="adm-resultbar">
        <span>{loading ? "Loading…" : `${orders.length} order${orders.length === 1 ? "" : "s"}`}</span>
        {Object.values(filters).some(Boolean) && <button onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters ✕</button>}
      </div>

      {orders.length === 0 ? (
        <div className="adm-empty">{loading ? "Loading…" : "No orders found."}</div>
      ) : (
        orders.map((o) => <SalesOrderView key={o._id} o={o} showStaff />)
      )}
    </div>
  );
}