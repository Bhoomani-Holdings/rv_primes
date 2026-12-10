import { API_URL } from "../config/api";

const readResponse = async (response, fallbackMessage) => {
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || fallbackMessage);
  }
  return result;
};

export const getHomeMedia = async () => {
  const response = await fetch(`${API_URL}/home-media`);
  const result = await readResponse(response, "Unable to load homepage media");
  return result.homeMedia || {};
};

export const saveHomeMediaSlot = async (slot, file, accessToken) => {
  const body = new FormData();
  body.append(slot.type === "video" ? "videos" : "photos", file);
  const response = await fetch(`${API_URL}/admin/home-media/${encodeURIComponent(slot.key)}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}` },
    body,
  });
  const result = await readResponse(response, "Unable to update homepage media");
  return result.homeMedia || {};
};

export const resetHomeMediaSlot = async (slotKey, accessToken) => {
  const response = await fetch(`${API_URL}/admin/home-media/${encodeURIComponent(slotKey)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const result = await readResponse(response, "Unable to reset homepage media");
  return result.homeMedia || {};
};

export const saveProjectCover = async (projectId, file, accessToken) => {
  const body = new FormData();
  body.append("photos", file);
  const response = await fetch(`${API_URL}/admin/projects/${projectId}/cover`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
    body,
  });
  return readResponse(response, "Unable to update project cover image");
};
