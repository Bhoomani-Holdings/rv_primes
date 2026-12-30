import { useEffect, useMemo, useState } from "react";
import {
  FiArrowDownCircle,
  FiArrowUpCircle,
  FiBell,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiFileText,
  FiHelpCircle,
  FiRefreshCw,
  FiSend,
  FiPhoneCall
} from "react-icons/fi";
import { RiWallet3Line } from "react-icons/ri";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../../../routes/routesPath";
import { apiAssetUrl } from "../../../config/api";
import {
  createInvestorSupportTicket,
  sendInvestorSupportMessage,
  requestInvestorCall,
  getInvestorDocuments,
  getInvestorEarnings,
  getInvestorNotifications,
  getInvestorSupportTickets,
  getInvestorTransactions,
  getInvestorWallet,
  getInvestorWithdrawals,
  markInvestorNotificationsRead,
  markInvestorNotificationRead
} from "../../../services/investorService";
import DocumentTemplate from "../../../components/DocumentTemplate/DocumentTemplate";
import SupportTicket from "../../../components/SupportTicket/SupportTicket";
import "./InvestorPortalPages.css";

const pageDetails = {
  wallet: {
    title: "Wallet",
    description: "See your available balance and recent wallet activity.",
    eyebrow: "Your funds",
    icon: RiWallet3Line
  },
  earnings: {
    title: "Earnings",
    description: "Review earnings recorded to your investor account.",
    icon: FiArrowUpCircle
  },
  withdrawals: {
    title: "Withdrawals",
    description: "View withdrawal requests associated with your account.",
    icon: FiArrowDownCircle
  },
  transactions: {
    title: "Transactions",
    description: "Review activity recorded on your investor ledger.",
    icon: FiRefreshCw
  },
  documents: {
    title: "Documents",
    description: "Review documents added to projects you invested in, along with your purchase and lease documents.",
    icon: FiFileText
  },
  notifications: {
    title: "Notifications",
    description: "Updates associated with your investor account.",
    icon: FiBell
  },
  support: {
    title: "Support",
    description: "Contact the support team and review your requests.",
    icon: FiHelpCircle
  }
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2
});
const emptyEntries = [];
const NEW_TRANSACTION_WINDOW_MS = 24 * 60 * 60 * 1000;
const formatCurrency = (amount) => currency.format(Number(amount) || 0);
const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
};
const isNewTransaction = (createdAt, now) => {
  const timestamp = new Date(createdAt).getTime();
  return Number.isFinite(timestamp) && timestamp <= now && now - timestamp < NEW_TRANSACTION_WINDOW_MS;
};

const loadPageData = async (page) => {
  switch (page) {
    case "wallet": {
      const [wallet, transactions] = await Promise.all([
        getInvestorWallet(),
        getInvestorTransactions()
      ]);
      return { ...wallet, entries: transactions.entries };
    }
    case "earnings":
      return getInvestorEarnings();
    case "withdrawals":
      return getInvestorWithdrawals();
    case "transactions":
      return getInvestorTransactions();
    case "documents":
      return getInvestorDocuments();
    case "notifications":
      return getInvestorNotifications();
    case "support":
      return getInvestorSupportTickets();
    default:
      throw new Error("Unknown investor page.");
  }
};

