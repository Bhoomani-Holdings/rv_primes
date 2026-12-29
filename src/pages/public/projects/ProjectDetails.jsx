import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Header from '../../../components/header/Header';
import Footer from '../../../components/footer/Footer';
import { ROUTES } from '../../../routes/routesPath';
import { getProjectById, getProjects } from '../../../services/dashboardService';
import { apiAssetUrl } from '../../../config/api';
import { useInvestmentBasket } from '../../../hooks/useInvestmentBasket';
import realEstateImg from '../../../assets/ecosystem/real-estate.jpg';
import farmlandImg from '../../../assets/ecosystem/farmland.jpg';
import solarEnergyImg from '../../../assets/ecosystem/solar-energy.jpg';
import commercialImg from '../../../assets/ecosystem/commercial.jpg';
import {
  SQ_YARDS_PER_QUNTA,
  UNIT_OPTIONS,
  calculateEarnings,
  cleanText,
  formatINR,
  formatNumber,
  getAvailableSqYards,
  getMaxQuantity,
  getParagraphs,
  getPriceForQuantity,
  getPricePerSqYd,
  getTotalSqYards,
  toSqYards
} from './projectPricing';
import './ProjectDetails.css';

const categoryFallbackImages = {
  'Real Estate': realEstateImg,
  Energy: solarEnergyImg,
  Farmland: farmlandImg,
  Commercial: commercialImg
};

const SECTIONS = [
  { id: 'pd-highlights', label: 'Highlights' },
  { id: 'pd-description', label: 'Description' },
  { id: 'pd-benefits', label: 'Key benefits' },
  { id: 'pd-earnings', label: 'How you earn' },
  { id: 'pd-location', label: 'Location' },
  { id: 'pd-basket', label: 'Basket' }
];

const hasValue = (value) => value !== null && value !== undefined && value !== '' && !Number.isNaN(Number(value));

const formatPercent = (value, digits = 2) => (hasValue(value)
  ? `${Number(value).toLocaleString('en-IN', { maximumFractionDigits: digits })}%`
  : '—');

const formatDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
};

const unitLabel = (quantity, unitKey) => {
  if (unitKey === 'qunta') return `${quantity} ${quantity === 1 ? 'qunta' : 'quntas'}`;
  return `${quantity} sq yd`;
};

const buildBenefits = (project, pricePerSqYd, roi, tenure) => {
  if (Array.isArray(project.keyBenefits) && project.keyBenefits.length > 0) {
    return project.keyBenefits.filter(Boolean).map(cleanText);
  }
  const benefits = [
    'Flexible entry: start from 1 sq yd and choose any size you want.',
    `Transparent price: ${formatINR(pricePerSqYd)} per sq yd, shown before you add anything to your basket. No hidden discounts.`
  ];
  if (project.projectType === 'Leasing') {
    benefits.push('Lease model: earn a regular income on the amount you put in, at the projected rate.');
  } else {
    benefits.push('Land ownership: buy the land itself and hold it for the full tenure, or sell when the plan ends.');
  }
  if (hasValue(roi) && hasValue(tenure)) {
    benefits.push(`Projected return of ${formatPercent(roi, 2)} a year over ${tenure} ${Number(tenure) === 1 ? 'year' : 'years'}.`);
  }
  if (hasValue(project.initialValue) && hasValue(project.currentValue) && Number(project.initialValue) > 0) {
    const growth = ((Number(project.currentValue) - Number(project.initialValue)) / Number(project.initialValue)) * 100;
    benefits.push(`Value tracking: project valuation has moved from ${formatINR(project.initialValue)} to ${formatINR(project.currentValue)} (${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%).`);
  }
  const city = project.city || project.location;
  if (city) benefits.push(`Located in ${city}, with the land measured and recorded by unit.`);
  return benefits;
};

