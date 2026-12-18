import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProjects } from "../../../../services/dashboardService";
import { getUsers, processInvestorPayment } from "../../../../services/userService";
import "../../../investor/payment/InvestorPaymentGateway.css";

const formatCurrency = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
};

const normalizeKycStatus = (status) => {
  if (status === "Accept") return "Approved";
  if (status === "Reject") return "Rejected";
  return status || "Not submitted";
};

const projectKey = (project) => String(project.id ?? project._id);
const pricePerUnitOf = (project) =>
  Number(project?.pricePerUnit) > 0
    ? Number(project.pricePerUnit)
    : project && Number(project.totalUnits) > 0 ? Number(project.currentValue) / Number(project.totalUnits) : 0;

const emptyForm = { projectId: "", unit: "", units: "1", paymentMethod: "UPI", notes: "" };

export default function StaffCustomerPayment({ customer, staffRole, kycReviewPath, onCustomerUpdated, onFinish }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [phase, setPhase] = useState("form"); // form | processing | success
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const kycStatus = normalizeKycStatus(customer.kycStatus);
  const kycApproved = kycStatus === "Approved";
  const canReviewKyc = staffRole === "admin" || staffRole === "manager";

  useEffect(() => {
    getProjects()
      .then((data) => setProjects(Array.isArray(data) ? data : []))
      .catch(() => setProjects([]));
  }, []);

  const selectedProject = useMemo(
    () => projects.find((project) => projectKey(project) === form.projectId),
    [projects, form.projectId]
  );
  const pricePerUnit = pricePerUnitOf(selectedProject);
  const unitsAvailable = selectedProject
    ? Math.max(0, Number(selectedProject.totalUnits || 0) - Number(selectedProject.soldUnits || 0))
    : 0;
  const units = Number(form.units) || 0;
  const amount = pricePerUnit > 0 && units > 0 ? Math.round(pricePerUnit * units) : 0;

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const refreshStatus = async () => {
    setRefreshing(true);
    setError("");
    try {
      const users = await getUsers();
      const latest = users.find((user) => String(user.id) === String(customer.id));
      if (latest) onCustomerUpdated?.(latest);
    } catch (refreshError) {
      setError(refreshError.message || "Unable to refresh KYC status.");
    } finally {
      setRefreshing(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!selectedProject) return setError("Select a project.");
    if (!Number.isFinite(units) || units <= 0) return setError("Enter a valid number of units.");
    if (units > unitsAvailable) return setError(`Only ${unitsAvailable} unit(s) are available in this project.`);
    if (!amount) return setError("This project has no valid pricing yet.");

    setPhase("processing");
    try {
      const paymentResult = await processInvestorPayment(customer.id, {
        projectName: selectedProject.name,
        location: selectedProject.city || selectedProject.location || selectedProject.address || "",
        unit: form.unit.trim() || `Unit-${units}`,
        units,
        investedAmount: amount,
        currentValue: amount,
        paymentMethod: form.paymentMethod,
        notes: form.notes.trim()
      });
      setResult(paymentResult);
      setPhase("success");
    } catch (paymentError) {
      setError(paymentError.message || "Payment failed. Please try again.");
      setPhase("form");
    }
  };

  return (
    <section className="inv-pay-card staff-pay-card" aria-labelledby="staff-pay-title">
      <div className="inv-pay-card-head">
        <h2 id="staff-pay-title">{phase === "success" ? "Payment recorded" : "Payment Gateway"}</h2>
        <span className="inv-pay-badge">Staff-assisted</span>
      </div>

      {!kycApproved && phase !== "success" && (
        <div className="staff-pay-pending" role="status">
          <strong>KYC status: {kycStatus}</strong>
          <p>
            {customer.fullName}’s KYC has been submitted. Payment can be recorded once the KYC is approved.
            {!canReviewKyc && " A manager or admin needs to approve it."}
          </p>
          <div className="staff-pay-actions">
            {canReviewKyc && kycReviewPath && (
              <button type="button" className="inv-pay-submit" onClick={() => navigate(kycReviewPath)}>
                Review &amp; approve KYC
              </button>
            )}
            <button type="button" className="staff-pay-secondary" onClick={refreshStatus} disabled={refreshing}>
              {refreshing ? "Checking…" : "Refresh status"}
            </button>
            <button type="button" className="staff-pay-secondary" onClick={onFinish}>
              Finish later
            </button>
          </div>
          {error && <p className="inv-pay-error" role="alert">{error}</p>}
        </div>
      )}

      {kycApproved && phase === "form" && (
        <form className="inv-pay-form" onSubmit={submit}>
          <div className="inv-pay-beneficiary">
            <strong>Paying for {customer.fullName}</strong>
            <span>Settles to Bhoomani Holdings. Record a payment only after it has been verified.</span>
          </div>

          <label>
            Select project
            <select name="projectId" value={form.projectId} onChange={updateField} required>
              <option value="">Choose a project</option>
              {projects.map((project) => (
                <option key={projectKey(project)} value={projectKey(project)}>
                  {project.name}{project.city ? ` · ${project.city}` : ""}
                </option>
              ))}
            </select>
          </label>

          <div className="inv-pay-row">
            <label>
              Units {selectedProject ? `(available: ${unitsAvailable})` : ""}
              <input name="units" type="number" min="1" step="1" value={form.units} onChange={updateField} required />
            </label>
            <label>
              Unit / plot
              <input name="unit" value={form.unit} onChange={updateField} placeholder="e.g. Plot-12A" />
            </label>
          </div>

          <div className="inv-pay-row">
            <label>
              Amount
              <input value={amount ? formatCurrency(amount) : "—"} readOnly aria-readonly="true" />
            </label>
            <label>
              Method
              <select name="paymentMethod" value={form.paymentMethod} onChange={updateField}>
                <option value="UPI">UPI</option>
                <option value="Net Banking">Net Banking</option>
                <option value="NEFT / RTGS">NEFT / RTGS</option>
                <option value="Cheque">Cheque</option>
                <option value="Cash">Cash</option>
              </select>
            </label>
          </div>

          <label>
            Notes / transaction reference (optional)
            <textarea name="notes" rows={2} value={form.notes} onChange={updateField} />
          </label>

          {error && <p className="inv-pay-error" role="alert">{error}</p>}

          <button type="submit" className="inv-pay-submit" disabled={!selectedProject || !amount}>
            Record payment {amount ? formatCurrency(amount) : ""}
          </button>
        </form>
      )}

      {phase === "processing" && (
        <div className="inv-pay-processing">
          <div className="inv-pay-spinner" aria-hidden="true" />
          <p>Recording payment…</p>
        </div>
      )}

      {phase === "success" && result && (
        <div className="inv-pay-success">
          <div className="inv-pay-success-icon" aria-hidden="true">✓</div>
          <h3>Onboarding complete</h3>
          <p>{result.message}</p>
          <dl className="inv-pay-receipt">
            <div><dt>Reference</dt><dd>{result.payment?.reference}</dd></div>
            <div><dt>Amount</dt><dd>{formatCurrency(result.payment?.amount)}</dd></div>
            <div><dt>Project</dt><dd>{result.holding?.projectName}</dd></div>
            <div><dt>Units</dt><dd>{result.holding?.units}</dd></div>
          </dl>
          <button type="button" className="inv-pay-submit" onClick={onFinish}>Done</button>
        </div>
      )}
    </section>
  );
}
