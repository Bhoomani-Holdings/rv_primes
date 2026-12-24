import { useEffect, useState } from "react";
import { API_URL } from "../../config/api";
import "./RecentTransactions.css";

const REFRESH_MS = 10000;

function RecentTransactions({ accessToken, onViewAll }) {
  const [transactions, setTransactions] = useState(null);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch(`${API_URL}/admin/recent-transactions`, {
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
    const timer = window.setInterval(load, REFRESH_MS);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [accessToken]);

  const rows = showAll ? transactions || [] : (transactions || []).slice(0, 5);

  return (
    <div className="dashboard-card transactions-card">
      <div className="transactions-card__header">
        <h3>Recent Transactions</h3>
        {onViewAll && (
          <button type="button" className="view-link transactions-card__view-all" onClick={onViewAll}>View All</button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {!transactions && !error && <p>Loading transactions…</p>}
      {transactions?.length === 0 && <p>No investments yet.</p>}
      {rows.length > 0 && (
        <ul className="transactions-list">
          {rows.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{item.investor}</strong>
                <span>{item.project}</span>
              </div>
              <div className="transactions-list__end">
                <strong>₹ {item.amount.toLocaleString("en-IN")}</strong>
                <span>
                  <span className={item.status === "Completed" ? "payment-success" : "payment-pending"}>{item.status}</span>
                  {" "}{new Date(item.date).toLocaleDateString("en-IN")}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {!onViewAll && transactions?.length > 5 && (
        <button type="button" className="view-link" onClick={() => setShowAll((value) => !value)}>
          {showAll ? "Show Less" : "View All Transactions"}
        </button>
      )}
    </div>
  );
}

export default RecentTransactions;
