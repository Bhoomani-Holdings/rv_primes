import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Header from '../../../components/header/Header';
import { ROUTES } from '../../../routes/routesPath';
import { getProjectById } from '../../../services/dashboardService';
import { apiAssetUrl } from '../../../config/api';
import ActiveProjectsIntro from '../../../components/ActiveProjectsIntro/ActiveProjectsIntro';
import ProjectDetailSections from './ProjectDetailSections';
import realEstateImg from '../../../assets/ecosystem/real-estate.jpg';
import farmlandImg from '../../../assets/ecosystem/farmland.jpg';
import solarEnergyImg from '../../../assets/ecosystem/solar-energy.jpg';
import commercialImg from '../../../assets/ecosystem/commercial.jpg';
import { formatINR, formatNumber, getAvailableSqYards, getTotalSqYards } from './projectPricing';
import './ProjectDetails.css';

const categoryFallbackImages = {
  'Real Estate': realEstateImg,
  Energy: solarEnergyImg,
  Farmland: farmlandImg,
  Commercial: commercialImg
};

const SECTIONS = [
  { id: 'track-record', label: 'Project economics' },
  { id: 'pricing-margin', label: 'Pricing & unit breakdown' },
  { id: 'location-section', label: 'Location' },
  { id: 'documents-vault', label: 'Documents & media' },
  { id: 'tenure-exit', label: 'Investment terms' },
  { id: 'risk-compliance', label: 'Risk & FAQ' }
];

const hasValue = (value) => value !== null && value !== undefined && value !== '' && !Number.isNaN(Number(value));

const formatPercent = (value, digits = 2) => (hasValue(value)
  ? `${Number(value).toLocaleString('en-IN', { maximumFractionDigits: digits })}%`
  : '—');

