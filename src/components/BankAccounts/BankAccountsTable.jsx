import { SLOTS, reviewedBy } from "./bankAccountUtils";
import "./BankAccounts.css";

const COLUMNS = [
  ["accountHolderName", "Account holder name"],
  ["bankName", "Bank name"],
  ["branchName", "Branch name"],
  ["bankAddress", "Bank address"],
  ["accountNumber", "Account number"],
  ["ifscCode", "IFSC code"]
];

// Read-only Primary / Secondary / 3rd account sheet for staff screens.
export default function BankAccountsTable({ accounts }) {
  const bySlot = [1, 2, 3].map((slot) => accounts.find((account) => account.priority === slot));
  return (
    <div className="bank-accounts__scroll">
      <table className="bank-accounts__table">
        <thead>
          <tr>
            <th scope="col">Account</th>
            {COLUMNS.map(([name, label]) => <th scope="col" key={name}>{label}</th>)}
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {bySlot.map((account, index) => (
            <tr key={index}>
              <th scope="row">{SLOTS[index + 1]}</th>
              {COLUMNS.map(([name]) => <td key={name}>{account?.[name] || "—"}</td>)}
              <td>
                {account ? (
                  <>
                    <span className={`bank-accounts__status bank-accounts__status--${account.status.toLowerCase()}`}>{account.status}</span>
                    {account.status !== "Pending" && <p className="bank-accounts__note">{reviewedBy(account)}</p>}
                    {account.status === "Rejected" && account.review?.reason && (
                      <p className="bank-accounts__error">{account.review.reason}</p>
                    )}
                  </>
                ) : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
