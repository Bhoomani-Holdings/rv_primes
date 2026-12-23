const defaultOrigin = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://rv-primes-backend.onrender.com";
const configuredOrigin = import.meta.env.VITE_API_BASE_URL || defaultOrigin;

export const API_ORIGIN = configuredOrigin.replace(/\/+$/, "");
export const API_URL = `${API_ORIGIN}/api`;

export const apiAssetUrl = (path) => {
  if (!path) return "";
  if (/^(blob:|data:)/.test(path)) return path;
  if (/^https?:/.test(path)) {
    try {
      const url = new URL(path);
      if (["localhost", "127.0.0.1"].includes(url.hostname)) {
        return `${API_ORIGIN}${url.pathname}${url.search}${url.hash}`;
      }
      return path;
    } catch {
      return path;
    }
  }
  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
};
