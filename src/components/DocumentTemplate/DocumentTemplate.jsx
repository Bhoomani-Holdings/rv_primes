import { useEffect, useMemo, useState } from "react";
import JSZip from "jszip";
import { SALE_DEED_FILE, saleDeed as d } from "./saleDeedContent";
import { buildDeedValues, escapeXml } from "./saleDeedFields";
import DocxPreview from "./DocxPreview";
import { getUsers } from "../../services/userService";
import { apiAssetUrl } from "../../config/api";
import "./DocumentTemplate.css";

// Splits text on **bold** markers and {{merge_fields}} and returns React nodes.
// A merge field that has a value (from the project form / selected investor) shows that value.
const renderText = (text, showFields, values = {}) => text.split(/(\*\*[^*]+\*\*|\{\{[^}]+\}\})/).filter(Boolean).map((part, i) => {
  if (part.startsWith("**")) return <strong key={i}>{renderText(part.slice(2, -2), showFields, values)}</strong>;
  if (part.startsWith("{{")) {
    const value = values[part.slice(2, -2)];
    if (value) return showFields ? <mark className="doc-field doc-filled" key={i}>{value}</mark> : <span key={i}>{value}</span>;
    return showFields
      ? <mark className="doc-field" key={i}>{part}</mark>
      : <span key={i}>{part}</span>;
  }
  return <span key={i}>{part}</span>;
});

function PartyBox({ party, showFields, values }) {
  return (
    <div className="doc-box">
      <p className="doc-box-title">{party.heading}</p>
      <dl>
        {party.rows.map(([label, value]) => (
          <div className="doc-row" key={label}>
            <dt>{label}</dt>
            <dd>{renderText(value, showFields, values)}</dd>
          </div>
        ))}
      </dl>
      <p className="doc-note">{renderText(party.note, showFields, values)}</p>
    </div>
  );
}

// Admin (Add / Edit Project): pass `project` only - the admin picks the investor from a dropdown.
// Investor dashboard: also pass `investor` - the template is filled for that investor and the dropdown is hidden.
// Table used for the payment schedule and Annexure A. `total` (optional) is a last, highlighted row.
function DocTable({ head, rows, total, render }) {
  return (
    <div className="doc-table-wrap">
      <table className="doc-table">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{render(cell)}</td>)}</tr>)}
          {total && <tr className="doc-table-total">{total.map((cell, j) => <td key={j}>{render(cell)}</td>)}</tr>}
        </tbody>
      </table>
    </div>
  );
}

