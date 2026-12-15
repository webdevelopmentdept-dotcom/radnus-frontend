import React, { useState, useEffect } from "react";
import { API, adminHeaders, ADM_CSS } from "../admission/admissionShared";

const PAGE = 100;

// Product master: brand + name. Orders keep a snapshot, so edits here never change old quotations.
export default function AdminSalesProducts() {
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]); // [{brand, count}]
  const [filters, setFilters] = useState({ search: "", brand: "", active: "" });
  const [edits, setEdits] = useState({}); // id -> { brand, name }
  const [limit, setLimit] = useState(PAGE);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [newP, setNewP] = useState({ brand: "", name: "" });
  const [ren, setRen] = useState({ from: "", to: "" });

  const flash = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: "", text: "" }), 5000); };
  const jsonHeaders = () => ({ "Content-Type": "application/json", ...adminHeaders() });

  const load = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => v && p.append(k, v));
      const res = await fetch(`${API}/api/admin-sales/products?${p.toString()}`, { headers: adminHeaders() });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setProducts(json.data || []);
      setBrands(json.brands || []);
      setEdits({});
      setLimit(PAGE);
    } catch (e) { flash("error", e.message || "Failed to load products"); } finally { setLoading(false); }
  };

  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [filters]);

  const set = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  const val = (p, k) => (edits[p._id]?.[k] ?? p[k]);
  const edit = (p, k, v) => setEdits((e) => ({ ...e, [p._id]: { brand: p.brand, name: p.name, ...e[p._id], [k]: v } }));
  const dirty = (p) => !!edits[p._id] && (edits[p._id].brand !== p.brand || edits[p._id].name !== p.name);

  const save = async (p, patch) => {
    setBusy(p._id);
    try {
      const res = await fetch(`${API}/api/admin-sales/products/${p._id}`, { method: "PUT", headers: jsonHeaders(), body: JSON.stringify(patch) });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setProducts((arr) => arr.map((x) => (x._id === p._id ? json.data : x)));
      setEdits((e) => { const n = { ...e }; delete n[p._id]; return n; });
      if (patch.brand !== undefined || patch.name !== undefined) flash("ok", "Product saved. Old quotations are not changed.");
    } catch (e) { flash("error", e.message); } finally { setBusy(""); }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete ${p.brand} — ${p.name}?`)) return;
    setBusy(p._id);
    try {
      const res = await fetch(`${API}/api/admin-sales/products/${p._id}`, { method: "DELETE", headers: adminHeaders() });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setProducts((arr) => arr.filter((x) => x._id !== p._id));
      load();
    } catch (e) { flash("error", e.message); } finally { setBusy(""); }
  };

  const addProduct = async () => {
    if (!newP.brand.trim() || !newP.name.trim()) return flash("error", "Brand and product name are required");
    setBusy("new");
    try {
      const res = await fetch(`${API}/api/admin-sales/products`, { method: "POST", headers: jsonHeaders(), body: JSON.stringify(newP) });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setNewP({ brand: newP.brand, name: "" });
      flash("ok", `${json.data.brand} — ${json.data.name} added`);
      load();
    } catch (e) { flash("error", e.message); } finally { setBusy(""); }
  };

  const renameBrand = async () => {
    if (!ren.from || !ren.to.trim()) return flash("error", "Select the brand to rename and type the new name");
    if (!window.confirm(`Move all ${ren.from} products to ${ren.to.trim().toUpperCase()}?`)) return;
    setBusy("ren");
    try {
      const res = await fetch(`${API}/api/admin-sales/brands/rename`, { method: "PUT", headers: jsonHeaders(), body: JSON.stringify(ren) });
      const json = await res.json();
      if (!json.success) {
        const extra = json.clashes?.length ? ` Clashing: ${json.clashes.slice(0, 5).join(", ")}${json.clashes.length > 5 ? "…" : ""}` : "";
        throw new Error(json.message + extra);
      }
      flash("ok", json.message);
      setRen({ from: "", to: "" });
      load();
    } catch (e) { flash("error", e.message); } finally { setBusy(""); }
  };

  const shown = products.slice(0, limit);
  const total = brands.reduce((a, b) => a + b.count, 0);

  return (
    <div className="adm-root">
      <style>{ADM_CSS}</style>
      <h4 style={{ fontWeight: 700, marginBottom: 4 }}>Sales — Products</h4>
      <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 20 }}>
        Product list used in the Sales form dropdown (brand + name, no price). Renaming or disabling never changes old quotations.
      </p>
      {msg.text && <div className={`adm-alert ${msg.type === "ok" ? "ok" : "error"}`}>{msg.text}</div>}

      <div className="adm-chips">
        <button className={`adm-chip ${!filters.brand ? "active" : ""}`} onClick={() => set("brand", "")}>All ({total})</button>
        {brands.map((b) => (
          <button key={b.brand} className={`adm-chip ${filters.brand === b.brand ? "active" : ""}`} onClick={() => set("brand", filters.brand === b.brand ? "" : b.brand)}>
            {b.brand} ({b.count})
          </button>
        ))}
      </div>

      <div className="adm-filters">
        <input placeholder="Search product name…" value={filters.search} onChange={(e) => set("search", e.target.value)} />
        <select value={filters.active} onChange={(e) => set("active", e.target.value)}>
          <option value="">Active and disabled</option>
          <option value="true">Active only</option>
          <option value="false">Disabled only</option>
        </select>
      </div>

      <div className="adm-card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="adm-table-wrap" style={{ maxHeight: "none" }}>
          <table className="adm-table" style={{ margin: 0, minWidth: 760 }}>
            <thead><tr><th>Brand</th><th>Product name</th><th>Source</th><th>Active</th><th /></tr></thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p._id} style={{ opacity: p.active ? 1 : 0.55 }}>
                  <td style={{ width: 150 }}><div className="adm-field"><input value={val(p, "brand")} onChange={(e) => edit(p, "brand", e.target.value)} /></div></td>
                  <td><div className="adm-field"><input value={val(p, "name")} onChange={(e) => edit(p, "name", e.target.value)} /></div></td>
                  <td><span className={`adm-badge ${p.source === "EMPLOYEE" ? "partial" : "done"}`}>{p.source === "EMPLOYEE" ? "Employee" : p.source === "ADMIN" ? "Admin" : "Seed"}</span></td>
                  <td><input type="checkbox" checked={!!p.active} disabled={busy === p._id} onChange={(e) => save(p, { active: e.target.checked })} /></td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {dirty(p) && <button className="adm-btn sm primary" disabled={busy === p._id} onClick={() => save(p, { brand: edits[p._id].brand, name: edits[p._id].name })}>Save</button>}{" "}
                    <button className="adm-btn sm danger" disabled={busy === p._id} onClick={() => remove(p)}>Delete</button>
                  </td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={5} className="adm-empty">{loading ? "Loading…" : "No products found."}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {products.length > limit && (
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <button className="adm-btn" onClick={() => setLimit((l) => l + PAGE)}>Show more ({products.length - limit} left)</button>
        </div>
      )}

      <div className="adm-card">
        <h6>Add product</h6>
        <div className="adm-grid two">
          <div className="adm-field"><label>Brand</label>
            <input list="sp-brands" value={newP.brand} onChange={(e) => setNewP({ ...newP, brand: e.target.value })} placeholder="Pick or type a new brand" />
            <datalist id="sp-brands">{brands.map((b) => <option key={b.brand} value={b.brand} />)}</datalist>
          </div>
          <div className="adm-field"><label>Product name</label><input value={newP.name} onChange={(e) => setNewP({ ...newP, name: e.target.value })} /></div>
        </div>
        <div className="adm-actions" style={{ marginTop: 12 }}>
          <button className="adm-btn primary" onClick={addProduct} disabled={busy === "new"}>{busy === "new" ? "Adding…" : "Add product"}</button>
        </div>
        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>The same name under a different brand is allowed. The same brand and name cannot be added twice.</div>
      </div>

      <div className="adm-card">
        <h6>Rename or merge a brand</h6>
        <div className="adm-grid two">
          <div className="adm-field"><label>Brand to change</label>
            <select value={ren.from} onChange={(e) => setRen({ ...ren, from: e.target.value })}>
              <option value="">Select brand</option>
              {brands.map((b) => <option key={b.brand} value={b.brand}>{b.brand} ({b.count})</option>)}
            </select>
          </div>
          <div className="adm-field"><label>New brand name</label><input value={ren.to} onChange={(e) => setRen({ ...ren, to: e.target.value })} placeholder="e.g. OEM" /></div>
        </div>
        <div className="adm-actions" style={{ marginTop: 12 }}>
          <button className="adm-btn primary" onClick={renameBrand} disabled={busy === "ren"}>{busy === "ren" ? "Moving…" : "Rename / merge"}</button>
        </div>
        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>
          Use this to fix a wrong brand typed by an employee (for example OEMM into OEM). If the target brand already has the same product name, nothing is changed.
        </div>
      </div>
    </div>
  );
}