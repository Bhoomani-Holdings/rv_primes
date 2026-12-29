import { useEffect, useId, useRef, useState } from 'react';
import { FiX } from 'react-icons/fi';
import { createInvestorSellRequest } from '../../../services/investorService';

const formatINR = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);

// Asks how many of the investor's units to sell. Submitting creates a Pending request for the admin.
export default function SellUnitsDialog({ project, projectId, owned, unitPrice, onClose, onSubmitted }) {
  const [units, setUnits] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    dialogRef.current?.focus();
    const handleKey = (event) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose, submitting]);

  const count = Number(units);
  const valid = Number.isInteger(count) && count >= 1 && count <= owned;
  const estimate = valid ? count * unitPrice : 0;

  const submit = async (event) => {
    event.preventDefault();
    if (!valid || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const response = await createInvestorSellRequest(projectId, count);
      onSubmitted(response.request);
    } catch (submitError) {
      setError(submitError.message || 'Unable to send your sell request. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="investor-dashboard__sell-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className="investor-dashboard__sell-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="investor-dashboard__sell-head">
          <div>
            <p>Sell units</p>
            <h3 id={titleId}>{project.name || 'Project'}</h3>
          </div>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Close">
            <FiX aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={submit} noValidate>
          <p className="investor-dashboard__sell-owned">You hold <strong>{owned}</strong> unit{owned === 1 ? '' : 's'} in this project.</p>

          <label className="investor-dashboard__sell-field">
            <span>Units to sell</span>
            <input
              type="number"
              min="1"
              max={owned}
              step="1"
              inputMode="numeric"
              value={units}
              onChange={(event) => setUnits(event.target.value)}
              disabled={submitting}
            />
          </label>

          <dl className="investor-dashboard__sell-summary">
            <div><dt>Price per unit</dt><dd>{formatINR(unitPrice)}</dd></div>
            <div><dt>Estimated value</dt><dd>{valid ? formatINR(estimate) : '—'}</dd></div>
          </dl>

          <p className="investor-dashboard__sell-note">
            Your request is reviewed by our team. The final amount is confirmed when the sale is processed.
          </p>

          {error && <p className="investor-dashboard__sell-error" role="alert">{error}</p>}

          <div className="investor-dashboard__sell-actions">
            <button type="button" onClick={onClose} disabled={submitting}>Cancel</button>
            <button type="submit" disabled={!valid || submitting}>
              {submitting ? 'Sending…' : 'Submit sell request'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
