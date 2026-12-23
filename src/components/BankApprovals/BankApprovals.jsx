import { useCallback, useEffect, useState } from "react";
import { API_URL } from "../../config/api";
import "./BankApprovals.css";

const request = async (staffRole, path, options = {}) => {
  const key = staffRole === "admin" ? "adminSession" : "employeeSession";
  const session = JSON.parse(sessionStorage.getItem(key) || "null");
  const response = await fetch(`${API_URL}/staff/bank-accounts${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${session?.accessToken || ""}`,
      "Content-Type": "application/json"
    }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Unable to load bank requests.");
  return result;
};

export default function BankApprovals({ staffRole }) {
  const [status, setStatus] = useState("Pending");
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setRows(null);
    setError("");
    try {
      setRows(await request(staffRole, `?status=${status}`));
    } catch (loadError) {
      setRows([]);
      setError(loadError.message);
    }
  }, [staffRole, status]);

  useEffect(() => { load(); }, [load]);

  const review = async (row, decision) => {
    let reason = "";
    if (decision === "Rejected") {
      reason = window.prompt("Reason for rejection");
      if (reason === null) return;
    } else if (!window.confirm(`Approve this account for ${row.investorName}?`)) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      await request(staffRole, `/${row._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: decision, reason, revision: row.revision })
      });
    } catch (reviewError) {
      setError(reviewError.message);
    }
    await load();
    setBusy(false);
  };

  return (
    <section className="bank-approvals">
      <header>
        <h1>Bank Approvals</h1>
        <label>
          Status{" "}
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option>Pending</option>
            <option>Approved</option>
            <option>Rejected</option>
          </select>
        </label>
      </header>
      {error && <p className="bank-approvals__error" role="alert">{error}</p>}
      <div className="bank-approvals__scroll">
        <table>
          <thead>
            <tr>
              <th>Investor</th><th>Account holder</th><th>Bank</th><th>Branch</th><th>Bank address</th><th>Type</th><th>Account number</th><th>IFSC</th>
              <th>{status === "Pending" ? "Action" : "Reviewed by"}</th>
            </tr>
          </thead>
          <tbody>
            {rows?.map((row) => (
              <tr key={row._id}>
                <td>{row.investorName}<br /><small>{row.investorId}</small></td>
                <td>{row.accountHolderName}</td>
                <td>{row.bankName || "—"}</td>
                <td>{row.branchName || "—"}</td>
                <td>{row.bankAddress || "—"}</td>
                <td>{["Primary", "Secondary", "3rd"][row.priority - 1]}</td>
                <td>{row.accountNumber}</td>
                <td>{row.ifscCode}</td>
                <td>
                  {status === "Pending" ? (
                    <>
                      <button type="button" disabled={busy} onClick={() => review(row, "Approved")}>Approve</button>
                      <button type="button" disabled={busy} className="bank-approvals__reject" onClick={() => review(row, "Rejected")}>Reject</button>
                    </>
                  ) : row.review ? `${row.review.name} (${row.review.role})` : "Registration KYC"}
                </td>
              </tr>
            ))}
            {!rows && <tr><td colSpan="9">Loading…</td></tr>}
            {rows?.length === 0 && <tr><td colSpan="9">No {status.toLowerCase()} requests.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
