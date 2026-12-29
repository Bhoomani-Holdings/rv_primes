import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Header from '../../../components/header/Header';
import Footer from '../../../components/footer/Footer';
import { ROUTES } from '../../../routes/routesPath';
import { getProjects } from '../../../services/dashboardService';
import { getSectorBySlug, sectors } from './sectorData';
import { CALL_URL } from '../../../config/contact';
import { formatExpectedROI } from '../../../utils/formatExpectedROI';
import { apiAssetUrl } from '../../../config/api';
import './SectorProjects.css';

const hasValue = (value) => value !== null && value !== undefined && value !== '';

const formatInr = (value) => {
  if (!hasValue(value) || Number.isNaN(Number(value))) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value));
};

const formatNumber = (value) => {
  if (!hasValue(value) || Number.isNaN(Number(value))) return '-';
  return new Intl.NumberFormat('en-IN').format(Number(value));
};

function ProjectDetailCard({ project, sector, onInvest, onViewDetails }) {
  const projectPhotos = Array.isArray(project.photos) ? project.photos.filter(Boolean) : [];
  const galleryPhotos = Array.isArray(project.configuration?.mediaGallery)
    ? project.configuration.mediaGallery
      .filter((item) => item.type === 'Image' && item.url)
      .map((item) => item.url)
    : [];
  const photos = [...new Set([...projectPhotos, ...galleryPhotos])];
  const defaultVideoUrl = project.defaultVideo ? apiAssetUrl(project.defaultVideo) : null;
  const [coverImageFailed, setCoverImageFailed] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  const totalUnits = Number(project.totalUnits) || 0;
  const soldUnits = Number(project.soldUnits) || 0;
  const availableUnits = hasValue(project.availableUnits)
    ? Number(project.availableUnits)
    : Math.max(totalUnits - soldUnits, 0);
  const soldPercent = totalUnits > 0 ? Math.min(Math.round((soldUnits / totalUnits) * 100), 100) : 0;
  const pricePerUnit = hasValue(project.pricePerUnit)
    ? project.pricePerUnit
    : totalUnits > 0 && hasValue(project.currentValue)
      ? Number(project.currentValue) / totalUnits
      : null;
  const address = [project.address, project.street, project.city || project.location, project.pincode]
    .filter(Boolean)
    .join(', ');

  const details = [
    { label: 'Expected ROI', value: hasValue(project.expectedROI) ? `${formatExpectedROI(project.expectedROI)}%` : '-' },
    {
      label: 'Tenure',
      value: hasValue(project.tenure)
        ? `${project.tenure} ${Number(project.tenure) === 1 ? 'Year' : 'Years'}`
        : '-',
    },
    { label: 'Project Type', value: project.projectType || '-' },
    { label: 'Price per Unit', value: formatInr(pricePerUnit) },
    { label: 'Initial Value', value: formatInr(project.initialValue) },
    { label: 'Current Value', value: formatInr(project.currentValue) },
    { label: 'Total Units', value: formatNumber(project.totalUnits) },
    { label: 'Available Units', value: formatNumber(availableUnits) },
    {
      label: 'Land Area',
      value: hasValue(project.totalLandArea)
        ? `${formatNumber(project.totalLandArea)} ${project.landAreaUnit || ''}`.trim()
        : '-',
    },
  ];

  return (
    <article className="sector-project">
      <div className="sector-project-media">
        <div className="sector-project-photo">
          {photos.length > 0 && !coverImageFailed ? (
            <img
              src={apiAssetUrl(photos[0])}
              alt={project.name || 'Project'}
              loading="lazy"
              onError={() => setCoverImageFailed(true)}
            />
          ) : (
            <div className="sector-project-photo-fallback" aria-hidden="true">
              <img src={sector.image} alt="" />
            </div>
          )}
          <span className="sector-project-tag">{project.category || sector.name}</span>
        </div>

        {defaultVideoUrl && (
          <div className="sector-project-videos">
            <video
              controls
              preload="metadata"
              playsInline
              src={defaultVideoUrl}
              aria-label={`${project.name || 'Project'} default video`}
            />
          </div>
        )}
      </div>

      <div className="sector-project-info">
        <div className="sector-project-head">
          <h3>{project.name || 'Untitled project'}</h3>
          {project.status && (
            <span className={`sector-status${project.status === 'Active' ? ' is-active' : ''}`}>
              {project.status}
            </span>
          )}
        </div>

        <div className="sector-project-location">📍 {address || 'Location not provided'}</div>

        {project.description && (
          <div className="sector-project-description">
            <p className={`sector-project-desc${descriptionExpanded ? ' is-expanded' : ''}`}>
              {project.description}
            </p>
            {project.description.length > 240 && (
              <button
                type="button"
                className="sector-read-more"
                aria-expanded={descriptionExpanded}
                onClick={() => setDescriptionExpanded((expanded) => !expanded)}
              >
                {descriptionExpanded ? 'Read less' : 'Read more'}
              </button>
            )}
          </div>
        )}

        <dl className="sector-details">
          {details.map((item) => (
            <div className="sector-detail" key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>

        {totalUnits > 0 && (
          <div className="sector-progress">
            <div className="sector-progress-row">
              <span>Units sold</span>
              <span>
                {formatNumber(soldUnits)} / {formatNumber(totalUnits)} ({soldPercent}%)
              </span>
            </div>
            <div className="sector-progress-bar" aria-hidden="true">
              <div style={{ width: `${soldPercent}%` }} />
            </div>
          </div>
        )}

        <div className="sector-project-actions">
          <button type="button" className="sector-invest-btn" onClick={onInvest}>
            Invest Now
          </button>
          <button type="button" className="sector-details-btn" onClick={onViewDetails}>
            View More Details
          </button>
        </div>
      </div>
    </article>
  );
}

export default function SectorProjects() {
  const { sectorSlug } = useParams();
  const navigate = useNavigate();
  const sector = getSectorBySlug(sectorSlug);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getProjects()
      .then((data) => {
        if (!cancelled) setProjects(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setError('Unable to load projects right now. Please try again later.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const sectorProjects = useMemo(() => {
    if (!sector?.category) return [];
    return projects
      .filter((project) => project.category === sector.category)
      .sort((first, second) => Number(second.id) - Number(first.id));
  }, [projects, sector]);

  const averageRoi = useMemo(() => {
    const values = sectorProjects
      .map((project) => project.expectedROI)
      .filter((value) => hasValue(value) && !Number.isNaN(Number(value)))
      .map(Number);
    if (values.length === 0) return null;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }, [sectorProjects]);

  const cityCount = useMemo(
    () => new Set(sectorProjects.map((project) => project.city || project.location).filter(Boolean)).size,
    [sectorProjects]
  );

  if (!sector) return <Navigate to={ROUTES.HOME} replace />;

  const otherSectors = sectors.filter((item) => item.slug !== sector.slug);

  return (
    <>
      <Header />
      <main className="sector-page">
        <div
          className={`sector-hero${sector.plainHero ? ' is-plain' : ''}`}
          style={
            sector.plainHero
              ? undefined
              : {
                  backgroundImage: `linear-gradient(90deg, rgba(11,21,38,0.92) 0%, rgba(11,21,38,0.7) 55%, rgba(11,21,38,0.45) 100%), url(${sector.image})`,
                }
          }
        >
          <div className="sector-hero-inner">
            <nav className="sector-breadcrumb" aria-label="Breadcrumb">
              <Link to={ROUTES.HOME}>Home</Link>
              <span>/</span>
              <span>Our Ecosystem</span>
              <span>/</span>
              <span className="is-current">{sector.name}</span>
            </nav>
            <div className="sector-hero-icon" aria-hidden="true">{sector.icon}</div>
            <h1>{sector.name}</h1>
            <p className="sector-hero-tagline">{sector.tagline}</p>
            <p className="sector-hero-intro">{sector.intro}</p>
          </div>
        </div>

        {sector.category && !loading && !error && sectorProjects.length > 0 && (
          <div className="sector-stats">
            <div className="sector-stat">
              <strong>{sectorProjects.length}</strong>
              <span>{sectorProjects.length === 1 ? 'Project' : 'Projects'}</span>
            </div>
            <div className="sector-stat">
              <strong>{cityCount || '-'}</strong>
              <span>{cityCount === 1 ? 'Location' : 'Locations'}</span>
            </div>
            <div className="sector-stat">
              <strong>{averageRoi === null ? '-' : `${formatExpectedROI(averageRoi)}%`}</strong>
              <span>Avg. Expected ROI</span>
            </div>
          </div>
        )}

        <div className="sector-content">
          <div className="sector-section-head">
            <h2>
              {sector.name} <em>Projects</em>
            </h2>
            <Link to={ROUTES.HOME} className="sector-back">← Back to Home</Link>
          </div>

          {!sector.category ? (
            <div className="sector-state">
              <h3>Coming soon</h3>
              <p>
                New-age opportunities under Future Ventures will be listed here as they are announced.
                Reach out to us to know more.
              </p>
              <a href={CALL_URL} className="sector-invest-btn sector-link-btn">Contact Us</a>
            </div>
          ) : loading ? (
            <p className="sector-state" role="status">Loading projects...</p>
          ) : error ? (
            <p className="sector-state" role="alert">{error}</p>
          ) : sectorProjects.length === 0 ? (
            <div className="sector-state">
              <h3>No {sector.name} projects yet</h3>
              <p>We are preparing new opportunities in this sector. Please check back soon.</p>
              <Link to={ROUTES.HOME} className="sector-invest-btn sector-link-btn">Back to Home</Link>
            </div>
          ) : (
            <div className="sector-project-list">
              {sectorProjects.map((project) => (
                <ProjectDetailCard
                  key={project.id}
                  project={project}
                  sector={sector}
                  onInvest={() => navigate(ROUTES.BASIC_INFO)}
                  onViewDetails={() => navigate(`${ROUTES.PROJECTS}/${project.id}`)}
                />
              ))}
            </div>
          )}

          <div className="sector-others">
            <h3>Explore other sectors</h3>
            <div className="sector-others-list">
              {otherSectors.map((item) => (
                <Link key={item.slug} to={`${ROUTES.SECTORS}/${item.slug}`} className="sector-other">
                  <span aria-hidden="true">{item.icon}</span>
                  {item.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
