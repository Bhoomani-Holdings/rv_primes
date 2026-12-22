import React, { useEffect, useState } from 'react';
import { CALL_URL, whatsappUrl } from '../../config/contact';
import './ScheduleCall.css';

const pad = (n) => String(n).padStart(2, '0');

export default function ScheduleCall({ onClose }) {
  const [form, setForm] = useState({ name: '', phone: '', date: '', time: '' });
  const [error, setError] = useState('');
  const now = new Date();
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const submit = (e) => {
    e.preventDefault();
    if (new Date(`${form.date}T${form.time}`) <= new Date()) {
      setError('Please choose a future date and time.');
      return;
    }
    const message = `Hello Bhoomani Holdings, I would like to schedule a call.\nName: ${form.name}\nPhone: ${form.phone}\nDate: ${form.date.split('-').reverse().join('-')}\nTime: ${form.time}`;
    window.open(whatsappUrl(message), '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <div className="schedule-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="schedule-dialog" role="dialog" aria-modal="true" aria-labelledby="schedule-title">
        <button type="button" className="schedule-close" aria-label="Close" onClick={onClose}>×</button>
        <h2 id="schedule-title">Schedule a call</h2>
        <form onSubmit={submit}>
          <label>Name<input name="name" value={form.name} onChange={update} required autoFocus /></label>
          <label>Phone number<input name="phone" type="tel" pattern="[0-9+ ]{10,15}" value={form.phone} onChange={update} required /></label>
          <div className="schedule-row">
            <label>Date<input name="date" type="date" min={today} value={form.date} onChange={update} required /></label>
            <label>Time<input name="time" type="time" value={form.time} onChange={update} required /></label>
          </div>
          {error && <p className="schedule-error" role="alert">{error}</p>}
          <button type="submit" className="schedule-submit">Send request on WhatsApp</button>
        </form>
        <a className="schedule-call" href={CALL_URL}>Call now: +91 70362 80364</a>
      </div>
    </div>
  );
}
