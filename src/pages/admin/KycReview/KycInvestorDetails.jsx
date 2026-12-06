import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../routes/routesPath";
import {
  getUsers,
  updateUserKycStatus,
  getInvestorHoldingsForAdmin,
  processInvestorPayment
} from "../../../services/userService";
import { getProjects } from "../../../services/dashboardService";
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

const emptyPaymentForm = {
  projectId: "",
  projectName: "",
  location: "",
  unit: "",
  units: "1",
  investedAmount: "",
  currentValue: "",
  paymentMethod: "UPI",
  notes: ""
};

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

  const [projects, setProjects] = useState([]);

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);
  const [paymentStep, setPaymentStep] = useState("form");
  const [paymentResult, setPaymentResult] = useState(null);
  const [paymentError, setPaymentError] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);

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

  useEffect(() => {
    getProjects()
      .then((data) => setProjects(Array.isArray(data) ? data : []))
      .catch(() => setProjects([]));
  }, []);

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

  const openPaymentGateway = () => {
    setPaymentForm(emptyPaymentForm);
    setPaymentStep("form");
    setPaymentResult(null);
    setPaymentError("");
    setPaymentOpen(true);
  };

  const closePaymentGateway = () => {
    if (paymentBusy) return;
    setPaymentOpen(false);
    setPaymentStep("form");
    setPaymentResult(null);
    setPaymentError("");
  };

  const onProjectSelect = (event) => {
    const id = event.target.value;
    const project = projects.find((p) => String(p.id) === String(id));
    if (!project) {
      setPaymentForm((f) => ({ ...f, projectId: "", projectName: "", location: "" }));
      return;
    }
    const pricePerUnit =
      Number(project.totalUnits) > 0 && Number(project.currentValue) >= 0
        ? Number(project.currentValue) / Number(project.totalUnits)
        : null;
    const units = Number(paymentForm.units) || 1;
    setPaymentForm((f) => ({
      ...f,
      projectId: String(project.id),
      projectName: project.name || "",
      location: project.city || project.location || project.address || "",
      investedAmount: pricePerUnit ? String(Math.round(pricePerUnit * units)) : f.investedAmount,
      currentValue: pricePerUnit ? String(Math.round(pricePerUnit * units)) : f.currentValue
    }));
  };

  const updatePaymentField = (event) => {
    const { name, value } = event.target;
    setPaymentForm((f) => {
      const next = { ...f, [name]: value };
      if (name === "units" && f.projectId) {
        const project = projects.find((p) => String(p.id) === String(f.projectId));
        if (project && Number(project.totalUnits) > 0) {
          const pricePerUnit = Number(project.currentValue) / Number(project.totalUnits);
          const units = Number(value) || 0;
          if (pricePerUnit > 0 && units > 0) {
            next.investedAmount = String(Math.round(pricePerUnit * units));
            next.currentValue = String(Math.round(pricePerUnit * units));
          }
        }
      }
      return next;
    });
  };

  const submitPayment = async (event) => {
    event.preventDefault();
    setPaymentError("");
    const units = Number(paymentForm.units);
    const amount = Number(paymentForm.investedAmount);
    if (!paymentForm.projectName.trim()) {
      setPaymentError("Select or enter a project name.");
      return;
    }
    if (!Number.isFinite(units) || units <= 0) {
      setPaymentError("Enter a valid number of units.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError("Enter a valid investment amount.");
      return;
    }

    setPaymentBusy(true);
    setPaymentStep("processing");
    try {
      await new Promise((r) => setTimeout(r, 1600));
      const result = await processInvestorPayment(userId, {
        projectName: paymentForm.projectName.trim(),
        location: paymentForm.location.trim(),
        unit: paymentForm.unit.trim() || `Unit-${units}`,
        units,
        investedAmount: amount,
        currentValue: paymentForm.currentValue ? Number(paymentForm.currentValue) : amount,
        paymentMethod: paymentForm.paymentMethod,
        notes: paymentForm.notes.trim()
      });
      setPaymentResult(result);
      setPaymentStep("success");
      setNotice("Payment settled to Bhoomani Holdings. Ownership now visible on the investor portal.");
      loadHoldings();
    } catch (err) {
      setPaymentError(err.message || "Payment failed. Please try again.");
      setPaymentStep("form");
    } finally {
      setPaymentBusy(false);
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
          <button type="button" className="kyc-payment-gateway-btn" onClick={openPaymentGateway}>
            Open Payment Gateway
          </button>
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

      {paymentOpen && (
        <div
          className="kyc-payment-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !paymentBusy) closePaymentGateway();
          }}
        >
          <section className="kyc-payment-modal" role="dialog" aria-modal="true" aria-labelledby="payment-title">
            <header className="kyc-payment-header">
              <div>
                <p className="kyc-payment-brand">Bhoomani Holdings · Payment Gateway</p>
                <h2 id="payment-title">
                  {paymentStep === "success" ? "Payment successful" : "Settle property purchase"}
                </h2>
              </div>
              <button type="button" className="kyc-payment-close" onClick={closePaymentGateway} disabled={paymentBusy}>
                ×
              </button>
            </header>

            {paymentStep === "form" && (
              <form className="kyc-payment-form" onSubmit={submitPayment}>
                <p className="kyc-payment-beneficiary">
                  Beneficiary: <strong>Bhoomani Holdings – CEO Settlement Account</strong>
                  <br />
                  <span>UPI: bhoomaniholdings@hdfcbank · A/c ******7842 · HDFC0001234</span>
                </p>

                <label>
                  Project
                  <select value={paymentForm.projectId} onChange={onProjectSelect}>
                    <option value="">Select project from catalogue</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.city ? `· ${p.city}` : ""}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Project name (required)
                  <input
                    name="projectName"
                    value={paymentForm.projectName}
                    onChange={updatePaymentField}
                    placeholder="Project name"
                    required
                  />
                </label>

                <div className="kyc-payment-row">
                  <label>
                    Location
                    <input name="location" value={paymentForm.location} onChange={updatePaymentField} placeholder="City / site" />
                  </label>
                  <label>
                    Unit / plot reference
                    <input name="unit" value={paymentForm.unit} onChange={updatePaymentField} placeholder="e.g. Plot-12A" />
                  </label>
                </div>

                <div className="kyc-payment-row">
                  <label>
                    Units owned
                    <input
                      name="units"
                      type="number"
                      min="0.01"
                      step="any"
                      value={paymentForm.units}
                      onChange={updatePaymentField}
                      required
                    />
                  </label>
                  <label>
                    Investment amount (₹)
                    <input
                      name="investedAmount"
                      type="number"
                      min="1"
                      step="1"
                      value={paymentForm.investedAmount}
                      onChange={updatePaymentField}
                      required
                    />
                  </label>
                </div>

                <div className="kyc-payment-row">
                  <label>
                    Current value (₹)
                    <input
                      name="currentValue"
                      type="number"
                      min="0"
                      step="1"
                      value={paymentForm.currentValue}
                      onChange={updatePaymentField}
                      placeholder="Defaults to investment amount"
                    />
                  </label>
                  <label>
                    Payment method
                    <select name="paymentMethod" value={paymentForm.paymentMethod} onChange={updatePaymentField}>
                      <option value="UPI">UPI</option>
                      <option value="Net Banking">Net Banking</option>
                      <option value="NEFT / RTGS">NEFT / RTGS</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Cash (recorded)">Cash (recorded)</option>
                    </select>
                  </label>
                </div>

                <label>
                  Notes (optional)
                  <textarea
                    name="notes"
                    rows={2}
                    value={paymentForm.notes}
                    onChange={updatePaymentField}
                    placeholder="Agreement ref, tranche, etc."
                  />
                </label>

                {paymentError && (
                  <p className="kyc-payment-error" role="alert">
                    {paymentError}
                  </p>
                )}

                <div className="kyc-payment-actions">
                  <button type="button" className="kyc-payment-cancel" onClick={closePaymentGateway}>
                    Cancel
                  </button>
                  <button type="submit" className="kyc-payment-submit" disabled={paymentBusy}>
                    Pay to Bhoomani Holdings
                  </button>
                </div>
              </form>
            )}

            {paymentStep === "processing" && (
              <div className="kyc-payment-processing">
                <div className="kyc-payment-spinner" aria-hidden="true" />
                <p>Processing payment…</p>
                <p className="kyc-payment-processing-sub">Settling to Bhoomani Holdings CEO settlement account</p>
              </div>
            )}

            {paymentStep === "success" && paymentResult && (
              <div className="kyc-payment-success">
                <div className="kyc-payment-success-icon" aria-hidden="true">
                  ✓
                </div>
                <h3>Payment completed</h3>
                <p>{paymentResult.message}</p>
                <dl className="kyc-payment-receipt">
                  <div>
                    <dt>Reference</dt>
                    <dd>{paymentResult.payment?.reference}</dd>
                  </div>
                  <div>
                    <dt>Amount</dt>
                    <dd>{formatCurrency(paymentResult.payment?.amount)}</dd>
                  </div>
                  <div>
                    <dt>Beneficiary</dt>
                    <dd>{paymentResult.beneficiary?.accountName}</dd>
                  </div>
                  <div>
                    <dt>Project</dt>
                    <dd>{paymentResult.holding?.projectName}</dd>
                  </div>
                  <div>
                    <dt>Units owned</dt>
                    <dd>{paymentResult.holding?.units}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{paymentResult.holding?.status}</dd>
                  </div>
                </dl>
                <p className="kyc-payment-success-note">
                  This ownership is now visible on the investor&apos;s Investments page (linked to their account /
                  email / investor ID).
                </p>
                <button type="button" className="kyc-payment-submit" onClick={closePaymentGateway}>
                  Done
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
