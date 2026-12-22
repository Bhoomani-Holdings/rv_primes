# OTP Verification – Investor Dashboard

## Summary
OTP verification is now enforced for **investor registration** and **investor login**.

OTP generation, storage, and verification happen **only on the backend**. API responses never include the OTP value.

## Rules enforced
| Rule | Implementation |
|------|----------------|
| 10-digit mobile | Indian mobile `^[6-9]\d{9}$` validated on UI and API |
| OTP expiry | **5 minutes** from send |
| Resend limit | **5 resends** per mobile+purpose |
| Lock | **24-hour lock** after 5 resends or 5 failed verify attempts |
| Backend-only | OTP hashed (SHA-256); never returned in JSON |

## API endpoints
- `POST /api/auth/otp/send`  
  Body: `{ mobileNumber, purpose: "register"|"login", email? }`  
  Response: `{ success, message, expiresInSeconds, resendsRemaining, mobileHint }`  
  **Does not include OTP.**

- `POST /api/auth/otp/verify`  
  Body: `{ mobileNumber, purpose, otp }`  
  Response: `{ success, verificationToken, mobileNumber }`  
  Registration must pass `otpVerificationToken` to `POST /api/users`.

## Flows
1. **Registration** – User fills Basic Info → OTP modal → verify → create account.  
2. **Login** – Email + password success → OTP on registered mobile → session activated.

## DLT registration (SMS – India)
Transactional SMS in India requires **DLT registration**.

**Action (start immediately):**  
Register entity **Bhoomani Holdings Pvt Ltd** on the operator DLT portal (Jio / Airtel / Vi / BSNL as applicable).

Required:
1. Entity registration under **Bhoomani Holdings Pvt Ltd**
2. Header / Sender ID (e.g. `BHOOMI`)
3. OTP content template approval (include `{#var#}` for OTP)
4. Store `DLT_ENTITY_ID` and `DLT_OTP_TEMPLATE_ID` in backend env
5. Set `SMS_PROVIDER=msg91` (or chosen gateway) and API keys

Until DLT + provider are live, the server uses `SMS_PROVIDER=console` and logs OTP to server logs only (never to the client).

## Files touched
- `backend/server.js` – OTP schema, send/verify routes, registration gate
- `src/api/authApi.js` – `sendOtp`, `verifyOtp`
- `src/services/userService.js` – passes `otpVerificationToken`
- `src/components/OtpVerification/` – reusable OTP UI
- `src/pages/public/login/login.jsx` – login OTP step
- `src/pages/Registration/BasicInfo/BasicInfo.jsx` – registration OTP step
- `src/pages/Registration/BasicInfo/basicinfovalidations.js` – 10-digit mobile

## Client demo notes
- For local/demo: watch backend console for `[SMS][console] ... otp=######`
- Production: complete DLT under Bhoomani Holdings Pvt Ltd, then switch `SMS_PROVIDER`
