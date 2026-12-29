import { API_URL } from "../config/api";

export const getDashboardData = async () => {
  const response = await fetch(`${API_URL}/dashboard`);

  if (!response.ok) {
    throw new Error("Failed to fetch dashboard data");
  }

  return response.json();
};

export const getProjects = async () => {
  const response = await fetch(`${API_URL}/projects`);

  if (!response.ok) {
    throw new Error("Failed to fetch projects");
  }

  return response.json();
};

export const getProjectById = async (projectId) => {
  const projects = await getProjects();
  const project = projects.find((item) => String(item.id ?? item._id) === String(projectId));

  if (!project) {
    const error = new Error("Project not found");
    error.status = 404;
    throw error;
  }

  return project;
};

export const getCareerPosts = async () => {
  const response = await fetch(`${API_URL}/careers`);

  if (!response.ok) {
    const message = response.status === 404
      ? "The Careers API is not available. Restart the backend server and try again."
      : "Failed to fetch career posts";
    throw new Error(message);
  }

  const careers = await response.json();
  return [...careers].sort((first, second) => {
    const firstCreated = Date.parse(first.createdAt || "") || 0;
    const secondCreated = Date.parse(second.createdAt || "") || 0;
    return secondCreated - firstCreated || Number(second.id || 0) - Number(first.id || 0);
  });
};

export const createCareerPost = async (career) => {
  const response = await fetch(`${API_URL}/careers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(career)
  });

  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("application/json") ? await response.json() : {};
  if (!response.ok) {
    const message = response.status === 404
      ? "The Careers API is not available. Restart the backend server and try again."
      : result.message || "Failed to create career post";
    throw new Error(message);
  }

  return result;
};

export const updateCareerPost = async (careerId, career) => {
  const response = await fetch(`${API_URL}/careers/${careerId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(career)
  });

  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("application/json") ? await response.json() : {};
  if (!response.ok) {
    const message = response.status === 404
      ? result.message || "Career opening not found."
      : result.message || "Failed to update career post";
    throw new Error(message);
  }

  return result;
};

