import { API_URL, apiAssetUrl } from "../config/api";

export const getUsers = async () => {
  const response = await fetch(`${API_URL}/users`);
  if (!response.ok) throw new Error("Unable to load users");
  return response.json();
};

export const checkUserEmail = async (email) => {
  const response = await fetch(`${API_URL}/users/check-email?email=${encodeURIComponent(email)}`);
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Unable to check email availability");
  return result.available;
};

export const createUser = async (basicInfo, addressInfo, credentials, otpVerificationToken) => {
  const registrationDetails = {
    firstname: basicInfo.firstname,
    lastname: basicInfo.lastname,
    mobileNumber: basicInfo.mobileNumber,
    email: basicInfo.email,
    dateofbirth: basicInfo.dateofbirth,
    gender: basicInfo.gender,
    relativeRelation: basicInfo.relativeRelation,
    relativeName: basicInfo.relativeName
  };
  const response = await fetch(`${API_URL}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      basicInfo: registrationDetails,
      addressInfo,
      credentials,
      otpVerificationToken
    })
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.message || "Unable to save user");
    error.code = result.code;
    throw error;
  }
  return result;
};


export const markUserBasicDetailsViewed = async (userId) => {
  const session = JSON.parse(sessionStorage.getItem("adminSession") || sessionStorage.getItem("employeeSession") || "null");
  const response = await fetch(`${API_URL}/users/${userId}/basic-details-viewed`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {})
    }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Unable to mark user details as viewed");
  window.dispatchEvent(new Event("pending-user-count-updated"));
  return result;
};

export const updateUserApprovalStatus = async (userId, approvalStatus) => {
  const session = JSON.parse(sessionStorage.getItem("adminSession") || sessionStorage.getItem("employeeSession") || "null");
  const response = await fetch(`${API_URL}/users/${userId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {})
    },
    body: JSON.stringify({ approvalStatus })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Unable to update user status");
  return result;
};

export const updateStaffUser = async (userId, userDetails) => {
  const session = JSON.parse(sessionStorage.getItem("adminSession") || sessionStorage.getItem("employeeSession") || "null");
  if (!session?.accessToken) throw new Error("Your staff session is missing. Sign in again.");
  const response = await fetch(`${API_URL}/admin/users/${userId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.accessToken}`
    },
    body: JSON.stringify(userDetails)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Unable to update user details");
  return result.user;
};

export const updateUserRegistrationDetails = async (email, nomineeInfo, bankInfo) => {
  const response = await fetch(`${API_URL}/users/registration-details`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, nomineeInfo, bankInfo })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Unable to save registration details");
  return result;
};

export const updateUserNomineeDetails = async (email, nomineeInfo) => {
  const response = await fetch(`${API_URL}/users/registration-details`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, nomineeInfo })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Unable to save nominee details");
  return result;
};

export const submitUserKyc = async (email, kycDetails) => {
  const response = await fetch(`${API_URL}/users/kyc`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, kycDetails })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Unable to save KYC details");
  return result;
};

export const updateUserKycStatus = async (userId, kycStatus) => {
  const session = JSON.parse(sessionStorage.getItem("adminSession") || sessionStorage.getItem("employeeSession") || "null");
  const response = await fetch(`${API_URL}/users/${userId}/kyc-status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {})
    },
    body: JSON.stringify({ kycStatus })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Unable to update KYC status");
  return result;
};

// ---- KYC face photos (front / left / right) ----
// The backend returns a relative path such as /api/kyc/face-photo/<id>.jpg; this makes it a full address.
export const faceImageUrl = (path) => {
  if (!path) return "";
  return apiAssetUrl(path);
};

export const uploadFacePhoto = async (blob) => {
  const body = new FormData();
  body.append("photo", blob, "face.jpg");
  const response = await fetch(`${API_URL}/kyc/face-photo`, { method: "POST", body });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Unable to upload the photo");
  return result;
};

export const saveReviewerFacePhoto = async (userId, angle, photo) => {
  const response = await fetch(`${API_URL}/users/${userId}/face-photos/${angle}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(photo)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Unable to save the face photo");
  return result;
};

export const getInvestorHoldingsForAdmin = async (userId) => {
  const session = JSON.parse(sessionStorage.getItem("adminSession") || sessionStorage.getItem("employeeSession") || "null");
  const response = await fetch(`${API_URL}/admin/investors/${userId}/holdings`, {
    headers: session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Unable to load investor ownership details");
  return result;
};

export const processInvestorPayment = async (userId, payload) => {
  const session = JSON.parse(sessionStorage.getItem("adminSession") || sessionStorage.getItem("employeeSession") || "null");
  const response = await fetch(`${API_URL}/admin/investors/${userId}/process-payment`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {})
    },
    body: JSON.stringify(payload)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Unable to process payment");
  window.dispatchEvent(new Event("staff-notifications-updated"));
  window.dispatchEvent(new Event("section-activity-updated"));
  return result;
};

export const getUserBankAccounts = async (userId) => {
  const session = JSON.parse(sessionStorage.getItem("adminSession") || sessionStorage.getItem("employeeSession") || "null");
  const response = await fetch(`${API_URL}/staff/users/${userId}/bank-accounts`, {
    headers: session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Unable to load bank accounts");
  return result;
};
