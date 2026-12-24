import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../routes/routesPath";
import BankAccountsTable from "../../../components/BankAccounts/BankAccountsTable";
import {
  getUsers,
  getUserBankAccounts,
  markUserBasicDetailsViewed,
  updateStaffUser,
  updateUserApprovalStatus
} from "../../../services/userService";
import "./userDetails.css";

const showValue = (value) => value || "Not provided";
const formatBasicApproval = (approval, status) => {
  if (!approval?.approvedAt) {
    return ["approved", "accept"].includes(String(status || "").toLowerCase())
      ? "Approved; approver details not recorded"
      : "Not approved";
  }
  const approver = approval.role === "admin"
    ? "admin"
    : `${approval.name || "Manager"}${approval.employeeId != null ? ` (Employee ID: ${approval.employeeId})` : ""}`;
  const approvedAt = new Date(approval.approvedAt);
  const timestamp = Number.isNaN(approvedAt.getTime()) ? "" : approvedAt.toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  return `Approved by ${approver}${timestamp ? ` on ${timestamp}` : ""}`;
};
const formatKycApproval = (approval, status) => formatBasicApproval(approval, status);
const getApprovalStatusClass = (status) => {
  const normalizedStatus = String(status || "").toLowerCase();
  if (normalizedStatus === "approved") return "is-approved";
  if (normalizedStatus === "rejected") return "is-rejected";
  return "is-pending";
};

const toUserDraft = (user) => ({
  firstName: user.firstName || "",
  lastName: user.lastName || "",
  relativeRelation: user.relativeRelation || "",
  relativeName: user.relativeName || "",
  email: user.email || "",
  mobileNumber: user.mobileNumber || "",
  dateOfBirth: String(user.dateOfBirth || "").slice(0, 10),
  gender: user.gender || "",
  address: user.address || "",
  address1: user.address1 || "",
  city: user.city || "",
  state: user.state || "",
  country: user.country || "",
  pincode: user.pincode || "",
  kycDetails: {
    pancardnumber: user.kycDetails?.pancardnumber || user.kycDetails?.panNumber || "",
    aadhaarnumber: user.kycDetails?.aadhaarnumber || user.kycDetails?.aadhaarNumber || ""
  },
  nomineeDetails: {
    UserName: user.nomineeDetails?.UserName || "",
    UserNumber: user.nomineeDetails?.UserNumber || "",
    Relationship: user.nomineeDetails?.Relationship || ""
  },
  bankDetails: {
    accountholdername: user.bankDetails?.accountholdername || user.bankDetails?.accountHolderName || "",
    bankname: user.bankDetails?.bankname || user.bankDetails?.bankName || "",
    accountnumber: user.bankDetails?.accountnumber || user.bankDetails?.accountNumber || "",
    ifsccode: user.bankDetails?.ifsccode || user.bankDetails?.ifscCode || "",
    upiid: user.bankDetails?.upiid || user.bankDetails?.upiId || "",
    cancelledcheque: user.bankDetails?.cancelledcheque || user.bankDetails?.cancelledCheque || ""
  }
});

