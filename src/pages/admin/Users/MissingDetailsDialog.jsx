import { useState } from "react";
import { addMissingUserDetails } from "../../../services/userService";
import { getMissingFields } from "./missingDetailsFields";
import "./missingDetails.css";

const STEP_LABELS = { kyc: "KYC", nominee: "nominee", bank: "bank" };

export default function MissingDetailsDialog({ user, nextStep, onContinue, onClose, onSaved }) {
  const [values, setValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const missing = getMissingFields(user);

  const save = async (event) => {
    event.preventDefault();
    const payload = { details: {}, nomineeDetails: {} };
    missing.forEach(({ name, nominee }) => {
      const value = (values[name] || "").trim();
      if (value) payload[nominee ? "nomineeDetails" : "details"][name] = value;
    });
    if (![...Object.keys(payload.details), ...Object.keys(payload.nomineeDetails)].length) {
      setError("Fill at least one field before saving.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      onSaved(await addMissingUserDetails(user.id, payload));
    } catch (saveError) {
      setError(saveError.message);
      setSaving(false);
    }
  };

  return (
    <div className="mdd-backdrop">
      <form className="mdd-dialog" role="dialog" aria-modal="true" aria-labelledby="mdd-title" onSubmit={save}>
        <h2 id="mdd-title">Add details for {user.fullName}</h2>
        {nextStep && STEP_LABELS[nextStep] && (
          <button type="button" className="mdd-link" onClick={onContinue}>
            Fill missing {STEP_LABELS[nextStep]} details
          </button>
        )}
        <div className="mdd-grid">
          {missing.map(({ name, label, options, ...inputProps }) => {
            const common = {
              value: values[name] || "",
              onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
            };
            return (
              <label key={name}>
                {label}
                {options ? (
                  <select {...common}>
                    <option value="">Select</option>
                    {options.map((option) => <option key={option}>{option}</option>)}
                  </select>
                ) : (
                  <input type="text" {...inputProps} {...common} />
                )}
              </label>
            );
          })}
        </div>
        {error && <p className="user-details-error" role="alert">{error}</p>}
        <div className="mdd-actions">
          <button type="button" onClick={onClose} disabled={saving}>Cancel</button>
          {missing.length > 0 && (
            <button type="submit" className="mdd-save" disabled={saving}>{saving ? "Saving..." : "Save details"}</button>
          )}
        </div>
      </form>
    </div>
  );
}
