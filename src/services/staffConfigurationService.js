import { API_URL } from "../config/api";

const request = async (path, { accessToken, ...options } = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.message || `Unable to load configurations (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return result;
};

export const getWhatsAppConfigurations = (accessToken) => request(
  "/admin/whatsapp-configurations",
  { accessToken }
);

export const createWhatsAppConfiguration = (accessToken, configuration) => request(
  "/admin/whatsapp-configurations",
  {
    accessToken,
    method: "POST",
    body: JSON.stringify(configuration)
  }
);
