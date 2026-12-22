import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getAdminSiteStats,
  setAutomationForAll,
  updateSiteStat,
} from "../../../services/siteStatsService";
import "./SiteStatistics.css";

const formatLastUpdated = (value) => {
  if (!value) return "Not changed yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not changed yet";
  return `Updated ${date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;
};

const describeLive = (key, live, foundingYear) => {
  if (key === "assets") return `${Number(live).toLocaleString("en-IN")} Cr across listed projects`;
  if (key === "years") return `${live} calendar ${live === 1 ? "year" : "years"} since founding year ${foundingYear || 2026}`;
  if (key === "investors") return `${live} approved ${live === 1 ? "investor" : "investors"}`;
  return `${live} active ${live === 1 ? "project" : "projects"}`;
};

function Switch({ checked, onChange, disabled, label }) {
  return (
    <label className={`ss-switch${checked ? " is-on" : ""}${disabled ? " is-disabled" : ""}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        aria-label={label}
      />
      <span className="ss-switch-track" aria-hidden="true"><span /></span>
      <span className="ss-switch-text">{checked ? "On" : "Off"}</span>
    </label>
  );
}

function StatCard({ stat, busy, onToggle, onSave, onSaveFoundingYear }) {
  const [draft, setDraft] = useState(String(stat.baseValue));
  const [foundingDraft, setFoundingDraft] = useState(String(stat.foundingYear || 2026));
  const [error, setError] = useState("");

  const dirty = draft !== "" && Number(draft) !== stat.baseValue;
  const foundingDirty = stat.key === "years" && foundingDraft !== "" && Number(foundingDraft) !== (stat.foundingYear || 2026);

  const submit = (event) => {
    event.preventDefault();
    const number = Number(draft);
    if (!Number.isFinite(number) || number < 0) {
      setError("Enter a number of 0 or more.");
      return;
    }
    setError("");
    onSave(stat.key, number);
  };

  const submitFounding = (event) => {
    event.preventDefault();
    const year = Number(foundingDraft);
    if (!Number.isFinite(year) || year < 1990 || year > new Date().getFullYear()) {
      setError("Enter a valid founding year (1990–current year).");
      return;
    }
    setError("");
    onSaveFoundingYear(stat.key, year);
  };

  return (
    <article className={`ss-card${stat.automation ? " is-automated" : ""}`}>
      <header className="ss-card-head">
        <div>
          <h3>{stat.label}</h3>
          <p className="ss-card-source">{stat.source}</p>
        </div>
        <span className={`ss-mode${stat.automation ? " is-auto" : ""}`}>
          {stat.automation ? "Automated" : "Manual"}
        </span>
      </header>

      <div className="ss-preview">
        <span className="ss-preview-label">Shown on the website</span>
        <strong>{stat.display}</strong>
      </div>

      <dl className="ss-facts">
        <div>
          <dt>Live source now</dt>
          <dd>{describeLive(stat.key, stat.liveSource, stat.foundingYear)}</dd>
        </div>
        <div>
          <dt>Last change</dt>
          <dd>{formatLastUpdated(stat.updatedAt)}</dd>
        </div>
      </dl>

      <div className="ss-control">
        <div className="ss-control-row">
          <span className="ss-control-label">Automatic updates</span>
          <Switch
            checked={stat.automation}
            disabled={busy}
            label={`Automatic updates for ${stat.label}`}
            onChange={(on) => onToggle(stat.key, on)}
          />
        </div>

        {stat.key === "years" && (
          <form className="ss-value-form" onSubmit={submitFounding} noValidate>
            <label htmlFor="founding-year">Founding year (for Auto mode)</label>
            <div className="ss-value-row">
              <input
                id="founding-year"
                type="number"
                min="1990"
                max={new Date().getFullYear()}
                value={foundingDraft}
                disabled={busy}
                onChange={(event) => setFoundingDraft(event.target.value)}
              />
              <button type="submit" className="ss-save" disabled={busy || !foundingDirty}>
                {busy ? "Saving..." : "Save year"}
              </button>
            </div>
          </form>
        )}

        <form className="ss-value-form" onSubmit={submit} noValidate>
          <label htmlFor={`base-${stat.key}`}>
            {stat.automation ? "Base value (adjusted by live changes)" : "Value"}
          </label>
          <div className="ss-value-row">
            <input
              id={`base-${stat.key}`}
              type="number"
              inputMode="decimal"
              min="0"
              step={stat.key === "assets" ? "0.1" : "1"}
              value={draft}
              disabled={busy}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button type="submit" className="ss-save" disabled={busy || !dirty}>
              {busy ? "Saving..." : "Save"}
            </button>
          </div>
          {error && <p className="ss-field-error" role="alert">{error}</p>}
        </form>
      </div>
    </article>
  );
}

