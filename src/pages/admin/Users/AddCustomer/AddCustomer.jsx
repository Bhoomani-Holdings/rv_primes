import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import BasicInfo from "../../../Registration/BasicInfo/BasicInfo";
import { KycDetails } from "../../../Registration/KYCDetails/KycDetails";
import NomineeInfo from "../../../Registration/NomineeInfo/NomineeInfo";
import { getUsers } from "../../../../services/userService";
import { BankDetails } from "../../../Registration/BankDetails/BankDetails";
import StaffCustomerPayment from "./StaffCustomerPayment";
import "./addCustomer.css";

const STEPS = [
  { key: "basic", label: "Basic & Address" },
  { key: "kyc", label: "KYC" },
  { key: "nominee", label: "Nominee" },
  { key: "bank", label: "Bank" },
  { key: "payment", label: "Payment" }
];

/**
 * Staff-assisted onboarding, shared by admin, manager and employee dashboards.
 * The current step lives in the URL (?step=basic|kyc|nominee|bank|payment&customer=<id>)
 * so a page refresh keeps the staff member on the same step.
 *
 * Props
 *  - basePath:     users list route, e.g. "/admin/users"
 *  - kycBasePath:  KYC approvals route, e.g. "/admin/kyc-approvals"
 *  - staffRole:    "admin" | "manager" | "employee"
 *  - entityLabel:  "User" or "Customer" (button / heading wording)
 */
export default function AddCustomer({ basePath, kycBasePath, staffRole = "admin", entityLabel = "User" }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const step = searchParams.get("step") || "basic";
  const customerId = searchParams.get("customer");
  const [customer, setCustomer] = useState(null);
  const [loadError, setLoadError] = useState("");

  const goToStep = useCallback((nextStep, id = customerId) => {
    setLoadError("");
    const params = { step: nextStep };
    if (id) params.customer = String(id);
    setSearchParams(params);
    document.querySelector(".add-customer")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [customerId, setSearchParams]);

  // Later steps need the customer record (email for KYC, status for payment).
  useEffect(() => {
    if (step === "basic") return undefined;
    if (!customerId) {
      setSearchParams({ step: "basic" }, { replace: true });
      return undefined;
    }
    let cancelled = false;
    getUsers()
      .then((users) => {
        if (cancelled) return;
        const found = users.find((user) => String(user.id) === String(customerId));
        if (found) setCustomer(found);
        else setLoadError(`${entityLabel} not found. Start again from basic details.`);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error.message || `Unable to load ${entityLabel.toLowerCase()} details.`);
      });
    return () => { cancelled = true; };
  }, [customerId, entityLabel, setSearchParams, step]);

  const backToList = () => navigate(basePath);
  const activeIndex = Math.max(0, STEPS.findIndex((item) => item.key === step));
  const needsCustomer = step !== "basic";
  const customerReady = customer && String(customer.id) === String(customerId);

  return (
    <section className="add-customer">
      <div className="add-customer-top">
        <button type="button" className="add-customer-back" onClick={backToList}>
          ← Back to {entityLabel.toLowerCase()}s
        </button>
        <h1>Add {entityLabel}</h1>
        {customerReady && (
          <p className="add-customer-who">
            {customer.fullName} · {customer.investorId || `#${customer.id}`}
          </p>
        )}
      </div>

      <ol className="add-customer-stepper" aria-label="Onboarding progress">
        {STEPS.map((item, index) => (
          <li
            key={item.key}
            className={index < activeIndex ? "is-done" : index === activeIndex ? "is-active" : ""}
            aria-current={index === activeIndex ? "step" : undefined}
          >
            <span className="add-customer-step-dot">{index < activeIndex ? "✓" : index + 1}</span>
            <span className="add-customer-step-label">{item.label}</span>
          </li>
        ))}
      </ol>

      {needsCustomer && loadError && (
        <div className="add-customer-message is-error" role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={() => { setLoadError(""); setSearchParams({ step: "basic" }); }}>Start again</button>
        </div>
      )}
      {needsCustomer && !loadError && !customerReady && (
        <div className="add-customer-message" role="status">Loading {entityLabel.toLowerCase()} details…</div>
      )}

      <div className="add-customer-step">
        {step === "basic" && (
          <BasicInfo
            staffMode
            onCancel={backToList}
            onCustomerCreated={(created) => {
              setCustomer(created);
              window.dispatchEvent(new Event("pending-user-count-updated"));
              goToStep("kyc", created.id);
            }}
          />
        )}

        {step === "kyc" && customerReady && (
          <KycDetails
            key={`kyc-${customer.id}`}
            staffCustomerEmail={customer.email}
            onCancel={backToList}
            onStaffKycSubmitted={(updated) => {
              setCustomer((current) => ({ ...current, ...updated }));
              goToStep("nominee");
            }}
          />
        )}

        {step === "nominee" && customerReady && (
          <NomineeInfo
            key={`nominee-${customer.id}`}
            staffCustomerEmail={customer.email}
            onCancel={() => goToStep("kyc")}
            onStaffNomineeSubmitted={(updated) => {
              setCustomer((current) => ({ ...current, ...updated }));
              goToStep(customer.approvalStatus === "Approved" ? "payment" : "bank");
            }}
          />
        )}

        {step === "bank" && customerReady && (
          <BankDetails
            key={`bank-${customer.id}`}
            staffCustomerEmail={customer.email}
            onCancel={() => goToStep("nominee")}
            onStaffBankSubmitted={(updated) => {
              setCustomer((current) => ({ ...current, ...updated }));
              goToStep("payment");
            }}
          />
        )}

        {step === "payment" && customerReady && (
          <StaffCustomerPayment
            customer={customer}
            staffRole={staffRole}
            kycReviewPath={kycBasePath ? `${kycBasePath}/${customer.id}` : ""}
            onCustomerUpdated={setCustomer}
            onFinish={backToList}
          />
        )}
      </div>
    </section>
  );
}
