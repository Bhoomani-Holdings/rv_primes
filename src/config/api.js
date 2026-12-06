const configuredOrigin = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export const API_ORIGIN = configuredOrigin.replace(/\/+$/, "");
export const API_URL = `${API_ORIGIN}/api`;

export const apiAssetUrl = (path) => {
  if (!path) return "";
  if (/^(blob:|data:)/.test(path)) return path;
  if (/^https?:/.test(path)) {
    try {
      const url = new URL(path);
      if (["localhost", "127.0.0.1"].includes(url.hostname) && url.port === "5000") {
        return `${API_ORIGIN}${url.pathname}${url.search}${url.hash}`;
      }
      return path;
    } catch {
      return path;
    }
  }
  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
};
