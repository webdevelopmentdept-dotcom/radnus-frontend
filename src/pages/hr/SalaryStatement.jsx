import { useState, useEffect, useCallback } from "react";
import axios from "axios";

const API = `${import.meta.env.VITE_API_BASE_URL}/api/salary-statement`;
const MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];

const CSS = `
.ss { padding: 24px; color: #14213d; background: #f6f8fb; min-height: 100%; }
.ss h2 { margin: 0 0 16px; font-size: 26px; font-weight: 700; }
.ss-bar { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; padding: 12px; margin-bottom: 14px; background: #fff; border: 1px solid #dfe5ee; border-radius: 10px; }
.ss-group { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ss-field { height: 36px; box-sizing: border-box; padding: 0 10px; border: 1px solid #cbd4e1; border-radius: 7px; background: #fff; color: #14213d; font-size: 13px; }
.ss-btn { display: inline-flex; align-items: center; justify-content: center; height: 36px; padding: 0 14px; border: 1px solid #cbd4e1; border-radius: 7px; background: #fff; color: #14213d; font-size: 13px; font-weight: 600; cursor: pointer; }
.ss-btn:hover { background: #eef2f8; }
.ss-btn.primary { background: #1d4ed8; border-color: #1d4ed8; color: #fff; }
.ss-btn.primary:hover { background: #1e40af; }
.ss-btn.small { height: 26px; padding: 0 9px; font-size: 12px; }
.ss-btn:disabled { opacity: .5; cursor: not-allowed; }
.ss-btn:focus-within, .ss-btn:focus-visible, .ss-field:focus-visible { outline: 2px solid #1d4ed8; outline-offset: 2px; }
.ss-note { margin: 0 0 12px; padding: 9px 12px; border-radius: 7px; background: #e8efff; font-size: 13px; }
.ss-note.warn { background: #fef3c7; color: #92400e; }
.ss-empty { padding: 48px; text-align: center; background: #fff; border: 1px dashed #cbd4e1; border-radius: 10px; color: #64748b; }
.ss-wrap { overflow: auto; max-height: 70vh; background: #fff; border: 1px solid #dfe5ee; border-radius: 10px; }
.ss table { border-collapse: separate; border-spacing: 0; width: 100%; font-size: 13px; font-variant-numeric: tabular-nums; }
.ss thead { position: sticky; top: 0; z-index: 3; }
.ss th, .ss td { padding: 8px 10px; white-space: nowrap; border-right: 1px solid #e8edf4; border-bottom: 1px solid #e8edf4; background: #fff; text-align: left; }
.ss th, .ss tr.head td { background: #14213d; color: #fff; font-weight: 600; border-color: #2b3a5c; }
.ss td.num { text-align: right; }
.ss tbody tr.emp:hover td { background: #f3f7ff; }
.ss tbody tr.dept td { background: #e8efff; font-weight: 700; }
.ss tbody tr.total td { background: #f1f4f9; font-weight: 700; border-top: 2px solid #14213d; }
.ss .name { position: sticky; left: 0; z-index: 1; font-weight: 600; box-shadow: 4px 0 6px -4px rgba(20,33,61,.25); }
.ss .status { position: sticky; right: 0; z-index: 1; min-width: 210px; white-space: normal; font-size: 12px; font-weight: 400; box-shadow: -4px 0 6px -4px rgba(20,33,61,.25); }
.ss td.wrong, .ss tbody tr.total td.wrong { background: #fde68a; }
.ss-chip { display: inline-block; padding: 2px 9px; border-radius: 99px; font-size: 11px; font-weight: 600; background: #eef2f7; color: #475569; }
.ss-chip.ok { background: #dcfce7; color: #166534; }
.ss-chip.wait { background: #ffedd5; color: #9a3412; }
.ss-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.ss-cell-input { width: 80px; padding: 4px 6px; border: 1px solid #1d4ed8; border-radius: 5px; background: #fff; color: #14213d; }
`;

