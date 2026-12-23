import { useEffect, useMemo, useState } from "react";
import {
  createWhatsAppConfiguration,
  getWhatsAppConfigurations
} from "../../../services/staffConfigurationService";
import "./AdminConfigurations.css";

const emptyForm = {
  name: "",
  apiVersion: "",
  businessAccountId: "",
  phoneNumberId: "",
  accessToken: ""
};

const sortNewestFirst = (items) => [...items].sort((first, second) => {
  const firstCreated = Date.parse(first.createdAt || "") || 0;
  const secondCreated = Date.parse(second.createdAt || "") || 0;
  return secondCreated - firstCreated;
});

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export default function AdminConfigurations({ accessToken }) {
  const [configurations, setConfigurations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    let cancelled = false;
    getWhatsAppConfigurations(accessToken)
      .then((items) => {
        if (!cancelled) setConfigurations(sortNewestFirst(items));
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error.message || "Unable to load configurations.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const endpoint = useMemo(() => (
    form.apiVersion && form.phoneNumberId
      ? `https://graph.facebook.com/${form.apiVersion.trim()}/${form.phoneNumberId.trim()}/messages`
      : "Enter an API version and phone number ID to preview the endpoint."
  ), [form.apiVersion, form.phoneNumberId]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const created = await createWhatsAppConfiguration(accessToken, {
        ...form,
        name: form.name.trim(),
        apiVersion: form.apiVersion.trim(),
        businessAccountId: form.businessAccountId.trim(),
        phoneNumberId: form.phoneNumberId.trim(),
        accessToken: form.accessToken.trim()
      });
      setConfigurations((current) => sortNewestFirst([created, ...current]));
      setForm(emptyForm);
      setShowForm(false);
      setLoadError("");
    } catch (error) {
      setFormError(error.message || "Unable to save the configuration.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="admin-configurations-page">
      <div className="admin-configurations-card">
        <header className="admin-configurations-heading">
          <div>
            {showForm && (
              <button
                className="admin-configurations-back-link"
                type="button"
                disabled={saving}
                onClick={() => {
                  setShowForm(false);
                  setFormError("");
                }}
              >
                ← Back to Configurations
              </button>
            )}
            <p>ADMIN SETTINGS</p>
            <h1>{showForm ? "Add Configuration" : "Configurations"}</h1>
            <span>{showForm ? "Add an integration or application setting." : "Manage application configurations and integrations."}</span>
          </div>
          {!showForm && (
            <button
              className="admin-configurations-add"
              type="button"
              onClick={() => {
                setForm(emptyForm);
                setFormError("");
                setShowForm(true);
              }}
            >
              +Add Configurations
            </button>
          )}
        </header>

        {showForm ? (
          <form className="admin-configurations-form" onSubmit={handleSubmit}>
            <label htmlFor="whatsapp-config-name">Configuration Name</label>
            <input
              id="whatsapp-config-name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              maxLength={100}
              placeholder="e.g. Investor notifications"
              required
            />

            <label htmlFor="whatsapp-api-version">Graph API Version</label>
            <input
              id="whatsapp-api-version"
              name="apiVersion"
              type="text"
              value={form.apiVersion}
              onChange={handleChange}
              placeholder="e.g. v23.0"
              pattern="v[0-9]+\.[0-9]+"
              title="Use a version such as v23.0"
              required
            />

            <label htmlFor="whatsapp-business-account-id">Business Account ID <span>(optional)</span></label>
            <input
              id="whatsapp-business-account-id"
              name="businessAccountId"
              type="text"
              inputMode="numeric"
              value={form.businessAccountId}
              onChange={handleChange}
              placeholder="Business Account ID"
            />

            <label htmlFor="whatsapp-phone-number-id">Phone Number ID</label>
            <input
              id="whatsapp-phone-number-id"
              name="phoneNumberId"
              type="text"
              inputMode="numeric"
              value={form.phoneNumberId}
              onChange={handleChange}
              placeholder="Cloud API phone number ID"
              required
            />

            <label htmlFor="whatsapp-access-token">Access Token</label>
            <input
              id="whatsapp-access-token"
              name="accessToken"
              type="password"
              autoComplete="new-password"
              value={form.accessToken}
              onChange={handleChange}
              placeholder="System user access token"
              required
            />
            <small className="admin-configurations-help">
              The token is encrypted before it is saved and is never shown in the configuration list.
            </small>

            <label htmlFor="whatsapp-api-endpoint">API Endpoint</label>
            <input id="whatsapp-api-endpoint" type="text" value={endpoint} readOnly />

            {formError && <p className="admin-configurations-error" role="alert">{formError}</p>}
            <div className="admin-configurations-actions">
              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Configuration"}
              </button>
            </div>
          </form>
        ) : (
          <>
            {loadError && <p className="admin-configurations-error" role="alert">{loadError}</p>}
            {loading ? (
              <p className="admin-configurations-state" role="status">Loading configurations...</p>
            ) : configurations.length === 0 ? (
              <p className="admin-configurations-state">No configurations have been added.</p>
            ) : (
              <div className="admin-configurations-table-wrapper">
                <table className="admin-configurations-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone Number ID</th>
                      <th>Business Account ID</th>
                      <th>API Version</th>
                      <th>Access Token</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {configurations.map((configuration) => (
                      <tr key={configuration.id}>
                        <td>{configuration.name}</td>
                        <td>{configuration.phoneNumberId}</td>
                        <td>{configuration.businessAccountId || "—"}</td>
                        <td>{configuration.apiVersion}</td>
                        <td>{configuration.accessTokenConfigured ? "Stored securely" : "Not configured"}</td>
                        <td>{formatDate(configuration.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
