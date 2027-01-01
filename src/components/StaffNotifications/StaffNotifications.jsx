import { useState } from "react";
import { FiBell, FiCheck } from "react-icons/fi";
import "./StaffNotifications.css";

const formatDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date)
    : "";
};

const canOpenRelatedRecord = (title) =>
  ["New project added", "New Investor submitted basic details", "Investor completed KYC details", "Investor requested a call"]
    .includes(title);

export default function StaffNotifications({
  notifications = [],
  unreadCount = 0,
  error = "",
  loading = false,
  onRetry,
  onMarkAllRead,
  onOpen
}) {
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const markAllRead = async () => {
    setBusy(true);
    setActionError("");
    try {
      await onMarkAllRead?.();
    } catch (markError) {
      setActionError(markError.message || "Unable to update notifications.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="staff-notifications">
      <header className="staff-notifications__header">
        <div>
          <h1>Notifications</h1>
          <p>
            {loading
              ? "Loading notifications..."
              : error
                ? "Notification status unavailable"
                : unreadCount
                  ? `${unreadCount} unread`
                  : "You’re all caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={markAllRead} disabled={busy}>
            <FiCheck aria-hidden="true" /> {busy ? "Updating..." : "Mark all as read"}
          </button>
        )}
      </header>
      {error && (
        <div className="staff-notifications__error" role="alert">
          <span>{error}</span>
          {onRetry && (
            <button type="button" onClick={onRetry} disabled={loading}>
              {loading ? "Retrying..." : "Retry"}
            </button>
          )}
        </div>
      )}
      {actionError && <p className="staff-notifications__error" role="alert">{actionError}</p>}
      {loading && notifications.length === 0 ? (
        <div className="staff-notifications__empty" role="status">Loading notifications...</div>
      ) : error && notifications.length === 0 ? null : notifications.length === 0 ? (
        <div className="staff-notifications__empty">No notifications yet.</div>
      ) : (
        <div className="staff-notifications__list">
          {notifications.map((notification) => (
            <article
              className={`staff-notifications__item is-clickable${notification.readAt ? "" : " is-unread"}`}
              key={notification._id}
              role="button"
              tabIndex={0}
              onClick={() => onOpen?.(notification)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onOpen?.(notification);
                }
              }}
            >
              <span className="staff-notifications__icon"><FiBell aria-hidden="true" /></span>
              <div>
                <h2>{notification.title}</h2>
                <p>{notification.message}</p>
                <time dateTime={notification.createdAt}>{formatDate(notification.createdAt)}</time>
                {(notification.link || canOpenRelatedRecord(notification.title)) && (
                  <span className="staff-notifications__open">Open details →</span>
                )}
              </div>
              {!notification.readAt && <b>New</b>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
