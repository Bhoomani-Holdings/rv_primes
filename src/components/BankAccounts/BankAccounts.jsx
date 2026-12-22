import { useEffect, useState } from "react";
import {
  deleteInvestorBankAccount,
  getInvestorBankAccounts,
  saveInvestorBankAccount,
  setInvestorBankPriority
} from "../../services/investorService";
import { SLOTS, reviewedBy } from "./bankAccountUtils";
import "./BankAccounts.css";

const EMPTY = { accountHolderName: "", bankName: "", accountNumber: "", ifscCode: "" };
const FIELDS = [
  ["accountHolderName", "Account holder name", { maxLength: 100 }],
  ["bankName", "Bank name", { maxLength: 100 }],
  ["branchName", "Branch name", { maxLength: 100 }],
  ["bankAddress", "Bank address", { maxLength: 250 }],
  ["accountNumber", "Account number", { inputMode: "numeric", pattern: "\\d{9,18}", maxLength: 18, title: "9 to 18 digits" }],
  ["ifscCode", "IFSC code", { pattern: "[A-Z]{4}0[A-Z0-9]{6}", maxLength: 11, title: "Example: SBIN0001234" }]
];

export default function BankAccounts() {
  const [accounts, setAccounts] = useState(null);
  const [editing, setEditing] = useState(null); // null, "new" or an account id
  const [form, setForm] = useState(EMPTY);
  const [slot, setSlot] = useState(1); // slot chosen for a new account
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = () => getInvestorBankAccounts()
    .then((result) => { setAccounts(result); setError(""); })
    .catch((loadError) => setError(loadError.message));

  useEffect(() => { load(); }, []);

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      setAccounts(await action());
      setEditing(null);
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
    }
  };

  const current = accounts?.find((account) => account._id === editing);
  const formSlot = current ? current.priority : slot;
  // Locked primary with a missing branch or address: only the blank fields are editable.
  const fillOnly = current?.priority === 1 && current.status !== "Rejected";

  const openForm = (account) => {
    setError("");
    setEditing(account ? account._id : "new");
    if (!account) setSlot([1, 2, 3].find((item) => !accounts.some((a) => a.priority === item)));
    setForm(account ? Object.fromEntries(FIELDS.map(([name]) => [name, account[name] || ""])) : EMPTY);
  };

  const submit = (event) => {
    event.preventDefault();
    run(() => saveInvestorBankAccount(
      editing === "new" ? { ...form, priority: slot } : form,
      editing === "new" ? null : editing
    ));
  };

  const remove = (account) => {
    if (window.confirm(`Delete the account ending ${account.accountNumber.slice(-4)}?`)) {
      run(() => deleteInvestorBankAccount(account._id));
    }
  };

  const bySlot = [1, 2, 3].map((item) => accounts?.find((account) => account.priority === item));

  return (
    <section className="bank-accounts" aria-label="Bank accounts">
      <div className="bank-accounts__head">
        <div>
          <h2>Bank accounts</h2>
        </div>
        {accounts && accounts.length < 3 && !editing && (
          <button type="button" className="bank-accounts__add" onClick={() => openForm()}>+ Add account</button>
        )}
      </div>

      {error && <p className="bank-accounts__error" role="alert">{error}</p>}
      {!accounts && !error && <p role="status">Loading bank accounts…</p>}
      {!accounts && error && <button type="button" onClick={load}>Try again</button>}
      {accounts && (
        <div className="bank-accounts__scroll">
          <table className="bank-accounts__table">
            <thead>
              <tr>
                <th scope="col">Account</th>
                {FIELDS.map(([name, label]) => <th scope="col" key={name}>{label}</th>)}
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {bySlot.map((account, index) => {
                const locked = account?.priority === 1 && account.status !== "Rejected";
                const missing = account && (!account.branchName || !account.bankAddress);
                return (
                  <tr key={index}>
                    <th scope="row">{SLOTS[index + 1]}</th>
                    {FIELDS.map(([name]) => <td key={name}>{account?.[name] || "—"}</td>)}
                    <td>
                      {account ? (
                        <span className={`bank-accounts__status bank-accounts__status--${account.status.toLowerCase()}`}>
                          {account.status}
                        </span>
                      ) : "—"}
                      {account && account.status !== "Pending" && (
                        <p className="bank-accounts__note">{reviewedBy(account)}</p>
                      )}
                      {account?.status === "Rejected" && account.review?.reason && (
                        <p className="bank-accounts__error">{account.review.reason}</p>
                      )}
                    </td>
                    <td>
                      {account ? (
                        <div className="bank-accounts__actions">
                          {locked && !missing && <span className="bank-accounts__note">Locked</span>}
                          {(!locked || missing) && (
                            <button type="button" disabled={busy} onClick={() => openForm(account)}>
                              {locked ? "Add branch details" : "Edit"}
                            </button>
                          )}
                          {account.priority !== 1 && (
                            <>
                              {account.status === "Approved" && (
                                <button
                                  type="button"
                                  className="bank-accounts__primary"
                                  disabled={busy}
                                  onClick={() => {
                                    if (window.confirm(`Make the account ending ${account.accountNumber.slice(-4)} your primary? Payments will go to this account.`)) {
                                      run(() => setInvestorBankPriority(account._id, 1));
                                    }
                                  }}
                                >
                                  Make primary
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => run(() => setInvestorBankPriority(account._id, account.priority === 2 ? 3 : 2))}
                              >
                                Make {SLOTS[account.priority === 2 ? 3 : 2]}
                              </button>
                              <button type="button" className="bank-accounts__delete" disabled={busy} onClick={() => remove(account)}>Delete</button>
                            </>
                          )}
                        </div>
                      ) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <form className="bank-accounts__form" onSubmit={submit}>
          <h3>{editing === "new" ? "Add bank account" : "Edit bank account"}</h3>
          {FIELDS.map(([name, label, props]) => (
            <div className="bank-accounts__field" key={name}>
              <label>
                <span>{name === "accountNumber" ? `${SLOTS[formSlot].replace(" account", "")} account number` : label}</span>
                <input
                  required
                  readOnly={fillOnly && !(["branchName", "bankAddress"].includes(name) && !current[name])}
                  autoComplete="off"
                  {...props}
                  value={form[name]}
                  onChange={(event) => setForm({
                    ...form,
                    [name]: name === "ifscCode" ? event.target.value.toUpperCase() : event.target.value
                  })}
                />
              </label>
              {name === "accountNumber" && editing === "new" && (
                <div className="bank-accounts__actions" role="group" aria-label="Account type">
                  {[1, 2, 3].map((item) => (
                    <button
                      type="button"
                      key={item}
                      aria-pressed={slot === item}
                      // Primary is filled first; a used slot cannot be picked again.
                      disabled={busy || accounts.some((a) => a.priority === item)
                        || (item !== 1 && !accounts.some((a) => a.priority === 1))}
                      onClick={() => setSlot(item)}
                    >
                      {SLOTS[item]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {editing === "new" && slot === 1 && (
            <p className="bank-accounts__note bank-accounts__wide">
              Check carefully: primary account details cannot be edited after sending.
            </p>
          )}
          <div className="bank-accounts__actions">
            <button type="submit" className="bank-accounts__add" disabled={busy}>
              {busy ? "Saving..." : "Send for approval"}
            </button>
            <button type="button" disabled={busy} onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}
