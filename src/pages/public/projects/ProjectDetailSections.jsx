import { formatINR, formatNumber } from './projectPricing';
import { apiAssetUrl } from '../../../config/api';

export default function ProjectDetailSections({
  project,
  category,
  city,
  unitPrice,
  totalSqYards,
  availableSqYards,
  soldPercent,
  fullAddress,
  hasCoordinates,
  mapLink,
  photos,
  videos,
  name
}) {
  const mapQuery = hasCoordinates
    ? `${project.latitude},${project.longitude}`
    : fullAddress || city;
  const mapEmbedUrl = mapQuery
    ? `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=13&output=embed`
    : '';
  const investmentType = project.projectType === 'Leasing' ? 'Leasing' : 'Ownership';
  const soldUnits = Number(project.soldUnits || 0);
  const totalUnits = Number(project.totalUnits || 0);

  return (
    <>
      <div className="pd-ledger-grid">
        <section id="track-record" className="pd-reference-card" aria-labelledby="pd-economics-title">
          <div className="pd-reference-card-head">
            <div><span className="pd-eyebrow">Project snapshot</span><h2 id="pd-economics-title">Project economics</h2></div>
            <span className="pd-reference-pill">{project.status || 'Status not listed'}</span>
          </div>
          <p className="pd-reference-intro">A view of the project figures currently recorded in the listing.</p>
          <div className="pd-ledger-rows">
            <div><span>Initial project value</span><strong>{formatINR(project.initialValue)}</strong></div>
            <div><span>Current project value</span><strong>{formatINR(project.currentValue)}</strong></div>
            <div><span>Total project units</span><strong>{formatNumber(totalUnits)}</strong></div>
            <div><span>Units currently sold</span><strong>{formatNumber(soldUnits)}{soldPercent !== null ? ` (${soldPercent}%)` : ''}</strong></div>
            {availableSqYards !== null && <div className="pd-ledger-highlight"><span>Available land area</span><strong>{formatNumber(availableSqYards, 1)} sq yd</strong></div>}
          </div>
          {soldPercent !== null && (
            <div className="pd-funding-progress">
              <div><span>Units sold</span><strong>{soldPercent}%</strong></div>
              <div className="pd-funding-track"><span style={{ width: `${soldPercent}%` }} /></div>
            </div>
          )}
        </section>

        <section id="pricing-margin" className="pd-reference-card" aria-labelledby="pd-pricing-title">
          <div className="pd-reference-card-head">
            <div><span className="pd-eyebrow">Listing information</span><h2 id="pd-pricing-title">Pricing &amp; unit breakdown</h2></div>
            <span className="pd-reference-pill pd-pill-bronze">{Number(project.pricePerUnit) > 0 ? 'Listed unit price' : 'Derived unit price'}</span>
          </div>
          <p className="pd-reference-intro">Project valuation and per-unit figures currently recorded for this listing.</p>
          <div className="pd-price-rows">
            <div><span>Initial project value</span><strong>{formatINR(project.initialValue)}</strong></div>
            <div><span>Current listed value</span><strong>{formatINR(project.currentValue)}</strong></div>
            <div><span>Price per project unit</span><strong>{formatINR(unitPrice)}</strong></div>
            <div><span>Total project units</span><strong>{formatNumber(totalUnits)}</strong></div>
            <div><span>Project type</span><strong>{investmentType}</strong></div>
            <div><span>Project category</span><strong>{category}</strong></div>
            <div><span>Total land area</span><strong>{totalSqYards === null ? 'Not provided' : `${formatNumber(totalSqYards, 1)} sq yd`}</strong></div>
            {totalSqYards !== null && totalUnits > 0 && <div><span>Land share per unit</span><strong>{formatNumber(totalSqYards / totalUnits, 2)} sq yd</strong></div>}
            <div><span>Expected return</span><strong>{project.expectedROI == null ? 'Not provided' : `${formatNumber(project.expectedROI, 2)}% p.a.`}</strong></div>
            {project.acquisitionCost != null && <div><span>Acquisition cost</span><strong>{formatINR(project.acquisitionCost)}</strong></div>}
            {project.registrationCharges != null && <div><span>Registration charges</span><strong>{formatINR(project.registrationCharges)}</strong></div>}
          </div>
        </section>
      </div>

      <section id="location-section" className="pd-reference-card pd-map-section" aria-labelledby="pd-map-title">
        <div className="pd-reference-card-head pd-map-heading">
          <div><span className="pd-eyebrow">Project site</span><h2 id="pd-map-title">Location &amp; map</h2></div>
          {mapLink && <a className="pd-map-link" href={mapLink} target="_blank" rel="noopener noreferrer">Open in Google Maps <span aria-hidden="true">↗</span></a>}
        </div>
        <div className="pd-map-layout">
          <div className="pd-map-frame">
            {mapEmbedUrl
              ? <iframe title={`${name} location map`} src={mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              : <div className="pd-map-empty"><span aria-hidden="true">⌖</span><strong>Map location not provided</strong><small>Add a project address or coordinates to show the site map.</small></div>}
          </div>
          <div className="pd-map-facts">
            <span className="pd-eyebrow">Site details</span>
            <h3>{city || 'Location not provided'}</h3>
            <p>{fullAddress || 'A full street address has not been added to this project listing.'}</p>
            <dl>
              <div><dt>City</dt><dd>{city || 'Not provided'}</dd></div>
              <div><dt>Postal code</dt><dd>{project.pincode || 'Not provided'}</dd></div>
              <div><dt>Coordinates</dt><dd>{hasCoordinates ? `${project.latitude}, ${project.longitude}` : 'Not provided'}</dd></div>
              <div><dt>Land area</dt><dd>{totalSqYards === null ? 'Not provided' : `${formatNumber(totalSqYards, 1)} sq yd`}</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section id="documents-vault" className="pd-reference-card" aria-labelledby="pd-docs-title">
        <div className="pd-reference-card-head pd-docs-heading">
          <div><span className="pd-eyebrow">Project materials</span><h2 id="pd-docs-title">Documents &amp; media</h2></div>
          <p>Available listing materials are shown here.</p>
        </div>
        {project.projectDocument ? (
          <a className="pd-document-card" href={apiAssetUrl(project.projectDocument)} target="_blank" rel="noopener noreferrer">
            <span className="pd-document-icon" aria-hidden="true">FILE</span>
            <span><strong>{project.projectDocumentName || `${name} project document`}</strong><small>Open project document</small></span>
            <span className="pd-document-arrow" aria-hidden="true">↗</span>
          </a>
        ) : (
          <p className="pd-reference-empty">No project document has been added to this listing.</p>
        )}
        {photos.length > 0 && <div className="pd-gallery-grid">{photos.map((photo, index) => <figure key={`${photo}-doc-${index}`}><img src={photo} alt={`${name} project view ${index + 1}`} loading="lazy" /></figure>)}</div>}
        {videos.length > 0 && <div className="pd-video-grid">{videos.map((video, index) => <video key={`${video}-${index}`} src={video} controls preload="metadata" aria-label={`${name} project video ${index + 1}`} />)}</div>}
      </section>

      <section id="tenure-exit" className="pd-reference-card" aria-labelledby="pd-terms-title">
        <div className="pd-reference-card-head">
          <div><span className="pd-eyebrow">Investment information</span><h2 id="pd-terms-title">Tenure &amp; investment terms</h2></div>
        </div>
        <p className="pd-reference-intro">Review the project details and confirm the applicable terms in the executed agreements before investing.</p>
        <div className="pd-terms-grid">
          <article><span>01</span><h3>Investment type</h3><p>{investmentType} project in the {category.toLowerCase()} category.</p></article>
          <article><span>02</span><h3>Expected return</h3><p>{project.expectedROI == null ? 'No return estimate is listed.' : `${formatNumber(project.expectedROI, 2)}% per year, shown as a projection and not a guarantee.`}</p></article>
          <article><span>03</span><h3>Holding period</h3><p>{project.tenure == null ? 'A tenure has not been listed.' : `${formatNumber(project.tenure)} ${Number(project.tenure) === 1 ? 'year' : 'years'} as shown in the project listing.`}</p></article>
          <article className="pd-terms-highlight"><span>04</span><h3>Transfer &amp; exit</h3><p>Transfer, resale, and exit rights depend on the signed project documents. Contact the company to confirm the terms for this project.</p></article>
        </div>
      </section>

      <section id="risk-compliance" className="pd-reference-card" aria-labelledby="pd-risk-title">
        <div className="pd-reference-card-head">
          <div><span className="pd-eyebrow">Investor clarity</span><h2 id="pd-risk-title">Project FAQ</h2></div>
        </div>
        <div className="pd-faq-list">
          <details open><summary>Are projected returns guaranteed?</summary><p>No. Any return shown on this page is an estimate based on the project listing. Actual results may differ. Review the executed project documents and seek independent advice before investing.</p></details>
          <details><summary>How is the displayed unit price calculated?</summary><p>The page uses a listed price per square yard when available. Otherwise it derives a rate from the project’s unit price and land area, or shows an indicative category rate. The purchase panel labels an indicative rate and explains that final pricing must be confirmed.</p></details>
          <details><summary>Where can I review project documents?</summary><p>Any public project document attached to this listing appears in the Documents &amp; media section. Investor-specific documents are available from the authenticated investor portal when they have been provided for the account.</p></details>
          <details><summary>What should I check before investing?</summary><p>Confirm the project location, current availability, pricing, tenure, and transfer terms in the official agreements. The displayed project information is a summary and does not replace those documents.</p></details>
        </div>
        <p className="pd-reference-disclaimer"><strong>{name}</strong> · {city || 'Location not provided'} · Listing figures and projections are subject to change and to the executed project agreements.</p>
      </section>
    </>
  );
}
