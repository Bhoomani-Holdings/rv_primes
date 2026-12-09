import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../routes/routesPath";
import {
  getUsers,
  updateUserKycStatus,
  getInvestorHoldingsForAdmin
} from "../../../services/userService";
import { facePhotosFromKyc } from "../../../components/FaceCapture/faceData";
import { FACE_ANGLES } from "../../../components/FaceCapture/faceAngles";
import "./kycInvestorDetails.css";

const documentFields = [
  ["uploadpancard", "PAN card"],
  ["uploadaadhaar", "Aadhaar front"],
  ["uploadaddressproof", "Aadhaar back"],
  ["selfiephoto", "Selfie / photo"]
];

const hasSubmittedKycDocuments = (details) =>
  Boolean(details) && documentFields.every(([field]) => Boolean(details[field]));

const formatCurrency = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

function DetailsSection({ title, fields }) {
  return (
    <section className="kyc-investor-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, value]) => (
          <div className="kyc-investor-field" key={label}>
            <dt>{label}</dt>
            <dd>{value || "Not provided"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function KycInvestorDetails({ userId, basePath = ROUTES.ADMIN_KYC_APPROVALS } = {}) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingKycStatus, setPendingKycStatus] = useState("");

  const [holdingsData, setHoldingsData] = useState(null);
  const [holdingsLoading, setHoldingsLoading] = useState(true);
  const [holdingsError, setHoldingsError] = useState("");

  const loadHoldings = useCallback(() => {
    if (!userId) return;
    setHoldingsLoading(true);
    setHoldingsError("");
    getInvestorHoldingsForAdmin(userId)
      .then((data) => setHoldingsData(data))
      .catch((err) => setHoldingsError(err.message || "Unable to load ownership details"))
      .finally(() => setHoldingsLoading(false));
  }, [userId]);

  useEffect(() => {
    let cancelled = false;
    getUsers()
      .then((users) => {
        if (cancelled) return;
        const selectedUser = users.find((item) => String(item.id) === String(userId));
        setUser(selectedUser || null);
        if (!selectedUser) setError("Investor not found");
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message || "Unable to load investor details");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    loadHoldings();
  }, [loadHoldings]);

  const changeKycStatus = async () => {
    if (!pendingKycStatus) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await updateUserKycStatus(user.id, pendingKycStatus);
      navigate(basePath);
    } catch (updateError) {
      setError(updateError.message || "Unable to update KYC status");
      setPendingKycStatus("");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="kyc-investor-details">
        <p role="status">Loading investor details...</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="kyc-investor-details">
        <button type="button" className="kyc-investor-back" onClick={() => navigate(basePath)}>
          Back to KYC Approvals
        </button>
        <p className="kyc-investor-error" role="alert">
          {error || "Investor not found"}
        </p>
      </section>
    );
  }

  const details = user.kycDetails || {};
  const documentsSubmitted = hasSubmittedKycDocuments(details);
  const bank = user.bankDetails || {};
  const nominee = user.nomineeDetails || {};
  const facePhotos = facePhotosFromKyc(details);
  const statusLabel = user.kycStatus || "Not Submitted";
  const statusClass =
    statusLabel === "Approved"
      ? "is-approved"
      : statusLabel === "Rejected"
        ? "is-rejected"
        : statusLabel === "Pending for Approval"
          ? "is-pending"
          : "is-neutral";

  const summary = holdingsData?.summary;
  const holdings = holdingsData?.holdings || [];

  return (
    <section className="kyc-investor-details">
      <div className="kyc-investor-header">
        <button type="button" className="kyc-investor-back" onClick={() => navigate(basePath)}>
          Back to KYC Approvals
        </button>
        <div>
          <span>Investor ID #{user.id}</span>
          <h1>{user.fullName || `${user.firstname || ""} ${user.lastname || ""}`.trim() || "Investor"}</h1>
          <p>{user.email}</p>
        </div>
        <span className={`kyc-investor-status ${statusClass}`}>{statusLabel}</span>
      </div>

      {error && (
        <p className="kyc-investor-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="kyc-investor-notice" role="status">
          {notice}
        </p>
      )}

      <section className="kyc-investor-section kyc-ownership-section">
        <div className="kyc-ownership-heading">
          <div>
            <h2>Project ownership &amp; purchased properties</h2>
            <p className="kyc-ownership-subtitle">
              Properties this investor has purchased and how they are owned. Payments settle to{" "}
              <strong>Bhoomani Holdings</strong> (company CEO settlement account).
            </p>
          </div>
        </div>

        {holdingsLoading ? (
          <p role="status">Loading ownership details...</p>
        ) : holdingsError ? (
          <p className="kyc-investor-error" role="alert">
            {holdingsError}
          </p>
        ) : (
          <>
            {summary && (
              <div className="kyc-ownership-summary">
                <div className="kyc-ownership-stat">
                  <span>Holdings</span>
                  <strong>{summary.holdingsCount ?? 0}</strong>
                </div>
                <div className="kyc-ownership-stat">
                  <span>Total units</span>
                  <strong>{summary.totalUnits ?? 0}</strong>
                </div>
                <div className="kyc-ownership-stat">
                  <span>Total invested</span>
                  <strong>{formatCurrency(summary.totalInvested)}</strong>
                </div>
                <div className="kyc-ownership-stat">
                  <span>Current value</span>
                  <strong>{formatCurrency(summary.currentPortfolioValue)}</strong>
                </div>
              </div>
            )}

            {holdings.length === 0 ? (
              <p className="kyc-ownership-empty">
                No purchased properties recorded yet. Use the Payment Gateway to record a purchase; it will appear
                here and on the investor&apos;s Investments page automatically.
              </p>
            ) : (
              <div className="kyc-ownership-table-wrap">
                <table className="kyc-ownership-table">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Location</th>
                      <th>Unit / reference</th>
                      <th>Purchased on</th>
                      <th>Units owned</th>
                      <th>Invested</th>
                      <th>Current value</th>
                      <th>Ownership status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holdings.map((h) => (
                      <tr key={h._id || `${h.projectName}-${h.purchasedAt}`}>
                        <td>
                          <strong>{h.projectName}</strong>
                        </td>
                        <td>{h.location || "—"}</td>
                        <td>{h.unit || "—"}</td>
                        <td>{formatDate(h.purchasedAt)}</td>
                        <td>{h.units}</td>
                        <td>{formatCurrency(h.investedAmount)}</td>
                        <td>{formatCurrency(h.currentValue)}</td>
                        <td>
                          <span
                            className={`kyc-holding-status kyc-holding-status--${String(h.status || "")
                              .toLowerCase()
                              .replace(/\s+/g, "-")}`}
                          >
                            {h.status || "—"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      <DetailsSection
        title="Personal details"
        fields={[
          ["Full name", user.fullName || `${user.firstname || ""} ${user.lastname || ""}`.trim()],
          ["Email", user.email],
          ["Mobile", user.mobileNumber],
          ["Date of birth", user.dateofbirth],
          ["Gender", user.gender]
        ]}
      />

      <DetailsSection
        title="Address"
        fields={[
          ["Address line 1", user.addressInfo?.addressline1 || user.addressline1],
          ["Address line 2", user.addressInfo?.addressline2 || user.addressline2],
          ["City", user.addressInfo?.city || user.city],
          ["State", user.addressInfo?.state || user.state],
          ["Pincode", user.addressInfo?.pincode || user.pincode],
          ["Country", user.addressInfo?.country || user.country]
        ]}
      />

      <DetailsSection
        title="KYC identity"
        fields={[
          ["PAN number", details.pannumber || details.panNumber],
          ["Aadhaar number", details.aadhaarnumber || details.aadhaarNumber],
          ["Father / spouse name", details.fatherorspousename]
        ]}
      />

      <section className="kyc-investor-section">
        <h2>KYC documents</h2>
        <ul className="kyc-document-list">
          {documentFields.map(([field, label]) => (
            <li key={field}>
              <span>{label}</span>
              {details[field] ? (
                <a href={details[field]} target="_blank" rel="noreferrer">
                  View
                </a>
              ) : (
                <em>Not uploaded</em>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="kyc-investor-section">
        <h2>Face capture</h2>
        <div className="kyc-face-photos">
          {FACE_ANGLES.map(({ key, label }) => {
            const photo = facePhotos?.[key];
            return (
              <figure key={key} className="kyc-face-photo">
                {photo?.src ? (
                  <a href={photo.src} target="_blank" rel="noreferrer">
                    <img src={photo.src} alt={`${label} face verification`} />
                  </a>
                ) : (
                  <em>Not captured</em>
                )}
                <figcaption>{label}</figcaption>
              </figure>
            );
          })}
        </div>
      </section>

      <DetailsSection
        title="Nominee"
        fields={[
          ["Nominee name", nominee.UserName || nominee.nomineeName],
          ["Relationship", nominee.Relationship || nominee.relationship],
          ["Nominee mobile", nominee.UserNumber || nominee.nomineeMobile]
        ]}
      />

      <DetailsSection
        title="Bank details"
        fields={[
          ["Account holder", bank.accountholdername || bank.accountHolderName],
          ["Bank name", bank.bankname || bank.bankName],
          ["Account number", bank.accountnumber || bank.accountNumber],
          ["IFSC code", bank.ifsccode || bank.ifscCode],
          ["UPI ID", bank.upiid || bank.upiId]
        ]}
      />

      <section className="kyc-investor-section">
        <h2>Cancelled Cheque</h2>
        {bank.cancelledcheque || bank.cancelledCheque ? (
          <a href={bank.cancelledcheque || bank.cancelledCheque} target="_blank" rel="noreferrer">
            View cancelled cheque
          </a>
        ) : (
          <p>Not provided</p>
        )}
      </section>

      <div className="kyc-investor-actions">
        {!documentsSubmitted && (
          <p>Approve or reject is available after the investor submits all KYC documents.</p>
        )}
        <button
          className="kyc-investor-reject"
          type="button"
          disabled={saving || !documentsSubmitted}
          onClick={() => setPendingKycStatus("Rejected")}
        >
          Reject KYC
        </button>
        <button
          className="kyc-investor-approve"
          type="button"
          disabled={saving || !documentsSubmitted}
          onClick={() => setPendingKycStatus("Approved")}
        >
          Approve KYC
        </button>
      </div>

      {pendingKycStatus && (
        <div
          className="kyc-confirm-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setPendingKycStatus("");
          }}
        >
          <section
            className="kyc-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="kyc-confirm-title"
            aria-describedby="kyc-confirm-message"
          >
            <h2 id="kyc-confirm-title">Confirm KYC {pendingKycStatus}</h2>
            <p id="kyc-confirm-message">
              Are you sure you want to {pendingKycStatus.toLowerCase()}{" "}
              {user.fullName || "this investor"}&apos;s KYC application?
            </p>
            <div className="kyc-confirm-actions">
              <button
                type="button"
                className="kyc-confirm-cancel"
                disabled={saving}
                onClick={() => setPendingKycStatus("")}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`kyc-confirm-submit ${pendingKycStatus === "Rejected" ? "is-reject" : "is-approve"}`}
                disabled={saving}
                onClick={changeKycStatus}
              >
                {saving ? "Saving..." : `Yes, ${pendingKycStatus}`}
              </button>
            </div>
          </section>
        </div>
      )}

    </section>
  );
}
