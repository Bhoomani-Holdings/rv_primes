import { useCallback, useEffect, useRef, useState } from "react";
import { authApi } from "../../api/authApi";
import "./OtpVerification.css";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SEC = 30;

/**
 * Professional OTP verification panel for investor register / login.
 * - Backend never returns the OTP value.
 * - 10-digit mobile enforced before send.
 * - 5-minute expiry countdown, resend limits surfaced from API.
 */
export default function OtpVerification({
  mobileNumber,
  purpose, // "register" | "login"
  email = "",
  onVerified,
  onCancel,
  title = "Verify mobile number",
  subtitle
}) {
  const [otpDigits, setOtpDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [expiresIn, setExpiresIn] = useState(0);
  const [resendsRemaining, setResendsRemaining] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [mobileHint, setMobileHint] = useState("");
  const [sentOnce, setSentOnce] = useState(false);
  const inputsRef = useRef([]);

  const normalizedMobile = String(mobileNumber || "").replace(/\D/g, "").slice(-10);

  useEffect(() => {
    if (expiresIn <= 0) return undefined;
    const id = window.setInterval(() => setExpiresIn((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [expiresIn]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = window.setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const handleSend = useCallback(async () => {
    setError("");
    setMessage("");
    if (!/^[6-9]\d{9}$/.test(normalizedMobile)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setSending(true);
    try {
      const result = await authApi.sendOtp({
        mobileNumber: normalizedMobile,
        purpose,
        email
      });
      setSentOnce(true);
      setExpiresIn(result.expiresInSeconds || 300);
      setResendsRemaining(result.resendsRemaining);
      setMobileHint(result.mobileHint || `******${normalizedMobile.slice(-4)}`);
      setCooldown(RESEND_COOLDOWN_SEC);
      setMessage(result.message || "OTP sent successfully.");
      setOtpDigits(Array(OTP_LENGTH).fill(""));
      window.setTimeout(() => inputsRef.current[0]?.focus(), 50);
    } catch (err) {
      setError(err.message || "Unable to send OTP.");
    } finally {
      setSending(false);
    }
  }, [email, normalizedMobile, purpose]);

  useEffect(() => {
    if (!normalizedMobile || normalizedMobile.length !== 10) return undefined;
    const timerId = window.setTimeout(() => {
      void handleSend();
    }, 0);
    return () => window.clearTimeout(timerId);
  }, [handleSend, normalizedMobile]);

  const handleChange = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (digit && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill("");
    pasted.split("").forEach((ch, i) => { next[i] = ch; });
    setOtpDigits(next);
    inputsRef.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerify = async (event) => {
    event?.preventDefault?.();
    setError("");
    setMessage("");
    const otp = otpDigits.join("");
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit OTP.");
      return;
    }
    setVerifying(true);
    try {
      const result = await authApi.verifyOtp({
        mobileNumber: normalizedMobile,
        purpose,
        otp
      });
      onVerified?.({
        verificationToken: result.verificationToken,
        mobileNumber: result.mobileNumber || normalizedMobile
      });
    } catch (err) {
      setError(err.message || "Unable to verify OTP.");
      if (err.code === "OTP_EXPIRED") setExpiresIn(0);
    } finally {
      setVerifying(false);
    }
  };

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="otp-panel" role="dialog" aria-labelledby="otp-title">
      <h2 id="otp-title">{title}</h2>
      <p className="otp-subtitle">
        {subtitle ||
          (sentOnce
            ? `Enter the 6-digit OTP sent to ${mobileHint || "your mobile"}. Valid for 5 minutes.`
            : "We will send a 6-digit OTP to your registered mobile number.")}
      </p>

      <form className="otp-form" onSubmit={handleVerify}>
        <div className="otp-inputs" onPaste={handlePaste}>
          {otpDigits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => { inputsRef.current[index] = el; }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              aria-label={`OTP digit ${index + 1}`}
              disabled={verifying}
            />
          ))}
        </div>

        <div className="otp-meta">
          {expiresIn > 0 ? (
            <span className="otp-timer">Expires in {formatTime(expiresIn)}</span>
          ) : sentOnce ? (
            <span className="otp-timer expired">OTP expired</span>
          ) : null}
          {resendsRemaining != null && (
            <span className="otp-resends">{resendsRemaining} resend(s) left</span>
          )}
        </div>

        {error && <p className="otp-error" role="alert">{error}</p>}
        {message && !error && <p className="otp-success">{message}</p>}

        <button type="submit" className="otp-btn primary" disabled={verifying || sending}>
          {verifying ? "Verifying…" : "Verify OTP"}
        </button>

        <div className="otp-actions">
          <button
            type="button"
            className="otp-btn ghost"
            onClick={handleSend}
            disabled={sending || cooldown > 0 || (resendsRemaining !== null && resendsRemaining <= 0)}
          >
            {sending
              ? "Sending…"
              : cooldown > 0
                ? `Resend in ${cooldown}s`
                : "Resend OTP"}
          </button>
          {onCancel && (
            <button type="button" className="otp-btn ghost" onClick={onCancel} disabled={verifying}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