function Stepper({ value, onChangeValue, onDecrease, onIncrease, decreaseDisabled, increaseDisabled, unitText }) {
  return (
    <div className="pd-stepper" role="group" aria-label="Quantity">
      <button type="button" onClick={onDecrease} disabled={decreaseDisabled} aria-label="Decrease quantity">−</button>
      <input
        className="pd-stepper-input"
        type="number"
        min="1"
        step="1"
        value={value}
        aria-label={`Quantity in ${unitText}`}
        onChange={(event) => onChangeValue(event.target.value)}
      />
      <button type="button" onClick={onIncrease} disabled={increaseDisabled} aria-label="Increase quantity">+</button>
    </div>
  );
}

export default function ProjectDetails() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { items: basketItems, addItem, removeItem } = useInvestmentBasket();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activePhoto, setActivePhoto] = useState(0);
  const [brokenPhotos, setBrokenPhotos] = useState({});
  const [unitCount, setUnitCount] = useState('1');
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [descriptionHasMore, setDescriptionHasMore] = useState(false);
  const descriptionRef = useRef(null);
  const [dismissedIntroProjectId, setDismissedIntroProjectId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setActiveMedia(0);
    setBrokenPhotos({});
    setUnitCount('1');
    setDescriptionExpanded(false);
    window.scrollTo({ top: 0 });
    getProjectById(projectId)
      .then((data) => {
        if (!cancelled) {
          setProject(data);
          setMode(data?.projectType === 'Leasing' ? 'lease' : 'buy');
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          setProject(null);
          setError(loadError.status === 404 ? 'We could not find this project. It may have been removed.' : loadError.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  useEffect(() => {
    const descriptionElement = descriptionRef.current;
    if (!descriptionElement || descriptionExpanded) return undefined;

    const measureOverflow = () => {
      setDescriptionHasMore(descriptionElement.scrollHeight > descriptionElement.clientHeight + 1);
    };
    measureOverflow();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measureOverflow);
      return () => window.removeEventListener('resize', measureOverflow);
    }

    const observer = new ResizeObserver(measureOverflow);
    observer.observe(descriptionElement);
    return () => observer.disconnect();
  }, [project?.description, descriptionExpanded]);

  const photos = useMemo(() => (Array.isArray(project?.photos) ? project.photos.filter(Boolean).map(apiAssetUrl) : []), [project]);
  const videos = useMemo(() => {
    const projectVideos = Array.isArray(project?.videos) ? project.videos : [];
    return [...new Set([project?.defaultVideo, ...projectVideos].filter(Boolean).map(apiAssetUrl))];
  }, [project]);
  const category = project?.category || 'Project';
  const fallbackImage = categoryFallbackImages[category] || realEstateImg;
  const currentPhoto = photos[activePhoto] && !brokenPhotos[activePhoto] ? photos[activePhoto] : fallbackImage;
  const name = project?.name || 'Untitled project';
  const city = project?.city || project?.location;
  const description = typeof project?.description === 'string' ? project.description.trim() : '';

  const pricing = project ? getPricePerSqYd(project) : { value: 0, source: 'indicative' };
  const pricePerQunta = pricing.value * SQ_YARDS_PER_QUNTA;
  const totalSqYards = project ? getTotalSqYards(project) : null;
  const availableSqYards = project ? getAvailableSqYards(project) : null;
  const totalUnits = Number(project?.totalUnits) || 0;
  const soldUnits = Number(project?.soldUnits) || 0;
  const remainingUnits = Math.max(0, totalUnits - soldUnits);
  const maxSelectableUnits = Math.max(1, remainingUnits);
  const soldPercent = totalUnits > 0 ? Math.min(100, Math.round((soldUnits / totalUnits) * 100)) : null;
  const unitPrice = Number(project?.pricePerUnit) > 0
    ? Number(project.pricePerUnit)
    : totalUnits > 0 ? Number(project?.currentValue || 0) / totalUnits : 0;
  const enteredUnitCount = Number.parseInt(unitCount, 10);
  const selectedUnits = Number.isFinite(enteredUnitCount)
    ? Math.max(1, Math.min(enteredUnitCount, maxSelectableUnits))
    : 1;
  const totalAmount = selectedUnits * unitPrice;
  const landShare = totalSqYards !== null && totalUnits > 0 ? (totalSqYards / totalUnits) * selectedUnits : null;
  const estimatedAnnualReturn = totalAmount * ((Number(project?.expectedROI) || 0) / 100);
  const soldOut = remainingUnits === 0;
  const roi = project?.expectedROI;
  const tenure = project?.tenure;
  const earnings = calculateEarnings({ amount: totalAmount, annualRatePercent: roi, tenureYears: tenure, mode });
  const basketItem = basketItems.find((item) => item.projectId === project?.id);
  const basketTotal = basketItems.reduce((sum, item) => sum + (item.amount || 0), 0);

  const soldPercent = hasValue(project?.totalUnits) && Number(project.totalUnits) > 0 && hasValue(project?.soldUnits)
    ? Math.min(100, Math.round((Number(project.soldUnits) / Number(project.totalUnits)) * 100))
    : null;

  const fullAddress = [project?.address, project?.street, project?.city, project?.pincode].filter(Boolean).join(', ');
  const hasCoordinates = hasValue(project?.latitude) && hasValue(project?.longitude);
  const mapLink = hasCoordinates
    ? `https://www.google.com/maps?q=${project.latitude},${project.longitude}`
    : fullAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`
      : null;

  const similar = useMemo(() => {
    if (!project) return [];
    const others = similarProjects.filter((item) => String(item.id) !== String(project.id));
    const sameCategory = others.filter((item) => item.category === project.category);
    return (sameCategory.length ? sameCategory : others).slice(0, 4);
  }, [project, similarProjects]);

  const changeUnit = (nextUnit) => {
    setUnitKey(nextUnit);
    setQuantity(UNIT_OPTIONS[nextUnit].defaultQty);
    setMessage('');
  };

  const changeQuantity = (delta) => {
    setQuantity((current) => Math.min(Math.max(1, current + delta), Math.max(1, maxQuantity)));
    setMessage('');
  };

  const choosePreset = (preset) => {
    setQuantity(preset);
    setMessage('');
  };

  const handleAdd = () => {
    if (!project || soldOut) return;
    addItem({
      projectId: project.id,
      name,
      category,
      mode,
      unitKey,
      quantity: selectedQuantity,
      sqYards,
      pricePerSqYd: pricing.value,
      amount: totalAmount,
      expectedROI: roi ?? null,
      tenure: tenure ?? null
    });
    setMessage(`${name} is in your basket. You can add another property below.`);
  };

  const goToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <>
        <Header />
        <main className="pd-page"><p className="pd-state" role="status">Loading project details...</p></main>
        <Footer />
      </>
    );
  }

  if (error || !project) {
    return (
      <>
        <Header />
        <main className="pd-page">
          <div className="pd-state-card" role="alert">
            <h1>Project not available</h1>
            <p>{error || 'This project could not be loaded.'}</p>
            <Link to={ROUTES.PROJECTS} className="pd-btn pd-btn-outline">Back to all projects</Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const presets = UNIT_OPTIONS[unitKey].presets;
  const benefits = buildBenefits(project, pricing.value, roi, tenure);
  const descriptionParagraphs = getParagraphs(project.description);
  const modeLabel = mode === 'lease' ? 'Lease' : 'Buy land';
  const isLeasing = project.projectType === 'Leasing';

  return (
    <>
      <Header />
      <main className="pd-page">
        <nav className="pd-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to={ROUTES.PROJECTS}>Projects</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{name}</span>
        </nav>

        <section className="pd-hero">
          <div className="pd-gallery">
            <div className="pd-main-image">
              <img
                src={currentPhoto}
                alt={`${name} - photo ${activePhoto + 1}`}
                onError={() => setBrokenPhotos((current) => ({ ...current, [activePhoto]: true }))}
              />
              <span className="pd-category-tag">{category}</span>
              {photos.length > 1 && (
                <span className="pd-photo-count">{activePhoto + 1} / {photos.length}</span>
              )}
            </div>
            {photos.length > 1 && (
              <div className="pd-thumbs" role="tablist" aria-label="Project photos">
                {photos.map((photo, index) => (
                  <button
                    key={`${photo}-${index}`}
                    type="button"
                    role="tab"
                    aria-selected={index === activePhoto}
                    aria-label={`Show photo ${index + 1}`}
                    className={index === activePhoto ? 'is-active' : ''}
                    onClick={() => setActivePhoto(index)}
                  >
                    <img src={photo} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <aside className="pd-buy" aria-label="Choose your investment">
            <div className="pd-buy-tags">
              <span className="pd-chip">{category}</span>
              <span className="pd-chip pd-chip-soft">{isLeasing ? 'Leasing' : 'Land ownership'}</span>
              {project.status && <span className="pd-chip pd-chip-soft">{project.status}</span>}
            </div>
            <h1>{name}</h1>
            {city && <p className="pd-location">📍 {city}</p>}

            <div className="pd-quick-row">
              <div><span>Expected return</span><strong>{formatPercent(roi)} p.a.</strong></div>
              <div><span>Tenure</span><strong>{hasValue(tenure) ? `${formatNumber(tenure)} ${Number(tenure) === 1 ? 'year' : 'years'}` : '—'}</strong></div>
              <div><span>Price / sq yd</span><strong>{formatINR(pricing.value)}</strong></div>
            </div>

            <div className="pd-mode" role="group" aria-label="Choose buy or lease">
              <button type="button" className={mode === 'buy' ? 'is-active' : ''} aria-pressed={mode === 'buy'} onClick={() => setMode('buy')}>Buy land</button>
              <button type="button" className={mode === 'lease' ? 'is-active' : ''} aria-pressed={mode === 'lease'} onClick={() => setMode('lease')}>Lease property</button>
            </div>

            <div className="pd-option-head">
              <h2>Choose your size</h2>
              <div className="pd-unit-switch" role="group" aria-label="Measure in">
                {Object.values(UNIT_OPTIONS).map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    className={unitKey === option.key ? 'is-active' : ''}
                    aria-pressed={unitKey === option.key}
                    onClick={() => changeUnit(option.key)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="pd-html-quick-facts">
              <div><span>Project type</span><strong>{project.projectType || 'Not listed'}</strong></div>
              <div><span>Total land area</span><strong>{totalSqYards === null ? 'Not listed' : `${formatNumber(totalSqYards, 1)} sq yd`}</strong></div>
              <div><span>Project units</span><strong>{formatNumber(totalUnits)}</strong></div>
            </div>
            <section className="pd-project-description" aria-labelledby="pd-project-description-title">
              <h2 id="pd-project-description-title">Project description</h2>
              {description ? (
                <>
                  <p
                    ref={descriptionRef}
                    id={`pd-project-description-${projectId}`}
                    className={!descriptionExpanded ? 'is-collapsed' : ''}
                  >
                    {description}
                  </p>
                  {descriptionHasMore && (
                    <button
                      type="button"
                      className="pd-description-toggle"
                      aria-expanded={descriptionExpanded}
                      aria-controls={`pd-project-description-${projectId}`}
                      onClick={() => setDescriptionExpanded((expanded) => !expanded)}
                    >
                      {descriptionExpanded ? 'Show less' : 'Read more'}
                    </button>
                  )}
                </>
              ) : (
                <p className="pd-description-empty">Description not provided.</p>
              )}
            </section>
          </div>

            {soldOut ? (
              <p className="pd-soldout">All units of this project are sold. You can still browse the details.</p>
            ) : (
              <div className="pd-options">
                {presets.map((preset) => {
                  const disabled = preset > maxQuantity;
                  const selected = !disabled && selectedQuantity === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      className={`pd-option ${selected ? 'is-selected' : ''} ${disabled ? 'is-disabled' : ''}`}
                      disabled={disabled}
                      aria-pressed={selected}
                      onClick={() => choosePreset(preset)}
                    >
                      <strong>{unitLabel(preset, unitKey)}</strong>
                      <span className="pd-option-price">{formatINR(getPriceForQuantity(preset, unitKey, pricing.value))}</span>
                      <small>
                        {unitKey === 'qunta'
                          ? `${formatINR(pricePerQunta)} per qunta`
                          : `${formatINR(pricing.value)} per sq yd`}
                      </small>
                      {!disabled && availableSqYards !== null && (
                        <em>{formatNumber(availableSqYards, 0)} sq yd left</em>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pd-quick-row pd-html-kpis">
              <div><span>Unit price</span><strong>{formatINR(unitPrice)}</strong><small>per project unit</small></div>
              <div><span>Current value</span><strong>{formatINR(project.currentValue)}</strong><small>project valuation</small></div>
              <div><span>Expected return</span><strong>{formatPercent(roi)} p.a.</strong><small>project estimate</small></div>
              <div><span>Tenure</span><strong>{hasValue(tenure) ? `${formatNumber(tenure)} ${Number(tenure) === 1 ? 'year' : 'years'}` : 'Not listed'}</strong><small>as listed</small></div>
            </div>

            <div className="pd-html-unit-picker">
              <div className="pd-html-unit-picker-head">
                <div><strong>Select units</strong><span>{formatNumber(remainingUnits)} units remaining</span></div>
                <div className="pd-html-counter" role="group" aria-label="Select project units">
                  <button
                    type="button"
                    onClick={() => setUnitCount(String(Math.max(1, selectedUnits - 1)))}
                    disabled={selectedUnits <= 1}
                    aria-label="Decrease units"
                  >
                    &#8722;
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={maxSelectableUnits}
                    step="1"
                    inputMode="numeric"
                    value={unitCount}
                    disabled={soldOut}
                    aria-label="Number of units to invest"
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      if (nextValue === '') {
                        setUnitCount('');
                      } else if (/^\d+$/.test(nextValue)) {
                        setUnitCount(String(Math.min(Math.max(Number(nextValue), 1), maxSelectableUnits)));
                      }
                    }}
                    onBlur={() => setUnitCount(String(selectedUnits))}
                  />
                  <button
                    type="button"
                    onClick={() => setUnitCount(String(Math.min(maxSelectableUnits, selectedUnits + 1)))}
                    disabled={soldOut || selectedUnits >= remainingUnits}
                    aria-label="Increase units"
                  >
                    +
                  </button>
                </div>

                <dl className="pd-breakdown">
                  <div><dt>Land area</dt><dd>{formatNumber(sqYards, 2)} sq yd <span>(≈ {formatNumber(sqYards * 9, 0)} sq ft)</span></dd></div>
                  <div><dt>Rate per sq yd</dt><dd>{formatINR(pricing.value)}</dd></div>
                  <div><dt>Rate per {unitKey === 'qunta' ? 'qunta' : 'sq yd'}</dt><dd>{unitKey === 'qunta' ? formatINR(pricePerQunta) : formatINR(pricing.value)}</dd></div>
                  <div><dt>Discount</dt><dd>₹ 0</dd></div>
                  <div><dt>Total amount (no discount)</dt><dd className="pd-total">{formatINR(totalAmount)}</dd></div>
                </dl>
                <p className="pd-note">
                  {pricing.source === 'indicative'
                    ? 'Indicative rate; final pricing is confirmed by the company before payment. No discount is applied to this calculation.'
                    : 'Listed project rate. No discount is applied; the total is quantity × area conversion × listed rate.'}
                </p>

                <div className="pd-actions">
                  <button type="button" className="pd-btn pd-btn-gold" onClick={handleAdd}>
                    {basketItem ? 'Update basket' : 'Add to basket'}
                  </button>
                  <button type="button" className="pd-btn pd-btn-outline" onClick={() => navigate(ROUTES.BASIC_INFO)}>
                    Invest now
                  </button>
                </div>
              </>
            )}
            {message && <p className="pd-message" role="status">{message}</p>}
          </aside>
        </section>

        <nav className="pd-jump" aria-label="Project sections">
          {SECTIONS.map((section) => (
            <button key={section.id} type="button" onClick={() => goToSection(section.id)}>{section.label}</button>
          ))}
        </nav>

        <section className="pd-section" id="pd-highlights" aria-labelledby="pd-highlights-title">
          <h2 id="pd-highlights-title" className="pd-section-title">Key highlights</h2>
          <div className="pd-tiles">
            <div className="pd-tile"><span>Expected return</span><strong>{formatPercent(roi)}</strong><small>per year</small></div>
            <div className="pd-tile"><span>Tenure</span><strong>{hasValue(tenure) ? `${formatNumber(tenure)} yrs` : '—'}</strong><small>holding period</small></div>
            <div className="pd-tile"><span>Total land</span><strong>{hasValue(project.totalLandArea) ? `${formatNumber(project.totalLandArea, 2)}` : '—'}</strong><small>{project.landAreaUnit || 'area'}</small></div>
            <div className="pd-tile"><span>Available</span><strong>{availableSqYards !== null ? formatNumber(availableSqYards, 1) : '—'}</strong><small>sq yd open for sale</small></div>
          </div>
          <div className="pd-spec">
            {[
              ['Project type', project.projectType || 'Land ownership'],
              ['Category', category],
              ['Location', city || 'Not provided'],
              ['Price per sq yd', `${formatINR(pricing.value)}${pricing.source === 'indicative' ? ' (indicative)' : ''}`],
              ['Price per qunta', `${formatINR(pricePerQunta)}`],
              ['Total units', formatNumber(project.totalUnits) ],
              ['Units sold', soldPercent !== null ? `${formatNumber(project.soldUnits)} (${soldPercent}%)` : formatNumber(project.soldUnits)],
              ['Total land area (sq yd)', totalSqYards !== null ? formatNumber(totalSqYards, 1) : '—'],
              ['Status', project.status || 'Active'],
              ['Listed on', formatDate(project.createdAt) || '—']
            ].map(([label, value]) => (
              <div className="pd-spec-row" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          {soldPercent !== null && (
            <div className="pd-progress" aria-label={`${soldPercent}% of units sold`}>
              <div className="pd-progress-head"><span>Units sold</span><strong>{soldPercent}%</strong></div>
              <div className="pd-progress-track"><span style={{ width: `${soldPercent}%` }} /></div>
            </div>
          )}
        </section>

        <section className="pd-section" id="pd-description" aria-labelledby="pd-description-title">
          <h2 id="pd-description-title" className="pd-section-title">About this project</h2>
          {descriptionParagraphs.length > 0
            ? descriptionParagraphs.map((paragraph, index) => <p className="pd-description" key={index}>{paragraph}</p>)
            : <p className="pd-description">No description has been added for this project yet.</p>}
        </section>

        <section className="pd-section" id="pd-benefits" aria-labelledby="pd-benefits-title">
          <h2 id="pd-benefits-title" className="pd-section-title">Key benefits</h2>
          <ul className="pd-benefits">
            {benefits.map((benefit, index) => (
              <li key={index}><span aria-hidden="true">✓</span>{benefit}</li>
            ))}
          </ul>
        </section>

        <section className="pd-section pd-earn" id="pd-earnings" aria-labelledby="pd-earnings-title">
          <h2 id="pd-earnings-title" className="pd-section-title">How you earn</h2>
          <p className="pd-muted">
            For your selected {formatNumber(sqYards, 2)} sq yd ({formatINR(totalAmount)}).
            These are projections at {formatPercent(roi)} a year over {tenure || 1} years. They are not guaranteed.
          </p>
          <div className="pd-mode pd-mode-inline" role="group" aria-label="Earnings view">
            <button type="button" className={mode === 'buy' ? 'is-active' : ''} aria-pressed={mode === 'buy'} onClick={() => setMode('buy')}>Buy land</button>
            <button type="button" className={mode === 'lease' ? 'is-active' : ''} aria-pressed={mode === 'lease'} onClick={() => setMode('lease')}>Lease property</button>
          </div>
          <div className="pd-earn-grid">
            {mode === 'lease' ? (
              <>
                <div><span>Monthly income</span><strong>{formatINR(earnings.monthlyIncome)}</strong></div>
                <div><span>Yearly income</span><strong>{formatINR(earnings.annualIncome)}</strong></div>
                <div><span>Total income over {earnings.years} {earnings.years === 1 ? 'year' : 'years'}</span><strong>{formatINR(earnings.totalIncome)}</strong></div>
              </>
            ) : (
              <>
                <div><span>Value after {earnings.years} {earnings.years === 1 ? 'year' : 'years'}</span><strong>{formatINR(earnings.finalValue)}</strong></div>
                <div><span>Expected gain</span><strong>{formatINR(earnings.totalIncome)}</strong></div>
                <div><span>First-year gain</span><strong>{formatINR(earnings.annualIncome)}</strong></div>
              </>
            )}
          </div>
          <div className="pd-table-wrap">
            <table className="pd-table">
              <thead>
                <tr>
                  <th scope="col">Year</th>
                  {mode === 'lease'
                    ? <><th scope="col">Cumulative income</th><th scope="col">Monthly income</th></>
                    : <><th scope="col">Value at year end</th><th scope="col">Gain so far</th></>}
                </tr>
              </thead>
              <tbody>
                {earnings.rows.map((row) => (
                  <tr key={row.year}>
                    <td>{row.year}</td>
                    <td>{formatINR(row.primary)}</td>
                    <td>{formatINR(row.secondary)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="pd-section pd-two-col" id="pd-location" aria-labelledby="pd-location-title">
          <div>
            <h2 id="pd-location-title" className="pd-section-title">Location</h2>
            <dl className="pd-facts">
              <div><dt>Address</dt><dd>{[project.address, project.street].filter(Boolean).join(', ') || 'Not provided'}</dd></div>
              <div><dt>City</dt><dd>{city || 'Not provided'}</dd></div>
              <div><dt>Pincode</dt><dd>{project.pincode || 'Not provided'}</dd></div>
              <div><dt>Coordinates</dt><dd>{hasCoordinates ? `${project.latitude}, ${project.longitude}` : 'Not provided'}</dd></div>
            </dl>
            {mapLink && (
              <a className="pd-inline-link" href={mapLink} target="_blank" rel="noopener noreferrer">Open location in Google Maps →</a>
            )}
          </div>
          <div>
            <h2 className="pd-section-title">Investment summary</h2>
            <dl className="pd-facts">
              <div><dt>Initial value</dt><dd>{formatINR(project.initialValue)}</dd></div>
              <div><dt>Current value</dt><dd>{formatINR(project.currentValue)}</dd></div>
              <div><dt>Price per unit</dt><dd>{formatINR(project.pricePerUnit)}</dd></div>
              <div><dt>Project ID</dt><dd>{project.id != null ? `#${project.id}` : '—'}</dd></div>
            </dl>
          </div>
        </section>

        {(photos.length > 0 || videos.length > 0) && (
          <section className="pd-section" id="pd-gallery" aria-labelledby="pd-gallery-title">
            <h2 id="pd-gallery-title" className="pd-section-title">Gallery</h2>
            {photos.length > 0 && (
              <div className="pd-gallery-grid">
                {photos.map((photo, index) => (
                  <figure key={`${photo}-grid-${index}`}>
                    <img src={photo} alt={`${name} photo ${index + 1}`} loading="lazy" />
                  </figure>
                ))}
              </div>
            )}
            {videos.length > 0 && (
              <div className="pd-video-grid">
                {videos.map((video, index) => (
                  <video key={`${video}-${index}`} src={video} controls preload="metadata" aria-label={`${name} video ${index + 1}`} />
                ))}
              </div>
            )}
          </section>
        )}

        <section className="pd-section" id="pd-basket" aria-labelledby="pd-basket-title">
          <h2 id="pd-basket-title" className="pd-section-title">Your investment basket</h2>
          {basketItems.length === 0 ? (
            <p className="pd-muted">Nothing added yet. Choose a size above and press Add to basket. You can add properties from other projects too.</p>
          ) : (
            <>
              <ul className="pd-basket">
                {basketItems.map((item) => (
                  <li key={item.projectId}>
                    <div>
                      <strong>{item.name}</strong>
                      <span>{item.mode === 'lease' ? 'Lease' : 'Buy land'} · {unitLabel(item.quantity, item.unitKey)}{item.unitKey === 'qunta' ? ` (${formatNumber(item.sqYards, 0)} sq yd)` : ''}</span>
                    </div>
                    <div className="pd-basket-amount">
                      <strong>{formatINR(item.amount)}</strong>
                      <button type="button" onClick={() => removeItem(item.projectId)} aria-label={`Remove ${item.name}`}>Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="pd-basket-total">
                <span>{basketItems.length} {basketItems.length === 1 ? 'property' : 'properties'}</span>
                <strong>{formatINR(basketTotal)}</strong>
              </div>
              <button type="button" className="pd-btn pd-btn-gold pd-btn-block" onClick={() => navigate(ROUTES.BASIC_INFO)}>
                Continue to invest
              </button>
            </>
          )}
        </section>

        <section className="pd-cta-band">
          <div>
            <h2>Interested in {name}?</h2>
            <p>Add this property to your basket, or add another one. Then sign up to invest.</p>
          </div>
          <div className="pd-cta-actions">
            <button type="button" className="pd-btn pd-btn-outline-light" onClick={handleAdd} disabled={soldOut}>
              {basketItem ? 'Update in basket' : `Add ${unitLabel(selectedQuantity, unitKey)} to basket`}
            </button>
            <button type="button" className="pd-btn pd-btn-gold" onClick={() => navigate(ROUTES.BASIC_INFO)}>
              Invest now
            </button>
          </div>
        </section>

        {similar.length > 0 && (
          <section className="pd-section" aria-labelledby="pd-similar-title">
            <h2 id="pd-similar-title" className="pd-section-title">Similar projects</h2>
            <div className="pd-similar">
              {similar.map((item) => {
                const image = apiAssetUrl(item.photos?.[0]) || categoryFallbackImages[item.category] || realEstateImg;
                return (
                  <article
                    key={item.id}
                    className="pd-similar-card"
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate(`/projects/${item.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        navigate(`/projects/${item.id}`);
                      }
                    }}
                  >
                    <img src={image} alt={item.name || 'Project'} loading="lazy" />
                    <div>
                      <span>{item.category || 'Project'}</span>
                      <strong>{item.name || 'Untitled project'}</strong>
                      <small>{formatPercent(item.expectedROI)} p.a. · {item.city || item.location || ''}</small>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {!soldOut && (
        <div className="pd-sticky" role="region" aria-label="Selected investment">
          <div className="pd-sticky-info">
            <span>{unitLabel(selectedQuantity, unitKey)} · {modeLabel}</span>
            <strong>{formatINR(totalAmount)}</strong>
          </div>
          <div className="pd-sticky-actions">
            {basketItems.length > 0 && (
              <button type="button" className="pd-sticky-basket" onClick={() => goToSection('pd-basket')}>
                Basket ({basketItems.length})
              </button>
            )}
            <button type="button" className="pd-sticky-add" onClick={handleAdd}>
              {basketItem ? 'UPDATE' : 'ADD'}
            </button>
          </div>
        </div>
      )}
      <Footer />
    </>
  );
}
