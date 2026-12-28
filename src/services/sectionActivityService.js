import { API_URL } from "../config/api";

// Badge counts for the sidebar elements. Each call returns { section: unreadCount }.
const authHeaders = (token) => ({ Authorization: `Bearer ${token}` });

const readCounts = async (response, fallbackMessage) => {
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || fallbackMessage);
  return result.counts || {};
};

export const getAdminSectionCounts = async (token) =>
  readCounts(
    await fetch(`${API_URL}/section-activity/admin`, { headers: authHeaders(token) }),
    "Unable to load section activity"
  );

export const markAdminSectionRead = async (token, section) =>
  readCounts(
    await fetch(`${API_URL}/section-activity/admin/${encodeURIComponent(section)}/read`, {
      method: "PATCH",
      headers: authHeaders(token),
    }),
    "Unable to update section activity"
  );

export const getInvestorSectionCounts = async (token) =>
  readCounts(
    await fetch(`${API_URL}/investor/section-activity`, { headers: authHeaders(token) }),
    "Unable to load section activity"
  );

export const markInvestorSectionRead = async (token, section) =>
  readCounts(
    await fetch(`${API_URL}/investor/section-activity/${encodeURIComponent(section)}/read`, {
      method: "PATCH",
      headers: authHeaders(token),
    }),
    "Unable to update section activity"
  );
