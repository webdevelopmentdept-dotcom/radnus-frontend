import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API = `${import.meta.env.VITE_API_BASE_URL}/api/module-alerts`;
const ago = (d) => (d === 0 ? "Started today" : `Started ${d} day${d > 1 ? "s" : ""} ago`);

export default function ModuleAlertBanner() {
  const [list, setList] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    axios.get(`${API}/my`).then((r) => setList(r.data.data || [])).catch(() => {});
  }, []);

  const view = async (a) => {
    try { await axios.post(`${API}/${a._id}/view`); } catch { /* it will show again next time */ }
    navigate(a.link);
  };

   return list.map((a) => (
    <div key={a._id} style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 14, padding: "16px 18px", borderRadius: 16, background: "linear-gradient(120deg, #4f46e5, #7c3aed)", color: "#fff", boxShadow: "0 8px 20px rgba(79,70,229,.25)" }}>
      <div aria-hidden="true" style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(255,255,255,.18)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>✨</div>
      <div style={{ flex: "1 1 180px", minWidth: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, opacity: 0.85 }}>{ago(a.days).toUpperCase()}</div>
        <div style={{ fontSize: 17, fontWeight: 800 }}>{a.title}</div>
        {a.message && <div style={{ fontSize: 13, opacity: 0.9 }}>{a.message}</div>}
      </div>
      <button onClick={() => view(a)} style={{ padding: "10px 20px", background: "#fff", color: "#4f46e5", border: "none", borderRadius: 10, fontWeight: 700, cursor: "pointer" }}>View →</button>
    </div>
  ));
}