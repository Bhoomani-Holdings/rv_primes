import { useState } from "react";
import { authApi } from "../../../api/authApi";

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export default function ForgotPassword({ initialEmail, onBack, onDone }) {
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const run = async (action) => {
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const sendOtp = () => run(async () => {
    const result = await authApi.forgotPassword(email);
    setOtpSent(true);
    setMessage(result.message);
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!otpSent) return sendOtp();
    if (!PASSWORD_PATTERN.test(password)) {
      return setMessage("Use at least 8 characters with uppercase, lowercase, number and symbol.");
    }
    if (password !== confirmPassword) return setMessage("Passwords do not match.");
    return run(async () => {
      await authApi.resetPassword({ email, otp, password, confirmPassword });
      onDone();
    });
  };

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <label htmlFor="reset-email">Email</label>
      <input id="reset-email" type="email" autoComplete="email" value={email} readOnly={otpSent}
        onChange={(event) => setEmail(event.target.value)} required />

      {otpSent && (
        <>
          <label htmlFor="reset-otp">OTP from your email</label>
          <input id="reset-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} required />

          <label htmlFor="reset-password">Create new password</label>
          <input id="reset-password" type={show ? "text" : "password"} autoComplete="new-password" value={password}
            onChange={(event) => setPassword(event.target.value)} required />

          <label htmlFor="reset-confirm">Confirm password</label>
          <input id="reset-confirm" type={show ? "text" : "password"} autoComplete="new-password" value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)} required />

          <button type="button" className="login-forgot" onClick={() => setShow((value) => !value)}>
            {show ? "Hide passwords" : "Show passwords"}
          </button>
        </>
      )}

      <button type="submit" disabled={busy}>
        {busy ? "Please wait..." : otpSent ? "Change password" : "Send OTP"}
      </button>
      {otpSent && (
        <button type="button" className="login-forgot" disabled={busy} onClick={sendOtp}>Resend OTP</button>
      )}
      {message && <p className="login-message" role="status">{message}</p>}
      <button type="button" className="login-forgot" onClick={onBack}>Back to login</button>
    </form>
  );
}