export default function SiteStatistics({ accessToken }) {
  const [cards, setCards] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [masterBusy, setMasterBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await getAdminSiteStats(accessToken);
      setCards(result.stats);
      setError("");
    } catch (loadError) {
      setError(loadError.message || "Unable to load website statistics");
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    load();
  }, [load]);

  const list = useMemo(() => (cards ? Object.values(cards) : []), [cards]);
  const onCount = list.filter((card) => card.automation).length;
  const allOn = list.length > 0 && onCount === list.length;

  const runAction = async (key, action, success) => {
    setBusyKey(key);
    setError("");
    setNotice("");
    try {
      await action();
      await load();
      setNotice(success);
    } catch (actionError) {
      setError(actionError.message || "Something went wrong. Please try again.");
    } finally {
      setBusyKey("");
    }
  };

  const toggleCard = (key, on) => {
    const label = cards[key].label;
    runAction(
      key,
      () => updateSiteStat(key, { automation: on }, accessToken),
      `${label} automation ${on ? "switched on" : "switched off"}.`
    );
  };

  const saveCard = (key, value) => {
    const label = cards[key].label;
    runAction(
      key,
      () => updateSiteStat(key, { value }, accessToken),
      `${label} value saved and published to the website.`
    );
  };

  const saveFoundingYear = (key, year) => {
    runAction(
      key,
      () => updateSiteStat(key, { foundingYear: year }, accessToken),
      `Founding year set to ${year}. Years of Excellence will auto-update from this year when automation is on.`
    );
  };

  const toggleAll = async (on) => {
    setMasterBusy(true);
    setError("");
    setNotice("");
    try {
      await setAutomationForAll(on, accessToken);
      await load();
      setNotice(on ? "Automation switched on for all four cards." : "Automation switched off for all four cards.");
    } catch (masterError) {
      setError(masterError.message || "Unable to update automation");
    } finally {
      setMasterBusy(false);
    }
  };

  if (loading) {
    return (
      <section className="ss-page">
        <p className="ss-state" role="status">Loading website statistics...</p>
      </section>
    );
  }

  return (
    <section className="ss-page">
      <header className="ss-header">
        <span className="ss-eyebrow">Website</span>
        <h1>Site Statistics</h1>
        <p>
          These four numbers appear in the &ldquo;Why Choose Us&rdquo; section of the homepage. Use automation to
          keep them current, or turn it off to set a value by hand.
        </p>
      </header>

      <section className="ss-control-panel" aria-labelledby="ss-automation-title">
        <div className="ss-panel-copy">
          <span className="ss-eyebrow">Automation control</span>
          <h2 id="ss-automation-title">Automate all cards</h2>
          <p>
            When on, each number follows its live source. Years increase automatically every calendar year from the founding year,
            assets follow project valuations, investors follow approved accounts, and projects follow active listings.
            Switching a card off freezes the number it shows at that moment.
          </p>
        </div>
        <div className="ss-panel-action">
          <div className="ss-panel-status">
            <strong>{onCount} of {list.length || 4}</strong>
            <span>cards automated</span>
          </div>
          <Switch
            checked={allOn}
            disabled={masterBusy || list.length === 0}
            label="Automate all cards"
            onChange={toggleAll}
          />
          <small>{allOn ? "All cards are automated" : onCount === 0 ? "All cards are manual" : "Some cards are automated"}</small>
        </div>
      </section>

      {notice && <p className="ss-notice" role="status">{notice}</p>}
      {error && <p className="ss-error" role="alert">{error}</p>}

      {cards && (
        <div className="ss-grid">
          {["years", "assets", "investors", "projects"].map((key) => (
            <StatCard
              key={`${key}-${cards[key].baseValue}-${cards[key].foundingYear || ""}`}
              stat={cards[key]}
              busy={busyKey === key || masterBusy}
              onToggle={toggleCard}
              onSave={saveCard}
              onSaveFoundingYear={saveFoundingYear}
            />
          ))}
        </div>
      )}
    </section>
  );
}
