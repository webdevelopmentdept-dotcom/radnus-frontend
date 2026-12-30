import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import EmployeeLayout from "./EmployeeLayout";

const API = `${import.meta.env.VITE_API_BASE_URL}/api/salary-statement/account`;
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

export default function AccountSalaryStatement() {
    const [months, setMonths] = useState([]);
    const [period, setPeriod] = useState(""); // "year-month"
    const [data, setData] = useState(null);
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState("");

    const showError = (err) => setMsg(err.response?.data?.message || err.message);

    useEffect(() => {
        axios.get(`${API}/months`)
            .then((res) => {
                const list = res.data.data;
                setMonths(list);
                if (list.length) setPeriod(`${list[0].year}-${list[0].month}`);
            })
            .catch(showError);
    }, []);

    const load = useCallback(async () => {
        if (!period) return;
        const [year, month] = period.split("-");
        const res = await axios.get(API, { params: { month, year } });
        setData(res.data.data);
    }, [period]);

    useEffect(() => { setData(null); setMsg(""); load().catch(showError); }, [load]);

    const run = async (action, done) => {
        setBusy(true); setMsg("");
        try { await action(); setMsg(done); }
        catch (err) { showError(err); }
        // error vandhaalum latest data kaattanum
        await load().catch(showError);
        setBusy(false);
    };

    const pay = (row) => {
        if (!window.confirm("Mark as PAID? This cannot be changed afterwards.")) return;
        run(() => axios.post(`${API}/rows/${row._id}/pay`), "Marked as PAID");
    };

    const requestCorrection = (row) => {
        const message = window.prompt("What correction do you need from HR?");
        if (!message?.trim()) return;
        run(() => axios.post(`${API}/rows/${row._id}/request`, { message }), "Request sent to HR");
    };

    const columns = data?.statement.columns || [];
    const rows = data?.rows || [];
    const merges = data?.statement.merges || [];
    const remarksCol = columns.findIndex((c) => /^remarks$/i.test(c));
    const nameCol = columns.findIndex((c) => /^name$/i.test(c));

    const headerCells = (Tag) => columns.map((label, i) => {
        const merge = merges.find((m) => i >= m.s.c && i <= m.e.c);
        if (merge && i !== merge.s.c) return null;
        return <Tag key={i} className={i === nameCol ? "name" : undefined} colSpan={merge ? merge.e.c - merge.s.c + 1 : 1}>{label}</Tag>;
    });

        const renderRow = (row) => {
        if (row.type === "header") return null;
        if (row.type === "header") {
                        if (row === rows.find((r) => r.type === "header")) return null;
            if (!rows.slice(rows.indexOf(row) + 1).some((r) => ["employee", "total"].includes(r.type))) return null;
            return <tr key={row._id} className="head">{headerCells("td")}<td className="status" /></tr>;
        }
        if (row.type === "department") {
            return (
                <tr key={row._id} className="dept">
                    <td colSpan={columns.length}>{row.cells[0]}</td>
                    <td className="status" />
                </tr>
            );
        }
        return (
            <tr key={row._id} className={row.type === "total" ? "total" : "emp"}>
                {columns.map((_, i) => {
                    const value = row.type === "employee" && i === remarksCol ? row.paymentStatus : row.cells[i];
                    const className = [i === nameCol && "name", typeof value === "number" && "num"]
                        .filter(Boolean).join(" ");
                    return (
                        <td key={i} className={className}>
                            {i === remarksCol && row.type === "employee" && value ? (
                                <span className={`ss-chip ${value === "PAID" ? "ok" : "wait"}`}>{value}</span>
                            ) : value}
                        </td>
                    );
                })}
                <td className="status">
                    {row.editedBy && <div style={{ color: "#b45309" }}>Edited by HR ({row.editedBy})</div>}
                    {row.type === "employee" && (row.paymentStatus === "PAID" ? (
                        <div>
                            Paid by {row.paidBy}
                            {row.paidAt ? `, ${new Date(row.paidAt).toLocaleDateString("en-IN")}` : ""}
                        </div>
                    ) : (
                        <>
                            {row.correctionRequest?.open && (
                                <div style={{ color: "#dc2626" }}>Request sent: {row.correctionRequest.message}</div>
                            )}
                            <div className="ss-actions">
                                <button className="ss-btn small primary" disabled={busy} onClick={() => pay(row)}>Mark PAID</button>
                                <button className="ss-btn small" disabled={busy} onClick={() => requestCorrection(row)}>Request correction</button>
                            </div>
                        </>
                    ))}
                </td>
            </tr>
        );
    };

    return (
        <EmployeeLayout pageTitle="Salary Statement">
        <div className="ss" style={{ contain: "inline-size" }}>
            <style>{CSS}</style>
            <h2>Salary Statement</h2>

            <div className="ss-bar">
                {months.length > 0 && (
                    <div className="ss-group">
                        <select className="ss-field" value={period} onChange={(e) => setPeriod(e.target.value)}>
                            {months.map((m) => (
                                <option key={m._id} value={`${m.year}-${m.month}`}>{MONTHS[m.month - 1]} {m.year}</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {msg && <p className="ss-note">{msg}</p>}

            {!data ? <div className="ss-empty">No approved statement available.</div> : (
                <div className="ss-wrap">
                    <table>
                        <thead>
                            <tr>{headerCells("th")}<th className="status">Action</th></tr>
                        </thead>
                        <tbody>{rows.map(renderRow)}</tbody>
                    </table>
                </div>
            )}
        </div>
        </EmployeeLayout>
    );
}