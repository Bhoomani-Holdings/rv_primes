import { useCallback, useEffect, useState } from "react";
import { getStaffNotifications, markStaffNotificationsRead } from "../services/staffNotificationService";

export default function useStaffNotifications(session) {
  const accessToken = session?.accessToken;
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!accessToken) {
      setError("Your staff session is unavailable. Sign in again.");
      setLoading(false);
      return;
    }
    try {
      const result = await getStaffNotifications(accessToken);
      setData({
        unreadCount: Number(result.unreadCount) || 0,
        notifications: Array.isArray(result.notifications) ? result.notifications : []
      });
      setError("");
    } catch (loadError) {
      setError(loadError.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  const retry = useCallback(() => {
    setLoading(true);
    return refresh();
  }, [refresh]);

  useEffect(() => {
    const initialRefresh = window.setTimeout(refresh, 0);
    const interval = window.setInterval(refresh, 20000);
    window.addEventListener("staff-notifications-updated", refresh);
    window.addEventListener("section-activity-updated", refresh);
    return () => {
      window.clearTimeout(initialRefresh);
      window.clearInterval(interval);
      window.removeEventListener("staff-notifications-updated", refresh);
      window.removeEventListener("section-activity-updated", refresh);
    };
  }, [refresh]);

  const markAllRead = async () => {
    if (!accessToken) return;
    await markStaffNotificationsRead(accessToken);
    await refresh();
    window.dispatchEvent(new Event("staff-notifications-updated"));
    window.dispatchEvent(new Event("section-activity-updated"));
  };

  return {
    ...(data || { unreadCount: 0, notifications: [] }),
    error,
    loading,
    refresh,
    retry,
    markAllRead
  };
}
