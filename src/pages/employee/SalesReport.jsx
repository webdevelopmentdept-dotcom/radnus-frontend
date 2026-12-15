import React, { useState, useEffect } from "react";
import { Download } from "lucide-react";
import EmployeeLayout from "./EmployeeLayout";
import { API, empHeaders, ADM_CSS, fmtMoney, downloadFile } from "../../components/admission/admissionShared";
import { SalesOrderView } from "../../components/sales/salesShared";

export default function SalesReport() {
  const [filters, setFilters] = useState({ status: "", paymentStatus: "", search: "", from: "", to: "" });
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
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
      const res = await fetch(`${API}/api/sales/report?${qs()}`, { headers: empHeaders() });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Failed to load report");
      setData(json.data || []);
      setSummary(json.summary || null);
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

  const exportExcel = async () => {
    setExporting(true);
    try {
      await downloadFile(`${API}/api/sales/report/export?${qs()}`, "sales.xlsx", empHeaders());
    } catch (e) {
      alert(e.message);
    } finally {
      setExporting(false);
    }
  };

  const set = (k, v) => setFilters((f) => ({ ...f, [k]: v }));

  return (
    <EmployeeLayout>
      <div className="adm-root adm-page container-fluid px-4 py-4">
        <style>{ADM_CSS}</style>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 4 }}>
          <h4 style={{ fontWeight: 700, margin: 0 }}>Sales Report</h4>
          <button className="adm-btn primary" onClick={exportExcel} disabled={exporting || data.length === 0}>
            <Download size={15} /> {exporting ? "Exporting…" : "Export Excel"}
          </button>
        </div>
        <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 20 }}>All sales orders across employees (read-only).</p>

        {error && <div className="adm-alert error">{error}</div>}

        {summary && (
          <div className="adm-stats">
            <div className="adm-stat"><div className="v">{summary.quotationPending + summary.paymentPending + summary.fullyCompleted}</div><div className="l">Orders ({summary.drafts} drafts)</div></div>
            <div className="adm-stat"><div className="v">{fmtMoney(summary.totalAmount)}</div><div className="l">Total amount</div></div>
            <div className="adm-stat"><div className="v" style={{ color: "var(--accent)" }}>{fmtMoney(summary.collected)}</div><div className="l">Collected</div></div>
            <div className="adm-stat"><div className="v" style={{ color: "var(--danger)" }}>{fmtMoney(summary.balance)}</div><div className="l">Balance · {summary.fullyCompleted} fully completed</div></div>
          </div>
        )}

        <div className="adm-filters">
          <input placeholder="Search name, shop, contact, quotation no…" value={filters.search} onChange={(e) => set("search", e.target.value)} />
          <select value={filters.status} onChange={(e) => set("status", e.target.value)}>
            <option value="">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="QUOTATION_PENDING">Quotation Pending</option>
            <option value="PAYMENT_PENDING">Payment Pending</option>
            <option value="FULLY_COMPLETED">Fully Completed</option>
          </select>
          <input type="date" value={filters.from} onChange={(e) => set("from", e.target.value)} title="From" />
          <input type="date" value={filters.to} onChange={(e) => set("to", e.target.value)} title="To" />
        </div>

        {data.length === 0 ? (
          <div className="adm-empty">{loading ? "Loading…" : "No orders found."}</div>
        ) : (
          data.map((o) => <SalesOrderView key={o._id} o={o} showStaff />)
        )}
      </div>
    </EmployeeLayout>
  );
}