export default function ProjectDetails({ investorMode = false }) {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeMedia, setActiveMedia] = useState(0);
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
  const mediaCount = photos.length + videos.length;
  const currentVideo = activeMedia >= photos.length ? videos[activeMedia - photos.length] : null;
  const currentPhoto = photos[activeMedia] && !brokenPhotos[activeMedia] ? photos[activeMedia] : fallbackImage;
  const name = project?.name || 'Untitled project';
  const city = project?.city || project?.location;
  const description = typeof project?.description === 'string' ? project.description.trim() : '';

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

  const fullAddress = [project?.address, project?.street, project?.city, project?.pincode].filter(Boolean).join(', ');
  const hasCoordinates = hasValue(project?.latitude) && hasValue(project?.longitude);
  const mapLink = hasCoordinates
    ? `https://www.google.com/maps?q=${project.latitude},${project.longitude}`
    : fullAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`
      : null;

  const handleInvestNow = () => navigate(investorMode
    ? `${ROUTES.INVESTOR_PAYMENT}?projectId=${encodeURIComponent(projectId)}`
    : ROUTES.BASIC_INFO);

  const goToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <>
        {!investorMode && <Header />}
        <main className="pd-page"><p className="pd-state" role="status">Loading project details...</p></main>
      </>
    );
  }

  if (error || !project) {
    return (
      <>
        {!investorMode && <Header />}
        <main className="pd-page">
          <div className="pd-state-card" role="alert">
            <h1>Project not available</h1>
            <p>{error || 'This project could not be loaded.'}</p>
            <Link
              to={investorMode ? ROUTES.INVESTOR_PROJECTS : ROUTES.PROJECTS}
              className="pd-btn pd-btn-outline"
            >
              Back to all projects
            </Link>
          </div>
        </main>
      </>
    );
  }


  return (
    <>
      {!investorMode && <Header />}
      <main className="pd-page">
        <nav className="pd-breadcrumb" aria-label="Breadcrumb">
          <Link to={investorMode ? ROUTES.INVESTOR : ROUTES.HOME}>
            {investorMode ? 'Dashboard' : 'Home'}
          </Link>
          <span aria-hidden="true">/</span>
          <Link to={investorMode ? ROUTES.INVESTOR_PROJECTS : ROUTES.PROJECTS}>Projects</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{name}</span>
        </nav>

        <section className="pd-hero">
          <div className="pd-gallery">
            <div className="pd-main-image">
              {currentVideo ? (
                <video
                  src={currentVideo}
                  controls
                  preload="metadata"
                  playsInline
                  aria-label={`${name} project video`}
                />
              ) : (
                <img
                  src={currentPhoto}
                  alt={`${name} - photo ${activeMedia + 1}`}
                  onError={() => setBrokenPhotos((current) => ({ ...current, [activeMedia]: true }))}
                />
              )}
              {mediaCount > 1 && (
                <>
                  <button
                    type="button"
                    className="pd-carousel-control pd-carousel-previous"
                    aria-label="Show previous project media"
                    onClick={() => setActiveMedia((current) => (current - 1 + mediaCount) % mediaCount)}
                  >
                    <span aria-hidden="true">&lsaquo;</span>
                  </button>
                  <button
                    type="button"
                    className="pd-carousel-control pd-carousel-next"
                    aria-label="Show next project media"
                    onClick={() => setActiveMedia((current) => (current + 1) % mediaCount)}
                  >
                    <span aria-hidden="true">&rsaquo;</span>
                  </button>
                </>
              )}
              <span className="pd-category-tag">{category}</span>
              {project.status && <span className="pd-verified-tag">{project.status === 'Active' ? 'Active listing' : project.status}</span>}
              {mediaCount > 1 && (
                <span className={`pd-photo-count${currentVideo ? ' pd-video-count' : ''}`}>
                  {activeMedia + 1} / {mediaCount}
                </span>
              )}
              <div className="pd-image-caption">
                {city && <span>{city}</span>}
                <strong>{name}</strong>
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

          <aside className="pd-buy pd-html-investment-card" aria-label="Investment summary and unit selection">
            <div className="pd-html-card-title">
              <div>
                <h2>{name}</h2>
                <p>{[project.address, project.street, city, project.pincode].filter(Boolean).join(', ') || city || 'Project location not provided'}</p>
              </div>
              <span className="pd-chip pd-chip-soft">{project.projectType || 'Project'}</span>
            </div>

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
              </div>
              <div className="pd-html-calculations">
                <div><span>Total investment</span><strong>{formatINR(totalAmount)}</strong></div>
                {landShare !== null && <div><span>Proportional land share</span><strong>{formatNumber(landShare, 2)} sq yd</strong></div>}
                <div><span>Estimated return / year</span><strong>{formatINR(estimatedAnnualReturn)}</strong></div>
              </div>
            </div>

            <div className="pd-html-funding">
              <div><strong>Funding progress</strong><span>{totalUnits > 0 ? `${formatNumber(soldUnits)} / ${formatNumber(totalUnits)} units (${soldPercent}%)` : 'Unit allocation not listed'}</span></div>
              <div className="pd-html-funding-track"><span style={{ width: `${soldPercent ?? 0}%` }} /></div>
            </div>

            <div className="pd-html-cta">
              <button type="button" className="pd-btn pd-btn-gold" onClick={handleInvestNow} disabled={soldOut}>Invest now</button>
              {project.projectDocument
                ? <a className="pd-btn pd-btn-outline" href={apiAssetUrl(project.projectDocument)} target="_blank" rel="noopener noreferrer">Download fact sheet</a>
                : <button type="button" className="pd-btn pd-btn-outline" onClick={() => goToSection('documents-vault')}>View project documents</button>}
            </div>
          </aside>
        </section>

        <nav className="pd-jump" aria-label="Project sections">
          {SECTIONS.map((section) => (
            <button key={section.id} type="button" onClick={() => goToSection(section.id)}>{section.label}</button>
          ))}
        </nav>

        <ProjectDetailSections
          project={project}
          category={category}
          city={city}
          unitPrice={unitPrice}
          totalSqYards={totalSqYards}
          availableSqYards={availableSqYards}
          soldPercent={soldPercent}
          fullAddress={fullAddress}
          hasCoordinates={hasCoordinates}
          mapLink={mapLink}
          photos={photos}
          videos={videos}
          name={name}
        />

      </main>
        {!investorMode && dismissedIntroProjectId !== projectId && (
          <ActiveProjectsIntro
            showExploreAction={false}
            onClose={() => setDismissedIntroProjectId(projectId)}
          />
        )}
    </>
  );
}
