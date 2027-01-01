import { API_URL } from "../config/api";

const request = async (path, accessToken, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.message || `Unable to load notifications (HTTP ${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return result;
};

export const getStaffNotifications = (accessToken) =>
  request("/staff/notifications", accessToken);

export const markStaffNotificationRead = (accessToken, id) =>
  request(`/staff/notifications/${encodeURIComponent(id)}/read`, accessToken, { method: "PATCH" });

export const markStaffNotificationsRead = (accessToken) =>
  request("/staff/notifications/read-all", accessToken, { method: "PATCH" });
