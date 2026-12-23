import { useEffect, useState } from "react";
import { API_URL } from "../../../config/api";
import "./AdminTransactions.css";

export default function AdminTransactions({ accessToken }) {
  const [transactions, setTransactions] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/admin/recent-transactions?all=true`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "Unable to load transactions.");
        if (active) setTransactions(result.transactions);
      })
      .catch((loadError) => { if (active) setError(loadError.message); });
    return () => { active = false; };
  }, [accessToken]);

  return (
    <section className="admin-transactions">
      <h2>Transactions</h2>
      {error && <p role="alert">{error}</p>}
      {!transactions && !error && <p>Loading transactions…</p>}
      {transactions?.length === 0 && <p>No investments yet.</p>}
      {transactions?.length > 0 && (
        <div className="admin-transactions__scroll">
          <table>
            <thead>
              <tr><th>Investor</th><th>Project</th><th>Amount</th><th>Status</th><th>Date</th></tr>
            </thead>
            <tbody>
              {transactions.map((item) => (
                <tr key={item.id}>
                  <td>{item.investor}</td>
                  <td>{item.project}</td>
                  <td>₹ {item.amount.toLocaleString("en-IN")}</td>
                  <td><span className={item.status === "Completed" ? "payment-success" : "payment-pending"}>{item.status}</span></td>
                  <td>{new Date(item.date).toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
