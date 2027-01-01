import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Navigate } from "react-router-dom";
import { FiClock, FiMail, FiRefreshCw, FiSend } from "react-icons/fi";
import { ROUTES } from "../../../routes/routesPath";
import { apiAssetUrl } from "../../../config/api";
import { getStaffSupportRequests, sendStaffSupportMessage, updateStaffSupportStatus } from "../../../services/staffSupportService";
import SupportTicket from "../../../components/SupportTicket/SupportTicket";
import "./InvestorSupportRequests.css";

const readStoredSession = (key) => {
  try {
    return JSON.parse(sessionStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};

const formatDate = (value) => {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date)
    : "—";
};

export default function InvestorSupportRequests({ staffRole }) {
  const [searchParams] = useSearchParams();
  const requestedId = searchParams.get("requestId");
  const isAdmin = staffRole === "admin";
  const sessionKey = isAdmin ? "adminSession" : "employeeSession";
  const [session, setSession] = useState(() => readStoredSession(sessionKey));
  const [requests, setRequests] = useState(() => session?.accessToken ? null : []);
  const loading = Boolean(session?.accessToken && requests === null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [replies, setReplies] = useState({});
  const [replyFiles, setReplyFiles] = useState({});
  const [busyTicket, setBusyTicket] = useState("");
  const [openTicketId, setOpenTicketId] = useState("");

  useEffect(() => {
    if (!requestedId || !Array.isArray(requests)) return;
    const requestedTicket = requests.find((request) => String(request.id) === requestedId);
    if (requestedTicket) setOpenTicketId(requestedId);
  }, [requestedId, requests]);

  useEffect(() => {
    if (!requestedId || openTicketId !== requestedId) return;
    document.getElementById(`support-request-${requestedId}`)?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, [openTicketId, requestedId]);

  useEffect(() => {
    if (!session?.accessToken) return undefined;

    let active = true;
    getStaffSupportRequests(session.accessToken)
      .then((result) => {
        if (!Array.isArray(result.requests)) {
          throw new Error("The server returned an invalid support request list.");
        }
        if (active) setRequests(result.requests);
      })
      .catch((loadError) => {
        if (!active) return;
        if (loadError.status === 401) {
          sessionStorage.removeItem(sessionKey);
          setSession(null);
        }
        setRequests([]);
        setError(loadError.message || "Unable to load investor support requests.");
      });

    return () => { active = false; };
  }, [session, sessionKey, reloadKey]);

  if (!session?.accessToken) return <Navigate to={ROUTES.EMPLOYEE_LOGIN} replace />;

  return (
    <main className={`staff-support${isAdmin ? " staff-support--admin" : staffRole === "employee" ? " staff-support--employee" : " staff-support--manager"}`}>
      <header className="staff-support__heading">
        <div>
          <span className="staff-support__eyebrow">Investor support</span>
          <h1>Support requests</h1>
          <p>All requests submitted by investors.</p>
        </div>
        <div className="staff-support__actions">
          <button
            className="staff-support__refresh"
            type="button"
            onClick={() => {
              setRequests(null);
              setError("");
              setReloadKey((key) => key + 1);
            }}
            disabled={loading}
          >
            <FiRefreshCw aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      {error && (
        <div className="staff-support__error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => {
            setRequests(null);
            setError("");
            setReloadKey((key) => key + 1);
          }}>Try again</button>
        </div>
      )}
      {loading ? (
        <div className="staff-support__state" role="status">Loading investor support requests…</div>
      ) : requests.length === 0 ? (
        <div className="staff-support__state">No investor support requests have been submitted yet.</div>
      ) : (
        <div className="staff-support__list">
          {requests.map((request) => (
            <SupportTicket
              key={request.id}
              id={request.id}
              name={request.investor?.fullName || "Investor"}
              subject={request.subject}
              status={request.status}
              isCall={request.type === "call"}
              isOpen={openTicketId === request.id}
              onToggle={() => setOpenTicketId(openTicketId === request.id ? "" : request.id)}
            >
              <span className="staff-support__category">{request.category}</span>
              {request.type === "call" && request.investor?.mobileNumber && (
                <a className="staff-support__call" href={`tel:${request.investor.mobileNumber}`}>Call {request.investor.mobileNumber}</a>
              )}
              {!request.messages?.length && <p className="staff-support__message">{request.message}</p>}
              <section className="staff-support__conversation"><h3>Conversation</h3>
                {(request.messages || []).map((item) => <div className="staff-support__message-item" key={item.id || item.createdAt}><strong>{item.senderName || item.senderRole}</strong><p>{item.message}</p><small>{formatDate(item.createdAt)}</small>{(item.attachments || []).map((file) => <a key={file.url} href={apiAssetUrl(file.url)} target="_blank" rel="noreferrer">{file.name}</a>)}</div>)}
                <form onSubmit={async (event) => { event.preventDefault(); setBusyTicket(request.id); try { await sendStaffSupportMessage(session.accessToken, request.id, replies[request.id] || "", replyFiles[request.id] || []); setReplies({ ...replies, [request.id]: "" }); setReplyFiles({ ...replyFiles, [request.id]: [] }); setReloadKey((key) => key + 1); } catch (failure) { setError(failure.message || "Unable to send reply."); } finally { setBusyTicket(""); } }}>
                  <textarea rows={2} placeholder="Reply to investor…" value={replies[request.id] || ""} onChange={(event) => setReplies({ ...replies, [request.id]: event.target.value })} />
                  <input type="file" multiple onChange={(event) => setReplyFiles({ ...replyFiles, [request.id]: Array.from(event.target.files || []).slice(0, 3)})} />
                  <button type="submit" disabled={busyTicket === request.id}><FiSend />{busyTicket === request.id ? "Sending…" : "Send reply"}</button>
                  <select aria-label="Update ticket status" value={request.status} onChange={async (event) => { try { await updateStaffSupportStatus(session.accessToken, request.id, event.target.value); setReloadKey((key) => key + 1); } catch (failure) { setError(failure.message || "Unable to update status."); } }}><option>Open</option><option>In Progress</option><option>Resolved</option></select>
                </form>
              </section>
              <footer className="staff-support__request-footer">
                <div>
                  <strong>{request.investor?.fullName || "Investor"}</strong>
                  {request.investor?.investorId && <span>{request.investor.investorId}</span>}
                </div>
                {request.investor?.email ? (
                  <a href={`mailto:${request.investor.email}`} aria-label={`Email ${request.investor.fullName || "investor"}`}>
                    <FiMail aria-hidden="true" />
                    {request.investor.email}
                  </a>
                ) : (
                  <span><FiMail aria-hidden="true" />Email unavailable</span>
                )}
                <span><FiClock aria-hidden="true" />{formatDate(request.submittedAt)}</span>
              </footer>
            </SupportTicket>
          ))}
        </div>
      )}
    </main>
  );
}
