# Investor flow: KYC → Payment Gateway → Dashboard + Documents

## Client showcase flow

1. **Investor registers & submits KYC** (documents + face verification).
2. **Admin** reviews KYC under **KYC Approvals** and sets status to **Approved**.
3. Investor logs in (or reloads):
   - If KYC is **not** approved → only KYC status page.
   - If KYC **is** approved but **no payment yet** → **only the Payment Gateway** (full screen). Dashboard is blocked.
4. Investor completes payment to **Bhoomani Holdings – CEO Settlement Account**.
5. After successful payment:
   - Investor **dashboard unlocks** (sidebar + all sections).
   - **My Investments** shows the purchased property / units owned.
   - **Documents** shows:
     - **Left:** KYC docs + Face Verification (Front / Left / Right)
     - **Right:** Property **Sale Deed** templates for owned projects (data from admin project form + investor profile)

## Admin still has (optional)
- On KYC investor details: ownership table + admin-side payment gateway (for staff-assisted settlement).

## APIs
- `GET  /api/investor/access-status` → `{ kycApproved, paymentCompleted, holdingsCount }`
- `POST /api/investor/process-payment` → investor self-pay → creates holding + ledger
- `GET  /api/investor/documents` → `{ documents, propertyDocuments }`

## Demo steps
1. Approve an investor’s KYC in admin.
2. Log in as that investor → you should land on **Payment Gateway only**.
3. Select project, units, amount → **Pay to Bhoomani Holdings**.
4. Open dashboard → investments list populated.
5. Open **Documents** → left = KYC/face, right = Sale Deed for the purchased project.
