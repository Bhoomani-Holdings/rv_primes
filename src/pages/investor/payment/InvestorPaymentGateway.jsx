import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getProjects } from "../../../services/dashboardService";
import {
  createRazorpayOrder,
  getInvestorPaymentConfig,
  processInvestorSelfPayment,
  verifyRazorpayPayment
} from "../../../services/investorService";
import { ROUTES } from "../../../routes/routesPath";
import { useInvestmentBasket } from "../../../hooks/useInvestmentBasket";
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

const loadRazorpayScript = () => new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const existing = document.querySelector('script[data-razorpay-checkout]');
  const script = existing || document.createElement("script");
  script.addEventListener("load", () => resolve(), { once: true });
  script.addEventListener("error", () => reject(new Error("Unable to load Razorpay. Check your internet connection.")), { once: true });
  if (!existing) {
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.razorpayCheckout = "true";
    document.body.appendChild(script);
  }
});

// Creates the order on the server, opens Razorpay Checkout, and resolves with the server-verified result.
const payWithRazorpay = async (lines) => {
  const order = await createRazorpayOrder(lines);
  await loadRazorpayScript();
  return new Promise((resolve, reject) => {
    let paid = false;
    const checkout = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      order_id: order.orderId,
      name: "Bhoomani Holdings",
      description: lines.length > 1 ? `${lines.length} properties` : order.lines?.[0]?.projectName || "Property investment",
      prefill: order.customer,
      theme: { color: "#d6ad52" },
      handler: async (response) => {
        paid = true;
        try {
          resolve(await verifyRazorpayPayment(response));
        } catch (err) {
          reject(err);
        }
      },
      modal: {
        ondismiss: () => {
          if (!paid) reject(new Error("Payment was cancelled."));
        }
      }
    });
    checkout.on("payment.failed", (response) => {
      reject(new Error(response?.error?.description || "Payment failed. Please try again."));
    });
    checkout.open();
  });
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
  const { items: cartItems, removeItem: removeCartItem } = useInvestmentBasket();
  const [cartResults, setCartResults] = useState([]);
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);
  const [cartMethod, setCartMethod] = useState("UPI");
  // Cart checkout: opened from the cart's Buy Now, or when the cart has items and no single project was picked.
  const cartMode = searchParams.get("source") === "cart" || (!requestedProjectId && cartItems.length > 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [step, setStep] = useState("form"); // form | processing | success
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [investorName, setInvestorName] = useState("");

  useEffect(() => {
    getInvestorPaymentConfig()
      .then((config) => setRazorpayEnabled(Boolean(config?.razorpayEnabled)))
      .catch(() => setRazorpayEnabled(false));
  }, []);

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

  const markPaid = () => {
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
    if (razorpayEnabled) {
      try {
        if (!form.projectId) throw new Error("Select a project to invest in.");
        const verified = await payWithRazorpay([{
          projectId: form.projectId,
          units,
          location: form.location.trim(),
          unit: form.unit.trim()
        }]);
        setResult({ ...verified, holding: verified.items?.[0] });
        setStep("success");
        markPaid();
      } catch (err) {
        setError(err.message || "Payment failed. Please try again.");
        setStep("form");
      } finally {
        setBusy(false);
      }
      return;
    }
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

  const submitCart = async () => {
    setError("");
    if (!cartItems.length) {
      setError("Your cart is empty.");
      return;
    }
    if (cartItems.some((item) => !(Number(item.amount) > 0))) {
      setError("Every property in your cart needs an amount. Go back to the cart to fix it.");
      return;
    }
    setBusy(true);
    if (razorpayEnabled) {
      try {
        const verified = await payWithRazorpay(cartItems.map((item) => ({
          projectId: item.projectId,
          ...(item.sqYards ? { sqYards: Number(item.sqYards) } : { units: Number(item.quantity) || 1 }),
          location: item.location || ""
        })));
        const paidItems = verified.items || [];
        setCartResults(paidItems.map((paid) => ({
          name: paid.projectName,
          result: { payment: { reference: verified.payment?.reference, amount: paid.amount } }
        })));
        cartItems.forEach((item) => removeCartItem(item.projectId));
        setStep("success");
        markPaid();
      } catch (err) {
        setError(err.message || "Payment failed. Please try again.");
        setStep("form");
      } finally {
        setBusy(false);
      }
      return;
    }
    setStep("processing");
    const done = [];
    try {
      await new Promise((r) => setTimeout(r, 1200));
      for (const item of cartItems) {
        const units = Number(item.quantity) || 1;
        const paymentResult = await processInvestorSelfPayment({
          projectId: item.projectId,
          projectName: item.name,
          location: item.location || "",
          unit: item.sqYards ? `${item.sqYards} sq yd` : `Unit-${units}`,
          units,
          investedAmount: Number(item.amount),
          currentValue: Number(item.amount),
          paymentMethod: cartMethod,
          notes: "Purchased from cart"
        });
        done.push({ name: item.name, result: paymentResult });
        removeCartItem(item.projectId);
      }
      setCartResults(done);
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
      if (done.length) setCartResults(done);
      setError(
        `${err.message || "Payment failed."}${done.length ? ` ${done.length} item(s) were paid and removed from your cart.` : ""} Please try again.`
      );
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
            Welcome, <strong>{investorName}</strong>. Your KYC is approved. {razorpayEnabled
              ? "Complete your payment to unlock your investor dashboard."
              : "Use demo mode to record a sample investment and unlock your investor dashboard. No money will be collected."}
          </p>
        </header>

        <section className="inv-pay-card" aria-labelledby="inv-pay-title">
          <div className="inv-pay-card-head">
            <h2 id="inv-pay-title">
              {step === "success" ? (razorpayEnabled ? "Payment successful" : "Demo payment recorded") : "Payment Gateway"}
            </h2>
            <span className="inv-pay-badge">{razorpayEnabled ? "Razorpay secure" : "Demo mode"}</span>
          </div>

          {step === "form" && cartMode && (
            <div className="inv-pay-form">
              <div className="inv-pay-beneficiary">
                <strong>{razorpayEnabled ? "Secure online payment" : "Demo payment mode"}</strong>
                <span>{razorpayEnabled ? "You will pay securely with Razorpay (UPI, cards, net banking). The final amount is confirmed from current project pricing." : "No real payment will be collected. Paying records an investment for each property in your cart."}</span>
              </div>

              {cartItems.length === 0 ? (
                <p className="inv-pay-cart-empty">
                  Your cart is empty. <button type="button" className="inv-pay-link" onClick={() => navigate(ROUTES.INVESTOR_PROJECTS)}>Browse projects</button>
                </p>
              ) : (
                <ul className="inv-pay-cart-list">
                  {cartItems.map((item) => (
                    <li key={item.projectId}>
                      <span>
                        <strong>{item.name}</strong>
                        <small>{item.sqYards ? `${item.sqYards} sq yd` : `${item.quantity} ${Number(item.quantity) === 1 ? "unit" : "units"}`}</small>
                      </span>
                      <b>{formatCurrency(item.amount)}</b>
                    </li>
                  ))}
                  <li className="inv-pay-cart-total">
                    <span>Total payable</span>
                    <b>{formatCurrency(cartTotal)}</b>
                  </li>
                </ul>
              )}

              <label>
                Method
                <select value={cartMethod} onChange={(event) => setCartMethod(event.target.value)}>
                  <option value="UPI">UPI</option>
                  <option value="Net Banking">Net Banking</option>
                  <option value="NEFT / RTGS">NEFT / RTGS</option>
                </select>
              </label>

              {error && (
                <p className="inv-pay-error" role="alert">
                  {error}
                </p>
              )}

              <button type="button" className="inv-pay-submit" onClick={submitCart} disabled={busy || cartItems.length === 0}>
                {razorpayEnabled ? "Pay with Razorpay" : `Pay ${formatCurrency(cartTotal)}`}
              </button>
              <button type="button" className="inv-pay-link" onClick={() => navigate(ROUTES.INVESTOR_CART)}>
                Back to cart
              </button>
            </div>
          )}

          {step === "form" && !cartMode && (
            <form className="inv-pay-form" onSubmit={submit}>
              <div className="inv-pay-beneficiary">
                <strong>{razorpayEnabled ? "Secure online payment" : "Demo payment mode"}</strong>
                <span>{razorpayEnabled ? "You will pay securely with Razorpay (UPI, cards, net banking)." : "No real payment will be collected. Submitting creates a simulated investment record for testing."}</span>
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
                {razorpayEnabled ? "Pay with Razorpay" : "Simulate payment"}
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

          {step === "success" && cartResults.length > 0 && (
            <div className="inv-pay-success">
              <div className="inv-pay-success-icon" aria-hidden="true">
                ✓
              </div>
              <h3>{razorpayEnabled ? "Payment successful" : "Demo payment recorded"}</h3>
              <ul className="inv-pay-cart-list">
                {cartResults.map(({ name, result: r }) => (
                  <li key={r.payment?.reference || name}>
                    <span>
                      <strong>{name}</strong>
                      <small>Ref: {r.payment?.reference}</small>
                    </span>
                    <b>{formatCurrency(r.payment?.amount)}</b>
                  </li>
                ))}
              </ul>
              <p className="inv-pay-success-note">
                {razorpayEnabled ? "Your purchases are now in My Investments." : "This was a simulated transaction; no money was charged. Your purchases are now in My Investments."}
              </p>
              <button type="button" className="inv-pay-submit" onClick={goToDashboard}>
                Open investor dashboard
              </button>
            </div>
          )}

          {step === "success" && cartResults.length === 0 && result && (
            <div className="inv-pay-success">
              <div className="inv-pay-success-icon" aria-hidden="true">
                ✓
              </div>
              <h3>{razorpayEnabled ? "Payment successful" : "Demo payment recorded"}</h3>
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
                {razorpayEnabled ? "Your investor dashboard is now unlocked." : "This was a simulated transaction; no money was charged. Your investor dashboard is now unlocked."}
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
