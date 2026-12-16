import React, { useState } from "react";
import { fmtMoney, fmtDate } from "../admission/admissionShared";

// Read-only order card used by the Sales Report (employee) and the admin Sales page
export function SalesOrderView({ o, showStaff }) {
  const [open, setOpen] = useState(false);
  const draft = o.status === "DRAFT";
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
          <div className="adm-sub">
            {showStaff ? `${o.staffName || "—"} · ` : ""}{fmtDate(o.orderDate)} · {o.deliveryMode === "COURIER" ? "Courier" : o.deliveryMode === "DIRECT" ? "Direct buy" : "—"}
          </div>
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
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Mode</th><th>Ref No</th><th>Received by</th></tr></thead>
                <tbody>
                  {(o.payments || []).map((p) => (
                    <tr key={p._id}>
                      <td>{fmtDate(p.paidDate)}</td><td>{p.type}</td><td>{fmtMoney(p.amount)}</td><td>{p.mode}</td>
                      <td>{p.refNo || "—"}</td><td>{p.receivedByName || "—"}</td>
                    </tr>
                  ))}
                  {(o.payments || []).length === 0 && <tr><td colSpan={6} style={{ color: "var(--muted)" }}>No payments recorded.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}