function DetailSection({ title, fields, editing, onChange, actions }) {
  return (
    <section className="user-detail-section">
      <div className="user-detail-section-header">
        <h2>{title}</h2>
        {actions && <div className="user-detail-section-actions">{actions}</div>}
      </div>
      <dl>
        {fields.map((field) => {
          const inputId = `${title}-${field.key || field.label}`.replace(/[^A-Za-z0-9_-]/g, "-");
          return (
            <div className={`user-detail-field${field.label.endsWith("Approved By") ? " user-detail-field-approval" : ""}`} key={field.label}>
              <dt>{editing && field.key ? <label htmlFor={inputId}>{field.label}</label> : field.label}</dt>
              <dd>
                {editing && field.key ? (
                  field.multiline ? (
                    <textarea
                      id={inputId}
                      value={field.value}
                      maxLength={field.maxLength}
                      onChange={(event) => onChange(field.key, event.target.value)}
                    />
                  ) : (
                    <input
                      id={inputId}
                      type={field.type || "text"}
                      value={field.value}
                      maxLength={field.maxLength}
                      required={field.required}
                      onChange={(event) => onChange(field.key, event.target.value)}
                    />
                  )
                ) : (
                  showValue(field.value)
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

export default function UserDetails({ userId, basePath = ROUTES.ADMIN_USERS, canEditUser = false } = {}) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [bankAccounts, setBankAccounts] = useState(null);
  const [bankError, setBankError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusError, setStatusError] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [pendingApprovalStatus, setPendingApprovalStatus] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [savingEdits, setSavingEdits] = useState(false);
  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState("");

  const updateDraftField = (fieldPath, value) => {
    const [section, field] = fieldPath.split(".");
    setDraft((current) => section
      ? { ...current, [section]: { ...current[section], [field]: value } }
      : { ...current, [fieldPath]: value });
  };

  const beginEditing = () => {
    setDraft(toUserDraft(user));
    setEditError("");
    setEditSuccess("");
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setDraft(null);
    setEditError("");
  };

  const saveUserDetails = async (event) => {
    event.preventDefault();
    setSavingEdits(true);
    setEditError("");
    setEditSuccess("");
    try {
      const updatedUser = await updateStaffUser(userId, draft);
      setUser(updatedUser);
      setDraft(null);
      setIsEditing(false);
      setEditSuccess("User details updated successfully.");
    } catch (updateError) {
      setEditError(updateError.message || "Unable to update user details.");
    } finally {
      setSavingEdits(false);
    }
  };

  const changeApprovalStatus = async (approvalStatus) => {
    setSavingStatus(true);
    setStatusError("");
    try {
      const updatedUser = await updateUserApprovalStatus(userId, approvalStatus);
      setUser(updatedUser);
      navigate(basePath);
      return true;
    } catch (updateError) {
      setStatusError(updateError.message || "Unable to update approval status");
      return false;
    } finally {
      setSavingStatus(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    // Opening the detail page acknowledges this newly submitted application.
    markUserBasicDetailsViewed(userId).catch((viewError) => {
      console.error("Unable to mark investor application as viewed:", viewError);
    });

    getUserBankAccounts(userId)
      .then((accounts) => { if (!cancelled) setBankAccounts(accounts); })
      .catch((bankLoadError) => { if (!cancelled) setBankError(bankLoadError.message); });

    getUsers()
      .then((users) => {
        if (!cancelled) {
          const selectedUser = users.find((item) => String(item.id) === String(userId));
          setUser(selectedUser || null);
          if (!selectedUser) setError("User not found");
        }
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message || "Unable to load user details");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) return <section className="user-details-content"><p role="status">Loading user details...</p></section>;
  if (error || !user) return <section className="user-details-content"><p className="user-details-error" role="alert">{error || "User not found"}</p></section>;

  const values = isEditing ? draft : user;
  const nominee = isEditing ? draft.nomineeDetails : user.nomineeDetails || {};
  const bank = isEditing ? draft.bankDetails : user.bankDetails || {};

  return (
    <section className="user-details-content">
      <button className="user-details-back" type="button" onClick={() => navigate(basePath)}>
        Back to Users
      </button>
      {editSuccess && <p className="user-details-success" role="status">{editSuccess}</p>}
      <form className="user-details-form" onSubmit={saveUserDetails}>
        <header className="user-details-header">
          <h1>{isEditing ? `${draft.firstName} ${draft.lastName}`.trim() || "Edit User" : user.fullName}</h1>
          <span className={`user-detail-approval-status ${getApprovalStatusClass(user.approvalStatus)}`}>
            {user.approvalStatus || "Pending for Approval"}
          </span>
        </header>
        {editError && <p className="user-details-error" role="alert">{editError}</p>}
        {isEditing && (
          <p className="user-details-edit-note">
            Editing user information. Approval statuses and reviewer history remain managed by the approval actions.
          </p>
        )}

        <DetailSection
          title="Basic Details"
          editing={isEditing}
          onChange={updateDraftField}
          actions={canEditUser && (
            isEditing ? (
              <>
                <button className="user-details-edit-button user-details-cancel-button" type="button" onClick={cancelEditing} disabled={savingEdits}>
                  Cancel
                </button>
                <button className="user-details-edit-button" type="submit" disabled={savingEdits}>
                  {savingEdits ? "Saving..." : "Save Changes"}
                </button>
              </>
            ) : (
              <button className="user-details-edit-button" type="button" onClick={beginEditing}>
                Edit User
              </button>
            )
          )}
          fields={[
            { label: "First Name", value: values.firstName || "", key: "firstName", required: true, maxLength: 100 },
            { label: "Relation", value: values.relativeRelation || "", key: "relativeRelation", maxLength: 20 },
            { label: "Related Person Name", value: values.relativeName || "", key: "relativeName", maxLength: 120 },
            { label: "Last Name", value: values.lastName || "", key: "lastName", required: true, maxLength: 100 },
            { label: "Email", value: values.email || "", key: "email", type: "email", required: true, maxLength: 254 },
            { label: "Mobile Number", value: values.mobileNumber || "", key: "mobileNumber", type: "tel", required: true, maxLength: 24 },
            { label: "Date of Birth", value: values.dateOfBirth || "", key: "dateOfBirth", type: "date" },
            { label: "Gender", value: values.gender || "", key: "gender", maxLength: 30 },
            { label: "Basic Details Approved By", value: formatBasicApproval(user.basicDetailsApproval, user.approvalStatus) }
          ]}
        />

        <DetailSection
          title="Address Details"
          editing={isEditing}
          onChange={updateDraftField}
          fields={[
            { label: "Address", value: values.address || "", key: "address", multiline: true, maxLength: 250 },
            { label: "Address Line 2", value: values.address1 || "", key: "address1", multiline: true, maxLength: 250 },
            { label: "City", value: values.city || "", key: "city", maxLength: 100 },
            { label: "State", value: values.state || "", key: "state", maxLength: 100 },
            { label: "Country", value: values.country || "", key: "country", maxLength: 100 },
            { label: "Pincode", value: values.pincode || "", key: "pincode", maxLength: 12 }
          ]}
        />

        <DetailSection
          title="KYC Details"
          editing={isEditing}
          onChange={updateDraftField}
          fields={[
            { label: "PAN number", value: values.kycDetails?.pancardnumber || "", key: "kycDetails.pancardnumber", maxLength: 10 },
            { label: "Aadhaar number", value: values.kycDetails?.aadhaarnumber || "", key: "kycDetails.aadhaarnumber", maxLength: 12 },
            { label: "KYC status", value: user.kycStatus || "Not submitted" },
            { label: "KYC Details Approved By", value: formatKycApproval(user.kycApproval, user.kycStatus) }
          ]}
        />

        <DetailSection
          title="Nominee Details"
          editing={isEditing}
          onChange={updateDraftField}
          fields={[
            { label: "Nominee Name", value: nominee.UserName || "", key: "nomineeDetails.UserName", maxLength: 120 },
            { label: "Mobile Number", value: nominee.UserNumber || "", key: "nomineeDetails.UserNumber", maxLength: 24 },
            { label: "Relationship", value: nominee.Relationship || "", key: "nomineeDetails.Relationship", maxLength: 80 }
          ]}
        />

        <DetailSection
          title="Bank Details"
          editing={isEditing}
          onChange={updateDraftField}
          fields={[
            { label: "Account Holder", value: bank.accountholdername || "", key: "bankDetails.accountholdername", maxLength: 120 },
            { label: "Bank Name", value: bank.bankname || "", key: "bankDetails.bankname", maxLength: 120 },
            { label: "Account Number", value: bank.accountnumber || "", key: "bankDetails.accountnumber", maxLength: 34 },
            { label: "IFSC Code", value: bank.ifsccode || "", key: "bankDetails.ifsccode", maxLength: 11 },
            { label: "UPI ID", value: bank.upiid || "", key: "bankDetails.upiid", maxLength: 100 }
          ]}
        />
        <section className="user-detail-section">
          <h2>Cancelled Cheque</h2>
          {isEditing ? (
            <label className="user-detail-edit-field">
              <span>Document URL</span>
              <input
                type="text"
                value={bank.cancelledcheque || ""}
                maxLength={2048}
                onChange={(event) => updateDraftField("bankDetails.cancelledcheque", event.target.value)}
              />
            </label>
          ) : bank.cancelledcheque ? (
            <a href={bank.cancelledcheque} target="_blank" rel="noreferrer">View cancelled cheque</a>
          ) : (
            <p>Not provided</p>
          )}
        </section>
      </form>

      <section className="user-detail-section">
        <h2>Investor Bank Accounts</h2>
        {bankError ? (
          <p className="user-details-error" role="alert">{bankError}</p>
        ) : bankAccounts === null ? (
          <p role="status">Loading bank accounts...</p>
        ) : (
          <BankAccountsTable accounts={bankAccounts} />
        )}
      </section>

      {!isEditing && <div className="user-approval-actions">
        <button
          className="user-approval-button user-approval-button-reject"
          type="button"
          disabled={savingStatus}
          onClick={() => setPendingApprovalStatus("Rejected")}
        >
          Reject
        </button>
        <button
          className="user-approval-button user-approval-button-approve"
          type="button"
          disabled={savingStatus}
          onClick={() => setPendingApprovalStatus("Approved")}
        >
          Approve
        </button>
      </div>}
      {pendingApprovalStatus && (
        <div
          className="user-approval-confirm-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingStatus) setPendingApprovalStatus("");
          }}
        >
          <section
            className="user-approval-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="user-approval-confirm-title"
            aria-describedby="user-approval-confirm-message"
          >
            <h2 id="user-approval-confirm-title">Confirm {pendingApprovalStatus}</h2>
            <p id="user-approval-confirm-message">
              Are you sure you want to {pendingApprovalStatus.toLowerCase()} {user.fullName || "this investor"}'s basic details?
            </p>
            {statusError && <p className="user-details-error" role="alert">{statusError}</p>}
            <div className="user-approval-confirm-actions">
              <button type="button" className="user-approval-confirm-cancel" disabled={savingStatus} onClick={() => setPendingApprovalStatus("")}>Cancel</button>
              <button
                type="button"
                className={`user-approval-confirm-submit ${pendingApprovalStatus === "Rejected" ? "is-reject" : "is-approve"}`}
                disabled={savingStatus}
                onClick={async () => {
                  const status = pendingApprovalStatus;
                  const updated = await changeApprovalStatus(status);
                  if (updated) setPendingApprovalStatus("");
                }}
              >
                {savingStatus ? "Saving..." : `Yes, ${pendingApprovalStatus}`}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
