import { useState } from "react";
import { changeInvestorPassword } from "../../services/investorService";
import "./ChangePassword.css";

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };
const FIELDS = [
  ["currentPassword", "Current password", "current-password"],
  ["newPassword", "Create new password", "new-password"],
  ["confirmPassword", "Confirm password", "new-password"],
];

const block = (event) => event.preventDefault();
// New password cannot be copied out; confirm password must be typed by hand.
const GUARDS = {
  newPassword: { onCopy: block, onCut: block, onDragStart: block },
  confirmPassword: { onPaste: block, onDrop: block },
};

export default function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const close = () => {
    setOpen(false);
    setValues(EMPTY);
    setShow(false);
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!PASSWORD_PATTERN.test(values.newPassword)) {
      return setError("Use at least 8 characters with uppercase, lowercase, number and symbol.");
    }
    if (values.newPassword !== values.confirmPassword) return setError("Passwords do not match.");
    setSaving(true);
    setError("");
    try {
      const result = await changeInvestorPassword(values);
      close();
      setSuccess(result.message);
    } catch (changeError) {
      setError(changeError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="change-password">
      <div className="change-password__header">
        <h2>Password</h2>
        {!open && (
          <button type="button" onClick={() => { setSuccess(""); setOpen(true); }}>Change password</button>
        )}
      </div>
      {success && <p className="change-password__success" role="status">{success}</p>}

      {open && (
        <form onSubmit={handleSubmit}>
          <div className="change-password__fields">
            {FIELDS.map(([name, label, autoComplete]) => (
              <label key={name}>
                <span>{label}</span>
                <input
                  type={show ? "text" : "password"}
                  autoComplete={autoComplete}
                  value={values[name]}
                  onChange={(event) => { setValues({ ...values, [name]: event.target.value }); setError(""); }}
                  {...GUARDS[name]}
                  required
                />
              </label>
            ))}
          </div>
          <label className="change-password__show">
            <input type="checkbox" checked={show} onChange={(event) => setShow(event.target.checked)} />
            Show passwords
          </label>
          {error && <p className="change-password__error" role="alert">{error}</p>}
          <div className="change-password__actions">
            <button type="submit" disabled={saving}>{saving ? "Saving..." : "Update password"}</button>
            <button type="button" className="change-password__cancel" onClick={close} disabled={saving}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}