export const closeCareerPost = async (careerId) => {
  const response = await fetch(`${API_URL}/careers/${careerId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "Closed" })
  });

  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("application/json") ? await response.json() : {};
  if (!response.ok) {
    throw new Error(result.message || "Unable to close career position");
  }

  return result;
};

export const createCareerApplication = async (careerId, application) => {
  const formData = new FormData();
  formData.append("fullName", application.fullName);
  formData.append("email", application.email);
  formData.append("phone", application.phone);
  formData.append("experience", application.experience);
  formData.append("currentCTC", application.currentCTC);
  formData.append("linkedin", application.linkedin);
  formData.append("resume", application.resume);

  const response = await fetch(`${API_URL}/careers/${careerId}/applications`, {
    method: "POST",
    body: formData
  });
  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("application/json") ? await response.json() : {};

  if (!response.ok) {
    throw new Error(result.message || `Unable to submit application (${response.status})`);
  }

  return result;
};

export const getCareerApplications = async (careerId) => {
  const response = await fetch(`${API_URL}/careers/${careerId}/applications`);
  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("application/json")
    ? await response.json()
    : null;
  if (!response.ok) {
    const message = result?.message || (response.status === 404
      ? "Applicants API route is unavailable. Restart the backend server and try again."
      : "Unable to load career applicants. Check that the backend server is running.");
    throw new Error(message);
  }
  if (!Array.isArray(result)) throw new Error("The server returned an invalid applicants response.");
  return result;
};

export const createProject = async ({
  project,
  photos,
  videos,
  projectDocument,
  defaultVideo,
  galleryPhotos = [],
  galleryVideos = [],
  vaultDocuments = []
}) => {
  const formData = new FormData();
  formData.append("project", JSON.stringify(project));
  photos.forEach((photo) => formData.append("photos", photo));
  videos.forEach((video) => formData.append("videos", video));
  if (defaultVideo) formData.append("defaultVideo", defaultVideo);
  galleryPhotos.forEach(({ file }) => formData.append("galleryPhotos", file));
  galleryVideos.forEach(({ file }) => formData.append("galleryVideos", file));
  vaultDocuments.forEach(({ file }) => formData.append("vaultDocuments", file));
  if (galleryPhotos.length > 0) {
    formData.append("galleryPhotoIndices", JSON.stringify(galleryPhotos.map(({ index }) => index)));
  }
  if (galleryVideos.length > 0) {
    formData.append("galleryVideoIndices", JSON.stringify(galleryVideos.map(({ index }) => index)));
  }
  if (vaultDocuments.length > 0) {
    formData.append("vaultDocumentIndices", JSON.stringify(vaultDocuments.map(({ index }) => index)));
  }
  if (projectDocument) formData.append("projectDocument", projectDocument);

  let staffSession = null;
  try {
    staffSession = JSON.parse(sessionStorage.getItem("adminSession") || sessionStorage.getItem("employeeSession") || "null");
  } catch {
    staffSession = null;
  }
  const response = await fetch(`${API_URL}/projects`, {
    method: "POST",
    headers: staffSession?.accessToken ? { Authorization: `Bearer ${staffSession.accessToken}` } : {},
    body: formData
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || "Failed to create project");
  }

  window.dispatchEvent(new Event("staff-notifications-updated"));

  return result;
};

export const updateProject = async (
  projectId,
  updates,
  photoReplacements = [],
  videos = [],
  projectDocument = null,
  deleteProjectDocument = false,
  appendedPhotos = [],
  photoRemovals = [],
  videoRemovals = [],
  galleryPhotos = [],
  galleryVideos = [],
  vaultDocuments = [],
  defaultVideo = null,
  deleteDefaultVideo = false
) => {
  const headers = {};
  let body = JSON.stringify(updates);
  if (photoReplacements.length > 0 || appendedPhotos.length > 0 || videos.length > 0 || photoRemovals.length > 0 || videoRemovals.length > 0 || projectDocument || deleteProjectDocument || galleryPhotos.length > 0 || galleryVideos.length > 0 || vaultDocuments.length > 0 || defaultVideo || deleteDefaultVideo) {
    body = new FormData();
    body.append("project", JSON.stringify(updates));
    if (photoReplacements.length > 0) {
      body.append("photoReplacementIndices", JSON.stringify(photoReplacements.map(({ index }) => index)));
    }
    if (photoRemovals.length > 0) body.append("photoRemoveIndices", JSON.stringify(photoRemovals));
    if (videoRemovals.length > 0) body.append("videoRemoveIndices", JSON.stringify(videoRemovals));
    if (appendedPhotos.length > 0) body.append("photoAppendCount", String(appendedPhotos.length));
    photoReplacements.forEach(({ file }) => body.append("photos", file));
    appendedPhotos.forEach((photo) => body.append("photos", photo));
    videos.forEach((video) => body.append("videos", video));
    if (defaultVideo) body.append("defaultVideo", defaultVideo);
    galleryPhotos.forEach(({ file }) => body.append("galleryPhotos", file));
    galleryVideos.forEach(({ file }) => body.append("galleryVideos", file));
    vaultDocuments.forEach(({ file }) => body.append("vaultDocuments", file));
    if (galleryPhotos.length > 0) {
      body.append("galleryPhotoIndices", JSON.stringify(galleryPhotos.map(({ index }) => index)));
    }
    if (galleryVideos.length > 0) {
      body.append("galleryVideoIndices", JSON.stringify(galleryVideos.map(({ index }) => index)));
    }
    if (vaultDocuments.length > 0) {
      body.append("vaultDocumentIndices", JSON.stringify(vaultDocuments.map(({ index }) => index)));
    }
    if (projectDocument) body.append("projectDocument", projectDocument);
    if (deleteProjectDocument) body.append("deleteProjectDocument", "true");
    if (deleteDefaultVideo) body.append("deleteDefaultVideo", "true");
  } else {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_URL}/projects/${projectId}`, {
    method: "PATCH",
    headers,
    body
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || "Failed to update project");
  }

  return result;
};
