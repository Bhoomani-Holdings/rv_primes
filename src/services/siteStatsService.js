import { API_URL } from "../config/api";

const readResponse = async (response, fallbackMessage) => {
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || fallbackMessage);
  return result;
};

const authHeaders = (accessToken) => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${accessToken}`,
});

// Public: the numbers shown on the homepage.
export const getSiteStats = async () => {
  const response = await fetch(`${API_URL}/site-stats`);
  const result = await readResponse(response, "Unable to load website statistics");
  return result.stats || {};
};

// Admin: every card with its automation state, base value and live source.
export const getAdminSiteStats = async (accessToken) => {
  const response = await fetch(`${API_URL}/admin/site-stats`, {
    headers: authHeaders(accessToken),
  });
  return readResponse(response, "Unable to load website statistics");
};

export const updateSiteStat = async (key, changes, accessToken) => {
  const response = await fetch(`${API_URL}/admin/site-stats/${encodeURIComponent(key)}`, {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify(changes),
  });
  const result = await readResponse(response, "Unable to update this statistic");
  return result.stat;
};

export const setAutomationForAll = async (automation, accessToken) => {
  const response = await fetch(`${API_URL}/admin/site-stats-automation`, {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify({ automation }),
  });
  return readResponse(response, "Unable to update automation");
};
