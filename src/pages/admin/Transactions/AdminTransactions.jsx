import { useEffect, useState } from "react";
import { API_URL } from "../../../config/api";
import "./AdminTransactions.css";

const REFRESH_MS = 10000;
const NEW_TRANSACTION_WINDOW_MS = 24 * 60 * 60 * 1000;
const isCompletedStatus = (status) =>
  ["completed", "done", "paid", "success", "successful"].includes(String(status || "").toLowerCase());
const isNewTransaction = (createdAt, now) => {
  const timestamp = new Date(createdAt).getTime();
  return Number.isFinite(timestamp) && timestamp <= now && now - timestamp < NEW_TRANSACTION_WINDOW_MS;
};

export default function AdminTransactions({ accessToken }) {
  const [transactions, setTransactions] = useState(null);
  const [error, setError] = useState("");
  const [selectedTransactionId, setSelectedTransactionId] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch(`${API_URL}/admin/recent-transactions?all=true`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "Unable to load transactions.");
        if (active) {
          setTransactions(result.transactions);
          setError("");
        }
      } catch (loadError) {
        if (active) setError(loadError.message);
      }
    };
    load();
    const interval = window.setInterval(load, REFRESH_MS);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", load);
    };
  }, [accessToken]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(interval);
  }, []);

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
                <tr
                  key={item.id}
                  className={item.id === selectedTransactionId
                    ? "admin-transactions__row--selected"
                    : isNewTransaction(item.date, now)
                      ? "admin-transactions__row--new"
                      : "admin-transactions__row--old"}
                  aria-selected={item.id === selectedTransactionId}
                  tabIndex={0}
                  onClick={() => setSelectedTransactionId(item.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedTransactionId(item.id);
                    }
                  }}
                >
                  <td>{item.investor}</td>
                  <td>{item.project}</td>
                  <td>₹ {item.amount.toLocaleString("en-IN")}</td>
                  <td><span className={isCompletedStatus(item.status) ? "payment-success" : "payment-pending"}>{item.status}</span></td>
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