function PageTable({
  columns,
  rows,
  emptyMessage,
  emptyAsRow = false,
  rowClassName,
  onRowClick,
  selectedRowId
}) {
  if (rows.length === 0 && !emptyAsRow) {
    return <div className="investor-portal__empty">{emptyMessage}</div>;
  }

  return (
    <div className="investor-portal__table-wrap">
      <table className="investor-portal__table">
        <thead>
          <tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0
            ? <tr className="investor-portal__table-empty"><td colSpan={columns.length}>{emptyMessage}</td></tr>
            : rows.map((row) => (
            <tr
              key={row.id}
              className={rowClassName?.(row) || ""}
              aria-selected={onRowClick ? row.id === selectedRowId : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={onRowClick ? (event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onRowClick(row);
                }
              } : undefined}
            >
              {columns.map((column) => (
                <td key={column.key}>
                  {column.key === "status"
                    ? <span className={`investor-portal__status investor-portal__status--${String(row.status).toLowerCase().replace(/\s+/g, "-")}`}>{row.status}</span>
                    : row[column.key] || "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SummaryCard({ label, value, note, icon: Icon }) {
  return (
    <article className="investor-portal__summary-card">
      <div className="investor-portal__summary-heading">
        <span>{label}</span>
        <Icon aria-hidden="true" />
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function InvestorPortalPage({ page }) {
  const location = useLocation();
  const targetDocumentId = new URLSearchParams(location.search).get("documentId");
  // Opening a notification marks it read and goes to the page it refers to.
  const openNotification = async (notification) => {
    if (!notification.readAt) {
      try {
        await markInvestorNotificationRead(notification._id);
        window.dispatchEvent(new Event("investor-notifications-updated"));
      } catch (openError) {
        console.error("Unable to mark notification as read:", openError);
      }
    }
    if (notification.link) navigate(notification.link);
  };

  const details = pageDetails[page];
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedTransactionId, setSelectedTransactionId] = useState("");
  const [transactionNow, setTransactionNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [supportForm, setSupportForm] = useState({ subject: "", category: "Other", message: "" });
  const [supportFiles, setSupportFiles] = useState([]);
  const [supportReplies, setSupportReplies] = useState({});
  const [replyFiles, setReplyFiles] = useState({});
  const [openTicketId, setOpenTicketId] = useState("");
  const [callNotice, setCallNotice] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    loadPageData(page)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Unable to load this page.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page, reloadKey]);

  useEffect(() => {
    const interval = window.setInterval(() => setTransactionNow(Date.now()), 60000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!["notifications", "transactions"].includes(page)) return undefined;
    let active = true;
    const refreshPage = () => {
      loadPageData(page)
        .then((result) => {
          if (!active) return;
          setData(result);
          setError("");
        })
        .catch((loadError) => {
          if (active) setError(loadError.message || `Unable to refresh ${page}.`);
        });
    };
    const interval = window.setInterval(refreshPage, 15000);
    if (page === "notifications") {
      window.addEventListener("investor-notifications-updated", refreshPage);
    }
    window.addEventListener("focus", refreshPage);
    return () => {
      active = false;
      window.clearInterval(interval);
      if (page === "notifications") {
        window.removeEventListener("investor-notifications-updated", refreshPage);
      }
      window.removeEventListener("focus", refreshPage);
    };
  }, [page]);

  useEffect(() => {
    if (page !== "documents" || loading || !targetDocumentId) return;
    const target = [...window.document.querySelectorAll("[data-investor-document-id]")]
      .find((element) => element.dataset.investorDocumentId === targetDocumentId);
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [page, loading, data, targetDocumentId]);

  const entries = Array.isArray(data?.entries) ? data.entries : emptyEntries;
  const filteredEntries = useMemo(() => entries.filter((entry) => {
    const filterMatches = filter === "All" ||
      (filter === "Received" && entry.status === "Completed") ||
      (filter === "Pending" && entry.status === "Pending") ||
      entry.type === filter;
    const searchText = `${entry.description || ""} ${entry.projectName || ""} ${entry.reference || ""} ${entry.type || ""}`.toLowerCase();
    return filterMatches && searchText.includes(search.trim().toLowerCase());
  }), [entries, filter, search]);

  const transactionRows = (items) => items.map((entry) => ({
    id: entry._id || entry.reference,
    date: formatDate(entry.createdAt),
    createdAt: entry.createdAt,
    description: entry.description,
    type: entry.type,
    project: entry.projectName,
    reference: entry.reference,
    amount: `${["Investment", "Withdrawal"].includes(entry.type) ? "−" : ""}${formatCurrency(entry.amount)}`,
    status: entry.status
  }));

  const handleMarkRead = async () => {
    setBusy(true);
    setActionError("");
    try {
      await markInvestorNotificationsRead();
      window.dispatchEvent(new Event("investor-notifications-updated"));
      setReloadKey((key) => key + 1);
    } catch (actionFailure) {
      setActionError(actionFailure.message || "Unable to update notifications.");
    } finally {
      setBusy(false);
    }
  };

  const handleSupportSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setActionError("");
    try {
      const form = new FormData(); Object.entries(supportForm).forEach(([key, value]) => form.append(key, value));
      supportFiles.forEach((file) => form.append("attachments", file));
      await createInvestorSupportTicket(form);
      setSupportForm({ subject: "", category: "Other", message: "" });
      setSupportFiles([]);
      setReloadKey((key) => key + 1);
    } catch (actionFailure) {
      setActionError(actionFailure.message || "Unable to submit support request.");
    } finally {
      setBusy(false);
    }
  };

  const handleCallRequest = async () => {
    setBusy(true);
    setActionError("");
    setCallNotice("");
    try {
      await requestInvestorCall({ subject: supportForm.subject, message: supportForm.message });
      setSupportForm({ subject: "", category: "Other", message: "" });
      setCallNotice("Call request sent. Our team will call you.");
      setReloadKey((key) => key + 1);
    } catch (actionFailure) {
      setActionError(actionFailure.message || "Unable to send your call request.");
    } finally {
      setBusy(false);
    }
  };

  if (!details) return null;
  const PageIcon = details.icon;

  return (
    <main className={`investor-portal investor-portal--${page}`}>
      <div className="investor-portal__heading">
        <div>
          <span className="investor-portal__eyebrow">{details.eyebrow || "Investor account"}</span>
          <h1><PageIcon aria-hidden="true" />{details.title}</h1>
          <p>{details.description}</p>
        </div>
        {page === "notifications" && (data?.unreadCount || 0) > 0 && (
          <button className="investor-portal__button" type="button" onClick={handleMarkRead} disabled={busy}>
            {busy ? "Updating…" : "Mark all as read"}
          </button>
        )}
      </div>

      {error && (
        <div className="investor-portal__error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)}>Try again</button>
        </div>
      )}
      {actionError && <p className="investor-portal__form-error" role="alert">{actionError}</p>}
      {loading && <div className="investor-portal__loading" role="status">Loading {details.title.toLowerCase()}…</div>}

      {!loading && !error && page === "wallet" && (
        <>
          <section className="investor-wallet__balance">
            <div>
              <span>Available wallet balance</span>
              <strong>{formatCurrency(data?.summary?.availableBalance)}</strong>
              <p>Based on completed ledger entries</p>
            </div>
            <span className="investor-wallet__balance-icon"><RiWallet3Line aria-hidden="true" /></span>
          </section>
          <section className="investor-wallet__metrics">
            <SummaryCard label="Earnings received" value={formatCurrency(data?.summary?.earningsReceived)} note="Completed earnings entries" icon={FiArrowUpCircle} />
            <SummaryCard label="Pending earnings" value={formatCurrency(data?.summary?.pendingEarnings)} note="Pending ledger entries" icon={FiClock} />
            <SummaryCard label="Total withdrawn" value={formatCurrency(data?.summary?.totalWithdrawn)} note="Completed withdrawals" icon={FiArrowDownCircle} />
          </section>
          <section className="investor-portal__panel investor-wallet__controls">
            <div className="investor-portal__panel-heading">
              <div><h2>Wallet controls</h2><p>Add money or move funds to your bank</p></div>
            </div>
            <div className="investor-wallet__actions">
              <button className="investor-portal__button" type="button" disabled title="Unavailable until a secure payment provider is configured">
                <span aria-hidden="true">+</span> Add money
              </button>
              <button className="investor-portal__button" type="button" disabled title="Unavailable until a secure payment provider is configured">
                <FiCreditCard aria-hidden="true" /> Request withdrawal
              </button>
              <button className="investor-wallet__transactions-link" type="button" onClick={() => navigate(ROUTES.INVESTOR_TRANSACTIONS)}>
                View all transactions <span aria-hidden="true">→</span>
              </button>
            </div>
            <p className="investor-wallet__action-note">Adding funds and withdrawals are unavailable until a secure payment provider and ledger workflow are configured.</p>
          </section>
          <section className="investor-portal__panel investor-wallet__activity">
            <div className="investor-portal__panel-heading">
              <div><h2>Recent wallet activity</h2><p>Your latest credits and debits</p></div>
            </div>
            <PageTable
              columns={[{ key: "reference", label: "Reference" }, { key: "description", label: "Description" }, { key: "date", label: "Date" }, { key: "amount", label: "Amount" }, { key: "status", label: "Status" }]}
              rows={transactionRows(entries.slice(0, 5))}
              emptyMessage="No records yet."
              emptyAsRow
            />
          </section>
        </>
      )}

      {!loading && !error && page === "earnings" && (
        <>
          <section className="investor-portal__summary-grid investor-portal__summary-grid--three">
            <SummaryCard label="Earnings Received" value={formatCurrency(data?.summary?.received)} note="Completed earnings" icon={FiCheckCircle} />
            <SummaryCard label="Pending Earnings" value={formatCurrency(data?.summary?.pending)} note="Awaiting completion" icon={FiClock} />
            <SummaryCard label="Earning Entries" value={data?.summary?.total || 0} note="Recorded ledger entries" icon={FiCalendar} />
          </section>
          <section className="investor-portal__panel">
            <div className="investor-portal__panel-heading investor-portal__panel-heading--filters">
              <div><h2>Earning history</h2><p>Amounts and statuses come from your investor ledger</p></div>
              <select aria-label="Filter earnings" value={filter} onChange={(event) => setFilter(event.target.value)}>
                <option>All</option><option>Received</option><option>Pending</option>
              </select>
            </div>
            <PageTable
              columns={[{ key: "date", label: "Date" }, { key: "description", label: "Description" }, { key: "project", label: "Project" }, { key: "amount", label: "Amount" }, { key: "status", label: "Status" }]}
              rows={transactionRows(filteredEntries)}
              emptyMessage="No earnings match this view."
            />
          </section>
        </>
      )}

      {!loading && !error && page === "withdrawals" && (
        <>
          <section className="investor-portal__summary-grid investor-portal__summary-grid--three">
            <SummaryCard label="Available Balance" value={formatCurrency(data?.availableBalance)} note="Calculated from completed ledger entries" icon={FiCreditCard} />
            <SummaryCard label="Withdrawal Requests" value={data?.withdrawals?.length || 0} note="Requests associated with your account" icon={FiArrowDownCircle} />
            <SummaryCard label="Payment Actions" value="Unavailable" note="No payment provider is configured" icon={FiHelpCircle} />
          </section>
          <section className="investor-portal__panel">
            <div className="investor-portal__panel-heading"><div><h2>Withdrawal history</h2><p>Only saved withdrawal requests are shown</p></div></div>
            <PageTable
              columns={[{ key: "date", label: "Requested" }, { key: "reference", label: "Reference" }, { key: "amount", label: "Amount" }, { key: "status", label: "Status" }]}
              rows={(data?.withdrawals || []).map((item) => ({
                id: item._id || item.reference,
                date: formatDate(item.requestedAt),
                reference: item.reference,
                amount: formatCurrency(item.amount),
                status: item.status
              }))}
              emptyMessage="No withdrawal requests have been recorded."
            />
          </section>
          <p className="investor-portal__notice"><FiHelpCircle aria-hidden="true" /> Withdrawal requests are unavailable until a secure payment provider and ledger workflow are configured.</p>
        </>
      )}

      {!loading && !error && page === "transactions" && (
        <section className="investor-portal__panel">
          <div className="investor-portal__panel-heading investor-portal__panel-heading--filters">
            <div><h2>Transaction history</h2><p>Investor-specific ledger records only</p></div>
            <div className="investor-portal__filters">
              <input aria-label="Search transactions" placeholder="Search transactions" value={search} onChange={(event) => setSearch(event.target.value)} />
              <select aria-label="Filter transaction type" value={filter} onChange={(event) => setFilter(event.target.value)}>
                {["All", "Investment", "Earning", "Deposit", "Withdrawal"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
          </div>
          <PageTable
            columns={[{ key: "date", label: "Date" }, { key: "description", label: "Description" }, { key: "type", label: "Type" }, { key: "project", label: "Project" }, { key: "reference", label: "Reference" }, { key: "amount", label: "Amount" }, { key: "status", label: "Status" }]}
            rows={transactionRows(filteredEntries)}
            emptyMessage="No transactions match this view."
            selectedRowId={selectedTransactionId}
            onRowClick={(row) => setSelectedTransactionId(row.id)}
            rowClassName={(row) => row.id === selectedTransactionId
              ? "investor-portal__transaction-row--selected"
              : isNewTransaction(row.createdAt, transactionNow)
                ? "investor-portal__transaction-row--new"
                : "investor-portal__transaction-row--old"}
          />
        </section>
      )}

      {!loading && !error && page === "documents" && (
        <div className="investor-portal__documents-layout">
          <section className="investor-portal__documents-col investor-portal__documents-col--property">
            <div className="investor-portal__panel-heading">
              <div>
                <h2>Property documents</h2>
                <p>Project documents for properties you bought or leased, filled with your investor details</p>
              </div>
            </div>
            {(data?.propertyDocuments || []).length === 0
              ? (
                <div className="investor-portal__empty">
                  No property documents yet. After you buy or lease a project and complete payment, its document appears here with your details filled in.
                </div>
              )
              : (
                <div className="investor-portal__property-doc-list">
                  {data.propertyDocuments.map((doc, index) => (
                    <div
                      className={`investor-portal__property-doc-item ${doc.documentId === targetDocumentId ? "is-new-document" : ""}`}
                      data-investor-document-id={doc.documentId || undefined}
                      key={doc.id}
                    >
                    <article className="investor-portal__property-doc">
                      <div className="investor-portal__property-doc-icon" aria-hidden="true">DOCX</div>
                      <div className="investor-portal__property-doc-body">
                        <h3>{doc.name}</h3>
                        {doc.documentId === targetDocumentId && <p className="investor-portal__new-document-badge">Newly added document</p>}
                        <p>
                          {doc.projectName}
                          {doc.location ? ` · ${doc.location}` : ""}
                          {doc.unit ? ` · ${doc.unit}` : ""}
                        </p>
                        <ul>
                          <li><span>Type</span><strong>{doc.mode}</strong></li>
                          <li><span>Units</span><strong>{doc.units}</strong></li>
                          <li><span>Invested</span><strong>{formatCurrency(doc.investedAmount)}</strong></li>
                          <li><span>Status</span><strong>{doc.status}</strong></li>
                          <li><span>Purchased</span><strong>{formatDate(doc.purchasedAt)}</strong></li>
                        </ul>
                        <p className="investor-portal__property-doc-note">
                          Document uploaded for this project, filled with your investor profile and payment details.
                        </p>
                      </div>
                    </article>
                    {doc.documentUrl
                      ? (
                        <DocumentTemplate
                          title={doc.name}
                          readOnly
                          showInvestor={false}
                          defaultOpen={doc.documentId === targetDocumentId || index === 0}
                          project={doc.project || {}}
                          holding={doc}
                          investor={data.investor}
                          documentUrl={doc.documentUrl}
                          documentName={doc.documentName}
                          fileName={doc.name.replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/ +/g, "_")}
                        />
                      )
                      : <p className="investor-portal__property-doc-note">The {doc.mode.toLowerCase()} document for this project has not been uploaded yet. It will appear here, filled with your details, as soon as it is added.</p>}
                    </div>
                  ))}
                </div>
              )}
          </section>
          <section className="investor-portal__documents-col investor-portal__documents-col--project">
            <div className="investor-portal__panel-heading">
              <div>
                <h2>Project documents</h2>
                <p>Documents added to projects in your investment portfolio</p>
              </div>
            </div>
            {(data?.projectDocuments || []).length === 0
              ? <div className="investor-portal__empty">No project documents have been added for your investments yet.</div>
              : (
                <div className="investor-portal__property-doc-list">
                  {data.projectDocuments.map((doc) => (
                    <article
                      className={`investor-portal__property-doc investor-portal__project-document ${doc.id === targetDocumentId ? "is-new-document" : ""}`}
                      data-investor-document-id={doc.id}
                      key={doc.id}
                    >
                      <div className="investor-portal__property-doc-icon" aria-hidden="true">FILE</div>
                      <div className="investor-portal__property-doc-body">
                        <h3>{doc.name}</h3>
                        {doc.id === targetDocumentId && <p className="investor-portal__new-document-badge">Newly added document</p>}
                        <p>{doc.projectName}{doc.category ? ` · ${doc.category}` : ""}</p>
                        <a href={apiAssetUrl(doc.url)} target="_blank" rel="noopener noreferrer">
                          Open document →
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              )}
          </section>
        </div>
      )}

      {!loading && !error && page === "notifications" && (
        <section className="investor-portal__panel">
          {(data?.notifications || []).length === 0
            ? <div className="investor-portal__empty">You have no notifications.</div>
            : <div className="investor-portal__notification-list">
              {data.notifications.map((notification) => (
                <article
                  className={`investor-portal__notification is-clickable ${notification.readAt ? "" : "is-unread"}`}
                  key={notification._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openNotification(notification)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openNotification(notification);
                    }
                  }}
                >
                  <span><FiBell aria-hidden="true" /></span>
                  <div>
                    <h2>{notification.title}</h2>
                    <p>{notification.message}</p>
                    <small>{formatDate(notification.createdAt)}</small>
                    {notification.link && <em className="investor-portal__notification-open">Open details →</em>}
                  </div>
                  {!notification.readAt && <b>New</b>}
                </article>
              ))}
            </div>}
        </section>
      )}

      {!loading && !error && page === "support" && (
        <div className="investor-portal__support-grid">
          <section className="investor-portal__panel">
            <div className="investor-portal__panel-heading"><div><h2>Submit a request</h2><p>Your request will be linked to your account</p></div></div>
            <form className="investor-portal__support-form" onSubmit={handleSupportSubmit}>
              <label>Subject<input required minLength={3} maxLength={120} value={supportForm.subject} onChange={(event) => setSupportForm({ ...supportForm, subject: event.target.value })} /></label>
              <label>Category<select value={supportForm.category} onChange={(event) => setSupportForm({ ...supportForm, category: event.target.value })}>
                {["Account", "Documents", "Investments", "Payments", "Other"].map((category) => <option key={category}>{category}</option>)}
              </select></label>
              <label>Message<textarea required minLength={5} maxLength={2000} rows={5} value={supportForm.message} onChange={(event) => setSupportForm({ ...supportForm, message: event.target.value })} /></label>
              <label>Attach files (up to 3, 10 MB each)<input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.txt" onChange={(event) => setSupportFiles(Array.from(event.target.files || []).slice(0, 3))} /></label>
              {supportFiles.length > 0 && <small>{supportFiles.map((file) => file.name).join(", ")}</small>}
              <div className="investor-portal__support-actions">
                <button className="investor-portal__button" type="submit" disabled={busy}><FiSend aria-hidden="true" />{busy ? "Please wait…" : "Submit request"}</button>
                <button className="investor-portal__button investor-portal__button--call" type="button" disabled={busy} onClick={handleCallRequest}><FiPhoneCall aria-hidden="true" />Request call</button>
              </div>
              {callNotice && <p className="investor-portal__call-notice" role="status">{callNotice}</p>}
            </form>
          </section>
          <section className="investor-portal__panel">
            <div className="investor-portal__panel-heading"><div><h2>Your requests</h2><p>Support tickets submitted from this account</p></div></div>
            {(data?.tickets || []).length === 0
              ? <div className="investor-portal__empty">You have not submitted any support requests.</div>
              : <div className="investor-portal__ticket-list">
                {data.tickets.map((ticket) => (
                  <SupportTicket
                    key={ticket._id}
                    id={ticket._id}
                    name={ticket.investorName}
                    subject={ticket.subject}
                    status={ticket.status}
                    isCall={ticket.type === "call"}
                    isOpen={openTicketId === ticket._id}
                    onToggle={() => setOpenTicketId(openTicketId === ticket._id ? "" : ticket._id)}
                  >
                    <p>{ticket.category}, {formatDate(ticket.createdAt)}</p>
                    {!ticket.messages?.length && <p>{ticket.message}</p>}
                    <div className="support-conversation">
                      <strong>Conversation</strong>
                      {(ticket.messages || []).map((item) => <div className={`support-message ${item.senderRole === "investor" ? "is-mine" : ""}`} key={item.id || item.createdAt}><b>{item.senderName || item.senderRole}</b><p>{item.message}</p><small>{formatDate(item.createdAt)}</small>{(item.attachments || []).map((file) => <a key={file.url} href={apiAssetUrl(file.url)} target="_blank" rel="noreferrer">{file.name}</a>)}</div>)}
                      <form onSubmit={async (event) => { event.preventDefault(); setBusy(true); setActionError(""); try { await sendInvestorSupportMessage(ticket._id, supportReplies[ticket._id] || "", replyFiles[ticket._id] || []); setSupportReplies({ ...supportReplies, [ticket._id]: "" }); setReplyFiles({ ...replyFiles, [ticket._id]: [] }); setReloadKey((key) => key + 1); } catch (failure) { setActionError(failure.message || "Unable to send message."); } finally { setBusy(false); } }}>
                        <textarea rows={2} placeholder="Write a reply…" value={supportReplies[ticket._id] || ""} onChange={(event) => setSupportReplies({ ...supportReplies, [ticket._id]: event.target.value })} />
                        <input type="file" multiple onChange={(event) => setReplyFiles({ ...replyFiles, [ticket._id]: Array.from(event.target.files || []).slice(0, 3) })} />
                        <button className="investor-portal__button" type="submit" disabled={busy}><FiSend />Send reply</button>
                      </form>
                    </div>
                  </SupportTicket>
                ))}
              </div>}
          </section>
        </div>
      )}
    </main>
  );
}

export default InvestorPortalPage;

export const InvestorWalletPage = () => <InvestorPortalPage page="wallet" />;
export const InvestorEarningsPage = () => <InvestorPortalPage page="earnings" />;
export const InvestorWithdrawalsPage = () => <InvestorPortalPage page="withdrawals" />;
export const InvestorTransactionsPage = () => <InvestorPortalPage page="transactions" />;
export const InvestorDocumentsPage = () => <InvestorPortalPage page="documents" />;
export const InvestorNotificationsPage = () => <InvestorPortalPage page="notifications" />;
export const InvestorSupportPage = () => <InvestorPortalPage page="support" />;
