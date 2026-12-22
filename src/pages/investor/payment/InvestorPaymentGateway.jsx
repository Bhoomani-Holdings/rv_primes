import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getProjects } from "../../../services/dashboardService";
import { processInvestorSelfPayment } from "../../../services/investorService";
import { ROUTES } from "../../../routes/routesPath";
import "./InvestorPaymentGateway.css";

const formatCurrency = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);
};

const emptyForm = {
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

export default function InvestorPaymentGateway() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedProjectId = searchParams.get("projectId");
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [step, setStep] = useState("form"); // form | processing | success
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [investorName, setInvestorName] = useState("");

  useEffect(() => {
    try {
      const session = JSON.parse(sessionStorage.getItem("investorSession") || "null");
      setInvestorName(session?.fullName || session?.email || "Investor");
    } catch {
      setInvestorName("Investor");
    }
    getProjects()
      .then((data) => {
        const projectList = Array.isArray(data) ? data : [];
        setProjects(projectList);
        const requestedProject = projectList.find((project) =>
          String(project.id ?? project._id) === String(requestedProjectId)
        );
        if (requestedProject) {
          const pricePerUnit = Number(requestedProject.totalUnits) > 0
            ? Number(requestedProject.currentValue) / Number(requestedProject.totalUnits)
            : null;
          const units = 1;
          setForm((current) => ({
            ...current,
            projectId: String(requestedProject.id ?? requestedProject._id),
            projectName: requestedProject.name || "",
            location: requestedProject.city || requestedProject.location || requestedProject.address || "",
            investedAmount: pricePerUnit > 0 ? String(Math.round(pricePerUnit * units)) : current.investedAmount,
            currentValue: pricePerUnit > 0 ? String(Math.round(pricePerUnit * units)) : current.currentValue
          }));
        }
      })
      .catch(() => setProjects([]));
  }, [requestedProjectId]);

  const onProjectSelect = (event) => {
    const id = event.target.value;
    const project = projects.find((p) => String(p.id ?? p._id) === String(id));
    if (!project) {
      setForm((f) => ({ ...f, projectId: "", projectName: "", location: "" }));
      return;
    }
    const pricePerUnit =
      Number(project.totalUnits) > 0 && Number(project.currentValue) >= 0
        ? Number(project.currentValue) / Number(project.totalUnits)
        : null;
    const units = Number(form.units) || 1;
    setForm((f) => ({
      ...f,
      projectId: String(project.id ?? project._id),
      projectName: project.name || "",
      location: project.city || project.location || project.address || "",
      investedAmount: pricePerUnit ? String(Math.round(pricePerUnit * units)) : f.investedAmount,
      currentValue: pricePerUnit ? String(Math.round(pricePerUnit * units)) : f.currentValue
    }));
  };

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((f) => {
      const next = { ...f, [name]: value };
      if (name === "units" && f.projectId) {
        const project = projects.find((p) => String(p.id ?? p._id) === String(f.projectId));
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

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const units = Number(form.units);
    const amount = Number(form.investedAmount);
    if (!form.projectName.trim()) {
      setError("Select a project to invest in.");
      return;
    }
    if (!Number.isFinite(units) || units <= 0) {
      setError("Enter a valid number of units.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid investment amount.");
      return;
    }

    setBusy(true);
    setStep("processing");
    try {
      await new Promise((r) => setTimeout(r, 1600));
      const paymentResult = await processInvestorSelfPayment({
        projectId: form.projectId,
        projectName: form.projectName.trim(),
        location: form.location.trim(),
        unit: form.unit.trim() || `Unit-${units}`,
        units,
        investedAmount: amount,
        currentValue: form.currentValue ? Number(form.currentValue) : amount,
        paymentMethod: form.paymentMethod,
        notes: form.notes.trim()
      });
      setResult(paymentResult);
      setStep("success");
      try {
        const session = JSON.parse(sessionStorage.getItem("investorSession") || "null");
        if (session) {
          session.paymentCompleted = true;
          sessionStorage.setItem("investorSession", JSON.stringify(session));
        }
      } catch {
        /* ignore */
      }
      window.dispatchEvent(new Event("investor-payment-completed"));
    } catch (err) {
      setError(err.message || "Payment failed. Please try again.");
      setStep("form");
    } finally {
      setBusy(false);
    }
  };

  const goToDashboard = () => {
    navigate(ROUTES.INVESTOR, { replace: true });
  };

  return (
    <div className="inv-pay-page">
      <div className="inv-pay-shell">
        <header className="inv-pay-header">
          <p className="inv-pay-brand">Bhoomani Holdings</p>
          <h1>Complete your investment payment</h1>
          <p className="inv-pay-lead">
            Welcome, <strong>{investorName}</strong>. Your KYC is approved. Use demo mode to record a sample investment
            and unlock your investor dashboard. No money will be collected.
          </p>
        </header>

        <section className="inv-pay-card" aria-labelledby="inv-pay-title">
          <div className="inv-pay-card-head">
            <h2 id="inv-pay-title">
              {step === "success" ? "Demo payment recorded" : "Payment Gateway"}
            </h2>
            <span className="inv-pay-badge">Demo mode</span>
          </div>

          {step === "form" && (
            <form className="inv-pay-form" onSubmit={submit}>
              <div className="inv-pay-beneficiary">
                <strong>Demo payment mode</strong>
                <span>No real payment will be collected. Submitting creates a simulated investment record for testing.</span>
              </div>

              <label>
                Select project
                <select value={form.projectId} onChange={onProjectSelect} required>
                  <option value="">Choose a project</option>
                  {projects.map((p) => (
                    <option key={p.id ?? p._id} value={p.id ?? p._id}>
                      {p.name}
                      {p.city ? ` · ${p.city}` : ""}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Project name
                <input name="projectName" value={form.projectName} onChange={updateField} required />
              </label>

              <div className="inv-pay-row">
                <label>
                  Location
                  <input name="location" value={form.location} onChange={updateField} />
                </label>
                <label>
                  Unit / plot
                  <input name="unit" value={form.unit} onChange={updateField} placeholder="e.g. Plot-12A" />
                </label>
              </div>

              <div className="inv-pay-row">
                <label>
                  Units
                  <input name="units" type="number" min="0.01" step="any" value={form.units} onChange={updateField} required />
                </label>
                <label>
                  Amount (₹)
                  <input
                    name="investedAmount"
                    type="number"
                    min="1"
                    step="1"
                    value={form.investedAmount}
                    onChange={updateField}
                    required
                  />
                </label>
              </div>

              <div className="inv-pay-row">
                <label>
                  Current value (₹)
                  <input name="currentValue" type="number" min="0" step="1" value={form.currentValue} onChange={updateField} />
                </label>
                <label>
                  Method
                  <select name="paymentMethod" value={form.paymentMethod} onChange={updateField}>
                    <option value="UPI">UPI</option>
                    <option value="Net Banking">Net Banking</option>
                    <option value="NEFT / RTGS">NEFT / RTGS</option>
                  </select>
                </label>
              </div>

              <label>
                Notes (optional)
                <textarea name="notes" rows={2} value={form.notes} onChange={updateField} />
              </label>

              {error && (
                <p className="inv-pay-error" role="alert">
                  {error}
                </p>
              )}

              <button type="submit" className="inv-pay-submit" disabled={busy}>
                Simulate payment
              </button>
            </form>
          )}

          {step === "processing" && (
            <div className="inv-pay-processing">
              <div className="inv-pay-spinner" aria-hidden="true" />
              <p>Simulating payment…</p>
              <small>No real payment will be collected</small>
            </div>
          )}

          {step === "success" && result && (
            <div className="inv-pay-success">
              <div className="inv-pay-success-icon" aria-hidden="true">
                ✓
              </div>
              <h3>Demo payment recorded</h3>
              <p>{result.message}</p>
              <dl className="inv-pay-receipt">
                <div>
                  <dt>Reference</dt>
                  <dd>{result.payment?.reference}</dd>
                </div>
                <div>
                  <dt>Amount</dt>
                  <dd>{formatCurrency(result.payment?.amount)}</dd>
                </div>
                <div>
                  <dt>Project</dt>
                  <dd>{result.holding?.projectName}</dd>
                </div>
                <div>
                  <dt>Units owned</dt>
                  <dd>{result.holding?.units}</dd>
                </div>
              </dl>
              <p className="inv-pay-success-note">
                This was a simulated transaction; no money was charged. Your investor dashboard is now unlocked.
              </p>
              <button type="button" className="inv-pay-submit" onClick={goToDashboard}>
                Open investor dashboard
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
