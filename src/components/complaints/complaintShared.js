import axios from "axios";

export const API_BASE = import.meta.env.VITE_API_BASE_URL;

export const empToken = () =>
  localStorage.getItem("employeeToken") || sessionStorage.getItem("employeeToken");
export const adminToken = () => localStorage.getItem("adminToken");

// kind: "admin" | "emp"
export const complaintApi = (kind) =>
  axios.create({
    baseURL: `${API_BASE}/api/complaints`,
    headers: { Authorization: `Bearer ${kind === "admin" ? adminToken() : empToken()}` },
  });

export const errMsg = (e, fallback = "Something went wrong") =>
  e?.response?.data?.message || e?.message || fallback;

export const CATEGORIES = [
  { id: "harassment", label: "Harassment" },
  { id: "verbal_abuse", label: "Verbal abuse" },
  { id: "sexual_harassment", label: "Sexual harassment" },
  { id: "bullying", label: "Bullying" },
  { id: "discrimination", label: "Discrimination" },
  { id: "retaliation", label: "Retaliation" },
  { id: "misconduct", label: "Misconduct" },
  { id: "other", label: "Other" },
];
export const catLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || id;

export const STATUS = {
  submitted: { label: "Submitted", color: "#92400e", bg: "#fef3c7" },
  under_review: { label: "Under review", color: "#1e40af", bg: "#dbeafe" },
  inquiry: { label: "Inquiry", color: "#5b21b6", bg: "#ede9fe" },
  action_taken: { label: "Action taken", color: "#065f46", bg: "#d1fae5" },
  closed: { label: "Closed", color: "#374151", bg: "#e5e7eb" },
  rejected: { label: "Rejected", color: "#991b1b", bg: "#fee2e2" },
  escalated: { label: "Escalated", color: "#9a3412", bg: "#ffedd5" },
  withdrawn: { label: "Withdrawn", color: "#4b5563", bg: "#f3f4f6" },
  reopened: { label: "Reopened", color: "#155e75", bg: "#cffafe" },
};
export const SEVERITY = {
  low: { label: "Low", color: "#166534" },
  medium: { label: "Medium", color: "#92400e" },
  high: { label: "High", color: "#c2410c" },
  critical: { label: "Critical", color: "#b91c1c" },
};

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";

// ── tiny style kit (self-contained so it looks right in both Admin and Employee layouts) ──
export const ink = "#1f2a37";
export const muted = "#6b7280";
export const line = "#e5e7eb";
export const accent = "#2f4b7c";

export const ui = {
  page: { color: ink, fontSize: 14, lineHeight: 1.5 },
  card: { background: "#fff", border: `1px solid ${line}`, borderRadius: 10, padding: 18, color: ink },
  input: { width: "100%", padding: "9px 11px", border: `1px solid #cbd2dc`, borderRadius: 8, fontSize: 14, color: ink, background: "#fff", boxSizing: "border-box" },
  label: { display: "block", fontSize: 13, fontWeight: 600, marginBottom: 5, color: ink },
  hint: { fontSize: 12, color: muted, marginTop: 4 },
  btn: { background: accent, color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontSize: 14, fontWeight: 600, cursor: "pointer" },
  btnGhost: { background: "#fff", color: ink, border: `1px solid #cbd2dc`, borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer" },
  btnDanger: { background: "#fff", color: "#b91c1c", border: "1px solid #fecaca", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer" },
  pill: (s) => ({ display: "inline-block", padding: "2px 9px", borderRadius: 99, fontSize: 12, fontWeight: 600, color: s.color, background: s.bg }),
};