import { FiPhoneCall, FiX } from "react-icons/fi";
import "./SupportTicket.css";

const ticketCode = (id) => `SR-${String(id || "").slice(-8).toUpperCase()}`;

// One support request: ID, user name and subject in a row. The chat shows only while open.
export default function SupportTicket({ id, name, subject, status, isCall, isOpen, onToggle, children }) {
  const panelId = `support-chat-${id}`;

  return (
    <article id={`support-request-${id}`} className={`support-ticket${isOpen ? " is-open" : ""}`}>
      <div className="support-ticket__row">
        <span className="support-ticket__id">{ticketCode(id)}</span>
        <span className="support-ticket__name">{name}</span>
        <button type="button" className="support-ticket__subject" onClick={onToggle} aria-expanded={isOpen} aria-controls={panelId}>
          {isCall && <FiPhoneCall aria-label="Call request" />}
          {subject}
        </button>
        <span className={`support-ticket__status support-ticket__status--${String(status).toLowerCase().replace(/\s+/g, "-")}`}>{status}</span>
      </div>
      {isOpen && (
        <div className="support-ticket__panel" id={panelId}>
          <button type="button" className="support-ticket__close" onClick={onToggle}><FiX aria-hidden="true" />Close chat</button>
          {children}
        </div>
      )}
    </article>
  );
}