function DocumentTemplate({ project = {}, investor: fixedInvestor = null, title = "Document Template", fileName = "Sale_Deed", defaultOpen = true, showPreview = true, showInvestor = true, livePreview = false, autoFill = true, selectedDocument = null, holding = null, documentUrl = "", documentName = "", readOnly = false, onDocumentChange = () => {}, onDeleteDocument = () => {} }) {
  const investorMode = Boolean(fixedInvestor);
  const pickInvestor = showInvestor && !investorMode;
  const [open, setOpen] = useState(defaultOpen);
  const [showFields, setShowFields] = useState(true);
  const [investors, setInvestors] = useState([]);
  const [investorId, setInvestorId] = useState("");
  const [investorError, setInvestorError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!pickInvestor) return undefined; // investors never load the admin user list
    let cancelled = false;
    getUsers()
      .then((users) => { if (!cancelled) setInvestors(users); })
      .catch(() => { if (!cancelled) setInvestorError("Unable to load investors"); });
    return () => { cancelled = true; };
  }, [pickInvestor]);

  const investor = investorMode ? fixedInvestor : (investors.find((user) => String(user.id) === investorId) || null);
  const values = useMemo(() => (autoFill ? buildDeedValues({ project, investor, holding }) : {}), [autoFill, project, investor, holding]);
  const r = (text) => renderText(text, showFields, values);

  // Document uploaded by admin for this project (investor view). DOCX is filled live; PDF is shown as uploaded.
  const uploadedUrl = documentUrl ? apiAssetUrl(documentUrl) : "";
  const uploadedKind = /\.docx$/i.test(documentName || documentUrl) ? "docx" : /\.pdf$/i.test(documentName || documentUrl) ? "pdf" : uploadedUrl ? "doc" : "";
  const templateUrl = uploadedKind === "docx" ? uploadedUrl : SALE_DEED_FILE;
  const filledValues = [
    ["Name", values.vendee_name], ["Address", values.vendee_address], ["Mobile", values.vendee_mobile],
    ["Email", values.vendee_email], ["PAN", values.vendee_id_or_pan],
    ["Aadhaar (last 4)", values.vendee_aadhaar_last4 && `XXXX XXXX ${values.vendee_aadhaar_last4}`]
  ].filter(([, v]) => v);
  const paymentValues = holding ? [
    ["Project", holding.projectName], ["Type", holding.mode],
    ["Units", holding.units], ["Amount paid", values.sale_consideration_numeric && `Rs. ${values.sale_consideration_numeric}/-`],
    ["Payment ref.", holding.paymentReference], ["Date", values.payment_tranche_1_date]
  ].filter(([, v]) => v) : [];

  const totalFields = new Set(JSON.stringify(d).match(/\{\{[a-z0-9_]+\}\}/g)).size;
  const filledFields = Object.keys(values).filter((key) => JSON.stringify(d).includes(`{{${key}}}`)).length;

  // Fills the merge fields inside the real .docx and downloads it.
  const downloadFilled = async () => {
    setDownloading(true);
    try {
      const zip = await JSZip.loadAsync(await (await fetch(templateUrl)).arrayBuffer());
      const parts = Object.keys(zip.files).filter((name) => /^word\/[^/]+\.xml$/.test(name));
      await Promise.all(parts.map(async (name) => {
        const xml = await zip.file(name).async("string");
        if (!xml.includes("{{")) return;
        zip.file(name, xml.replace(/\{\{([a-z0-9_]+)\}\}/g, (match, key) => (values[key] ? escapeXml(values[key]) : match)));
      }));
      const blob = await zip.generateAsync({
        type: "blob",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${fileName}.docx`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <fieldset className="project-media-section doc-template-section">
      <legend>{title}</legend>

      <div className="doc-toolbar">
        <div className="doc-file">
          <span className="doc-file-icon" aria-hidden="true">DOCX</span>
          <div>
            <strong>{readOnly ? (documentName || title) : "Sale Deed — Bhoomani Holdings"}</strong>
            <small>{readOnly && uploadedKind ? "Project document · your details filled in" : `Merge-field template · ${d.clauses.length} clauses · ${filledFields}/${totalFields} fields filled`}</small>
          </div>
        </div>
        <div className="doc-actions">
          {showPreview && (
            <label className="doc-toggle">
              <input type="checkbox" checked={showFields} onChange={(e) => setShowFields(e.target.checked)} />
              Highlight fields
            </label>
          )}
          {(!readOnly || uploadedKind === "docx" || !uploadedKind) && (
            <button type="button" className="doc-btn" onClick={downloadFilled} disabled={downloading}>{downloading ? "Preparing..." : "Download .docx"}</button>
          )}
          {readOnly && uploadedKind && uploadedKind !== "docx" && (
            <a className="doc-btn" href={uploadedUrl} target="_blank" rel="noreferrer" download>Download original</a>
          )}
          {showPreview && (
            <button type="button" className="doc-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
              {open ? "Hide" : "Show"}
            </button>
          )}
        </div>
      </div>

      {!readOnly && <div className="doc-upload-actions">
        <label className="doc-btn doc-upload-button">
          Upload Document
          <input type="file" accept=".pdf,.doc,.docx" onChange={(event) => onDocumentChange(event.target.files?.[0] || null)} />
        </label>
        <button type="button" className="doc-btn" onClick={onDeleteDocument} disabled={!selectedDocument && !project.projectDocument}>Delete Document</button>
        <small>{selectedDocument?.name || project.projectDocumentName || "No document uploaded"}</small>
      </div>}

      {pickInvestor && (
        <label className="doc-investor">
          Vendee (Investor)
          <select value={investorId} onChange={(e) => setInvestorId(e.target.value)}>
            <option value="">Select investor to fill Vendee details</option>
            {investors.map((user) => (
              <option key={user.id} value={String(user.id)}>
                {user.fullName} {user.investorId ? `(${user.investorId})` : ""}
              </option>
            ))}
          </select>
          {investorError && <small className="doc-investor-error">{investorError}</small>}
        </label>
      )}

      {readOnly && showPreview && open && (
        <div className="doc-viewer">
          <div className="doc-viewer-main">
            {uploadedKind === "docx" && (
              <div className="doc-scroll" tabIndex={0} aria-label="Document preview"><DocxPreview url={uploadedUrl} r={r} /></div>
            )}
            {uploadedKind === "pdf" && (
              <iframe className="doc-pdf-frame" title={documentName || "Document"} src={uploadedUrl} />
            )}
            {uploadedKind === "doc" && (
              <p className="doc-note">This file type ({documentName}) cannot be previewed in the browser. Use “Download original”; your details are shown on the right.</p>
            )}
          </div>
          <aside className="doc-viewer-side" aria-label="Investor details filled in the document">
            <h4>Investor details</h4>
            <dl>{filledValues.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            {paymentValues.length > 0 && (<>
              <h4>Payment details</h4>
              <dl>{paymentValues.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </>)}
            {uploadedKind !== "docx" && <p className="doc-note">These details are filled in the document wherever it carries merge fields (DOCX). PDF files are shown exactly as uploaded.</p>}
          </aside>
        </div>
      )}

      {!readOnly && showPreview && open && livePreview && (
        <div className="doc-scroll" tabIndex={0} aria-label="Document preview">
          <DocxPreview url={SALE_DEED_FILE} r={r} />
        </div>
      )}

      {!readOnly && showPreview && open && !livePreview && (
        <div className="doc-scroll" tabIndex={0} aria-label="Sale deed template preview">
          <article className="doc-paper">
            <p className="doc-running-head">{r(d.header)}</p>
            <h3 className="doc-title">{d.title}</h3>
            <p className="doc-subtitle">{d.subtitle}</p>

            <div className="doc-table-wrap">
              <table className="doc-table doc-glance">
                <thead><tr><th colSpan={4}>{d.glance.heading}</th></tr></thead>
                <tbody>
                  {d.glance.rows.map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (j % 2 === 0
                        ? <th scope="row" key={j}>{cell}</th>
                        : <td key={j}>{r(cell)}</td>))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="doc-p">{r(d.intro)}</p>

            <p className="doc-center doc-accent">BY AND BETWEEN</p>
            <PartyBox party={d.vendor} showFields={showFields} values={values} />
            <p className="doc-center"><strong>AND</strong></p>
            <PartyBox party={d.vendee} showFields={showFields} values={values} />

            <h4 className="doc-h">{d.recitalsHeading}</h4>
            {d.recitals.map(([n, title, body]) => (
              <p className="doc-p doc-indent" key={n}><strong>{n}. {title}:</strong> {r(body)}</p>
            ))}

            <h4 className="doc-h">{d.witnessethHeading}</h4>
            {d.clauses.map(([n, title, body, items, closing, table]) => (
              <div className="doc-indent" key={n}>
                <p className="doc-p"><strong>{n}. {title}:</strong> {r(body)}</p>
                {items && (
                  <ol className="doc-sub">
                    {items.map(([label, text]) => (
                      <li key={label}><span>{label}</span><span>{r(text)}</span></li>
                    ))}
                  </ol>
                )}
                {table && <DocTable head={table.head} rows={table.rows} total={table.total} render={r} />}
                {closing && <p className="doc-p">{r(closing)}</p>}
              </div>
            ))}

            <div className="doc-box doc-box-alt">
              <p className="doc-box-title doc-center doc-accent">{d.schedule.heading}</p>
              <p className="doc-p">{r(d.schedule.body)}</p>
              <dl>
                {d.schedule.boundaries.map(([label, value]) => (
                  <div className="doc-row" key={label}><dt>{label}</dt><dd>{r(value)}</dd></div>
                ))}
              </dl>
            </div>

            <p className="doc-p doc-gap">{r(d.witnessClause)}</p>
            <div className="doc-sign-grid">
              {["vendor", "vendee"].map((party) => (
                <div key={party}>
                  {d.signatures[party].before.map((line, i) => <p key={i}>{r(line)}</p>)}
                  <p className="doc-sign-line" />
                  {d.signatures[party].after.map((line, i) => <p key={i}>{r(line)}</p>)}
                </div>
              ))}
            </div>

            <div className="doc-photo-grid">
              {d.photoBoxes.map((label) => <div className="doc-photo-box" key={label}><span>{label}</span></div>)}
            </div>

            <h4 className="doc-h">WITNESSES:</h4>
            <div className="doc-witnesses">
              {d.witnesses.map(({ n, rows }) => (
                <div key={n}>
                  <p><strong>{n}. Signature:</strong> <span className="doc-sign-inline" /></p>
                  {rows.map((row) => <p className="doc-indent-sm" key={row}>{r(row)}</p>)}
                </div>
              ))}
            </div>

            <h4 className="doc-h">{d.annexure.heading}</h4>
            <DocTable head={d.annexure.head} rows={d.annexure.rows} render={r} />

            <div className="doc-box doc-office">
              <p className="doc-box-title">{d.officeUse.heading}</p>
              <p>{d.officeUse.body}</p>
            </div>
            <p className="doc-muted doc-footer-line">{d.footer}</p>
          </article>
        </div>
      )}
    </fieldset>
  );
}

export default DocumentTemplate;
