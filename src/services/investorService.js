import { API_URL, apiAssetUrl } from "../config/api";

const request = async (path, options = {}) => {
  let session;
  try {
    session = JSON.parse(sessionStorage.getItem("investorSession") || "null");
  } catch (error) {
    console.error("Unable to read investor session:", error);
    throw new Error("Unable to read investor session. Sign in again.");
  }
  if (!session?.accessToken) throw new Error("Your investor session is missing. Sign in again.");

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      ...(options.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) {
      sessionStorage.removeItem("investorSession");
      window.dispatchEvent(new Event("investor-session-expired"));
    }
    throw new Error(result.message || `Unable to load investor data (${response.status}).`);
  }
  return result;
};

export const getInvestorWallet = () => request("/investor/wallet");
export const getInvestorInvestments = () => request("/investor/investments");
export const getInvestorEarnings = () => request("/investor/earnings");
export const getInvestorTransactions = () => request("/investor/transactions");
export const getInvestorWithdrawals = () => request("/investor/withdrawals");
export const getInvestorDocuments = () => request("/investor/documents");
export const getInvestorNotifications = () => request("/investor/notifications");
export const markInvestorNotificationRead = (id) =>
  request(`/investor/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" });
export const markInvestorNotificationsRead = () => request("/investor/notifications/read-all", {
  method: "PATCH"
});
export const getInvestorSupportTickets = () => request("/investor/support");
export const createInvestorSupportTicket = (ticket) => request("/investor/support", {
  method: "POST", body: ticket instanceof FormData ? ticket : JSON.stringify(ticket)
});
export const requestInvestorCall = (details) => request("/investor/support/call-request", {
  method: "POST", body: JSON.stringify(details)
});
export const sendInvestorSupportMessage = (ticketId, message, files) => {
  const form = new FormData(); form.append("message", message || "");
  [...files].forEach((file) => form.append("attachments", file));
  return request(`/investor/support/${ticketId}/messages`, { method: "POST", body: form });
};

export const uploadInvestorProfilePicture = (file) => {
  const form = new FormData();
  form.append("profilePicture", file);
  return request("/investor/profile-picture", { method: "POST", body: form });
};

export const changeInvestorPassword = (details) =>
  request("/investor/change-password", { method: "POST", body: JSON.stringify(details) });

export const getInvestorAccessStatus = () => request("/investor/access-status");
export const processInvestorSelfPayment = (payload) => request("/investor/process-payment", {
  method: "POST",
  body: JSON.stringify(payload)
});

export const getInvestorBankAccounts = () => request("/investor/bank-accounts");
export const saveInvestorBankAccount = (account, id) => request(`/investor/bank-accounts${id ? `/${id}` : ""}`, {
  method: id ? "PATCH" : "POST",
  body: JSON.stringify(account)
});
export const setInvestorBankPriority = (id, priority) => request(`/investor/bank-accounts/${id}/priority`, {
  method: "PATCH",
  body: JSON.stringify({ priority })
});
export const deleteInvestorBankAccount = (id) => request(`/investor/bank-accounts/${id}`, { method: "DELETE" });

export const investorDocumentUrl = (url) => {
  if (!url) return "";
  return apiAssetUrl(url);
};

export const getInvestorPaymentConfig = () => request("/investor/payment/config");
export const createRazorpayOrder = (lines) => request("/investor/razorpay/order", {
  method: "POST",
  body: JSON.stringify({ lines })
});
export const verifyRazorpayPayment = (payload) => request("/investor/razorpay/verify", {
  method: "POST",
  body: JSON.stringify(payload)
});

export const getInvestorSellRequests = () => request("/investor/sell-requests");
export const createInvestorSellRequest = (projectId, units) => request("/investor/sell-requests", {
  method: "POST",
  body: JSON.stringify({ projectId, units }),
});