export default function SalaryStatement() {
    const now = new Date();
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [year, setYear] = useState(now.getFullYear());
    const [data, setData] = useState(null);
    const [people, setPeople] = useState([]);
    const [editing, setEditing] = useState(null); // { id, values }
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState("");
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");

    const load = useCallback(async () => {
        const res = await axios.get(API, { params: { month, year } });
        setData(res.data.data);
    }, [month, year]);

    const loadPeople = async () => {
        const res = await axios.get(`${API}/account-employees`);
        setPeople(res.data.data);
    };

    const showError = (err) => setMsg(err.response?.data?.message || err.message);

    useEffect(() => { setData(null); setEditing(null); setMsg(""); load().catch(showError); }, [load]);
    useEffect(() => { loadPeople().catch(showError); }, []);

    // ella action-kum common: call → reload → message
    const run = async (action, done) => {
        setBusy(true); setMsg("");
        try { await action(); await load(); setMsg(done); }
        catch (err) { showError(err); }
        finally { setBusy(false); }
    };

    const upload = (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        if (data && !window.confirm("This will replace the draft for this month. Continue?")) return;
        const form = new FormData();
        form.append("month", month);
        form.append("year", year);
        form.append("file", file);
        run(() => axios.post(`${API}/upload`, form), "Uploaded successfully");
    };

    const selectPerson = async (id) => {
        const current = people.find((p) => p.canViewSalaryStatement);
        if (!id && !current) return;
        try {
            await axios.patch(`${API}/account-access/${id || current._id}`, { enabled: !!id });
            await loadPeople();
            setMsg("Account person updated");
        } catch (err) { showError(err); }
    };

    const approve = (body, label) => {
        if (!window.confirm(`Do you want to approve ${label}?`)) return;
        run(() => axios.post(`${API}/${data.statement._id}/approve`, body), "Approved successfully");
    };

    const removeStatement = () => {
        if (!window.confirm(`Delete the ${MONTHS[month - 1]} ${year} statement? This cannot be undone.`)) return;
        setEditing(null);
        run(() => axios.delete(`${API}/${data.statement._id}`), "Statement deleted");
    };

    const pay = (row) => {
        if (!window.confirm("Mark as PAID? You cannot edit it afterwards.")) return;
        run(() => axios.post(`${API}/rows/${row._id}/pay`), "Marked as PAID");
    };

    const save = (row) => {
        const cells = {};
        Object.entries(editing.values).forEach(([i, v]) => {
            if (v !== String(row.cells[i] ?? "")) cells[i] = v;
        });
        run(async () => {
            await axios.put(`${API}/rows/${row._id}`, { cells });
            setEditing(null);
        }, "Saved successfully");
    };

    const columns = data?.statement.columns || [];
    const rows = data?.rows || [];
    const merges = data?.statement.merges || [];
    const remarksCol = columns.findIndex((c) => /^remarks$/i.test(c));
    const selected = people.find((p) => p.canViewSalaryStatement)?._id || "";

    const query = search.trim().toLowerCase();
    const nameCol = columns.findIndex((c) => /^name$/i.test(c));
    const idCol = columns.findIndex((c) => /^emp\s*id$/i.test(c));
    const passesFilter = (r) => {
        const paid = r.paymentStatus === "PAID";
        if (filter === "paid") return paid;
        if (filter === "unpaid") return !paid;
        if (filter === "excel") return paid && r.paidBy === "As per Excel";
        if (filter === "marked") return paid && r.paidBy !== "As per Excel";
        return true;
    };
    const matches = (r) => r.type === "employee" && passesFilter(r) && (
        !query ||
        String(r.cells[nameCol] ?? "").toLowerCase().includes(query) ||
        String(r.cells[idCol] ?? "").toLowerCase() === query
    );
    const visibleRows = !query && filter === "all" ? rows : rows.filter((r) =>
        matches(r) || (r.type === "department" && rows.some((x) => x.department === r.department && matches(x)))
    );

    // Total row-la irukkura value, employees sum kooda match aagutha
    const expectedTotal = (row, i) => {
        if (row.type !== "total" || typeof row.cells[i] !== "number") return null;
        const sum = rows
            .filter((r) => r.type === "employee" && (!row.department || r.department === row.department))
            .reduce((s, r) => s + (Number(r.cells[i]) || 0), 0);
        return Math.abs(sum - row.cells[i]) > 1 ? Math.round(sum * 100) / 100 : null;
    };
    const mismatch = rows.some((r) => r.cells.some((_, i) => expectedTotal(r, i) !== null));

    const headerCells = (Tag) => columns.map((label, i) => {
        const merge = merges.find((m) => i >= m.s.c && i <= m.e.c);
        if (merge && i !== merge.s.c) return null;
        return <Tag key={i} className={i === nameCol ? "name" : undefined} colSpan={merge ? merge.e.c - merge.s.c + 1 : 1}>{label}</Tag>;
    });

    const renderRow = (row) => {
        if (row.type === "header") return null;
        if (row.type === "header") {
            if (row === rows.find((r) => r.type === "header")) return null; // thead-la irukku
            return <tr key={row._id} className="head">{headerCells("td")}<td className="status" /></tr>;
        }
        if (row.type === "department") {
            return (
                <tr key={row._id} className="dept">
                    <td colSpan={columns.length}>{row.cells[0]}</td>
                    <td className="status">
                        <button className="ss-btn small" disabled={busy}
                            onClick={() => approve({ scope: "department", department: row.department }, row.department)}>
                            Approve department
                        </button>
                    </td>
                </tr>
            );
        }

        const isEdit = editing?.id === row._id;
        const locked = row.status === "approved" && row.paymentStatus === "PAID";
        const filled = row.cells.some((v) => v !== null && v !== "");

        return (
            <tr key={row._id} className={row.type === "total" ? "total" : "emp"}>
                {columns.map((_, i) => {
                    const wrong = expectedTotal(row, i);
                    const value = row.type === "employee" && i === remarksCol ? row.paymentStatus : row.cells[i];
                    const className = [
                        i === nameCol && "name",
                        typeof value === "number" && "num",
                        wrong !== null && "wrong",
                    ].filter(Boolean).join(" ");
                    return (
                        <td key={i} className={className} title={wrong !== null ? `Employees sum: ${wrong}` : undefined}>
                            {isEdit ? (
                                <input className="ss-cell-input" value={editing.values[i]}
                                    onChange={(e) => setEditing({ ...editing, values: { ...editing.values, [i]: e.target.value } })} />
                            ) : i === remarksCol && row.type === "employee" && value ? (
                                <span className={`ss-chip ${value === "PAID" ? "ok" : "wait"}`}>{value}</span>
                            ) : value}
                        </td>
                    );
                })}
                <td className="status">
                    {filled && (
                        <>
                            {["employee", "total"].includes(row.type) && (
                                <span className={`ss-chip ${row.status === "approved" ? "ok" : ""}`}>
                                    {row.status === "approved" ? "Approved" : "Draft"}
                                </span>
                            )}
                            {row.editedBy && <div style={{ color: "#b45309" }}>Edited by HR ({row.editedBy})</div>}
                            {row.paymentStatus === "PAID" && row.paidBy && (
                                <div>Paid by {row.paidBy}{row.paidAt ? `, ${new Date(row.paidAt).toLocaleDateString("en-IN")}` : ""}</div>
                            )}
                            {row.correctionRequest?.open && (
                                <div style={{ color: "#dc2626" }}>Request ({row.correctionRequest.by}): {row.correctionRequest.message}</div>
                            )}
                            <div className="ss-actions">
                                {isEdit ? (
                                    <>
                                        <button className="ss-btn small primary" disabled={busy} onClick={() => save(row)}>Save</button>
                                        <button className="ss-btn small" onClick={() => setEditing(null)}>Cancel</button>
                                    </>
                                ) : !locked && (
                                    <>
                                        <button className="ss-btn small" disabled={busy} onClick={() => setEditing({
                                            id: row._id,
                                            values: Object.fromEntries(columns.map((_, i) => [i, String(row.cells[i] ?? "")])),
                                        })}>Edit</button>
                                        {row.status === "draft" && ["employee", "total"].includes(row.type) && (
                                            <button className="ss-btn small primary" disabled={busy}
                                                onClick={() => approve({ scope: "row", rowId: row._id }, "this row")}>Approve</button>
                                        )}
                                        {row.status === "approved" && row.type === "employee" && (
                                            <button className="ss-btn small primary" disabled={busy} onClick={() => pay(row)}>Mark PAID</button>
                                        )}
                                    </>
                                )}
                            </div>
                        </>
                    )}
                </td>
            </tr>
        );
    };

    return (
        <div className="ss">
            <style>{CSS}</style>
            <h2>Salary Statement</h2>

            <div className="ss-bar">
                <div className="ss-group">
                    <select className="ss-field" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                        {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                    </select>
                    <input className="ss-field" style={{ width: 90 }} type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} />
                    <input className="ss-field" style={{ width: 210 }} type="search" placeholder="Search name or Emp ID"
                        value={search} onChange={(e) => setSearch(e.target.value)} />
                    <select className="ss-field" value={filter} onChange={(e) => setFilter(e.target.value)}>
                        <option value="all">All</option>
                        <option value="paid">Paid (all)</option>
                        <option value="unpaid">Unpaid</option>
                        <option value="marked">Paid - marked in system</option>
                        <option value="excel">Paid - as per Excel</option>
                    </select>
                </div>
                <div className="ss-group">
                    <select className="ss-field" value={selected} onChange={(e) => selectPerson(e.target.value)}>
                        <option value="">-- Account person --</option>
                        {people.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                    </select>
                    <label className="ss-btn">
                        Upload Excel
                        <input type="file" accept=".xlsx,.xls" hidden disabled={busy} onChange={upload} />
                    </label>
                    {data && !rows.some((r) => r.approvedAt) && (
                        <button className="ss-btn" style={{ color: "#dc2626", borderColor: "#fca5a5" }} disabled={busy} onClick={removeStatement}>Delete</button>
                    )}
                    {data && <button className="ss-btn primary" disabled={busy} onClick={() => approve({ scope: "all" }, "Full sheet")}>Approve All</button>}
                </div>
            </div>

            {msg && <p className="ss-note">{msg}</p>}
            {mismatch && <p className="ss-note warn">⚠ Some totals do not match the employee sum (yellow cells).</p>}

            {!data ? <div className="ss-empty">No statement for this month.</div> : (
                <div className="ss-wrap">
                    <table>
                        <thead>
                            <tr>{headerCells("th")}<th className="status">Status</th></tr>
                        </thead>
                        <tbody>{visibleRows.map(renderRow)}</tbody>
                    </table>
                </div>
            )}
        </div>
    );
}