import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../../components/header/Header';
import Footer from '../../../components/footer/Footer';
import { getProjects } from '../../../services/dashboardService';
import { apiAssetUrl } from '../../../config/api';
import realEstateImg from '../../../assets/ecosystem/real-estate.jpg';
import farmlandImg from '../../../assets/ecosystem/farmland.jpg';
import solarEnergyImg from '../../../assets/ecosystem/solar-energy.jpg';
import commercialImg from '../../../assets/ecosystem/commercial.jpg';
import './ViewProjects.css';

const fallbackImages = {
  'Real Estate': realEstateImg,
  Energy: solarEnergyImg,
  Farmland: farmlandImg,
  Commercial: commercialImg
};

function ProjectCardImage({ project }) {
  const fallbackImage = fallbackImages[project.category] || realEstateImg;
  const photo = project.photos?.[0] ? apiAssetUrl(project.photos[0]) : fallbackImage;
  const [failed, setFailed] = useState(false);

  return (
    <img
      src={failed ? fallbackImage : photo}
      alt={project.name || 'Project'}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export default function ViewProjects({ initialCategory = 'All', pageTitle }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState(initialCategory);

  useEffect(() => {
    setFilter(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    let cancelled = false;
    getProjects()
      .then((data) => {
        if (!cancelled) setProjects(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setError('Unable to load projects right now.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const names = new Set(projects.map((project) => project.category).filter(Boolean));
    return ['All', ...new Set([...names, ...(initialCategory === 'All' ? [] : [initialCategory])])];
  }, [projects, initialCategory]);

  const visible = useMemo(() => {
    const sorted = [...projects].sort((first, second) => Number(second.id) - Number(first.id));
    return filter === 'All' ? sorted : sorted.filter((project) => project.category === filter);
  }, [projects, filter]);

  return (
    <>
      <Header />
      <main className="pl-page">
        <header className="pl-header">
          <p className="pl-eyebrow">Our portfolio</p>
          <h1>{pageTitle || <>All <em>Projects</em></>}</h1>
          <p>{initialCategory === 'All'
            ? 'Browse every project we have listed. Select one to see its full details.'
            : `Browse ${initialCategory} projects. Select one to see its full details.`}</p>
        </header>

        {categories.length > 1 && (
          <div className="pl-filters" role="group" aria-label="Filter projects by category">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={filter === category ? 'is-active' : ''}
                aria-pressed={filter === category}
                onClick={() => setFilter(category)}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <p className="pl-state" role="status">Loading projects...</p>
        ) : error ? (
          <p className="pl-state" role="alert">{error}</p>
        ) : visible.length === 0 ? (
          <p className="pl-state">No projects available yet.</p>
        ) : (
          <div className="pl-grid">
            {visible.map((project) => {
              return (
                <article
                  key={project.id}
                  className="pl-card"
                  role="link"
                  tabIndex={0}
                  aria-label={`View details of ${project.name || 'project'}`}
                  onClick={() => navigate(`/projects/${project.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      navigate(`/projects/${project.id}`);
                    }
                  }}
                >
                  <div className="pl-card-image">
                    <ProjectCardImage project={project} />
                    <span className="pl-card-tag">{project.category || 'Project'}</span>
                  </div>
                  <div className="pl-card-body">
                    <h2>{project.name || 'Untitled project'}</h2>
                    <p className="pl-card-location">📍 {project.city || project.location || 'Location not provided'}</p>
                    <dl>
                      <div><dt>Expected ROI</dt><dd>{project.expectedROI == null ? '—' : `${project.expectedROI}%`}</dd></div>
                      <div><dt>Tenure</dt><dd>{project.tenure == null ? '—' : `${project.tenure} ${Number(project.tenure) === 1 ? 'Year' : 'Yrs'}`}</dd></div>
                      <div><dt>Units</dt><dd>{project.totalUnits ?? '—'}</dd></div>
                    </dl>
                    <span className="pl-card-link">View details →</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
