import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../routes/routesPath';
import { getProjects } from '../../../services/dashboardService';
import { getHomeMedia } from '../../../services/homeMediaService';
import { setPendingProject } from '../../../utils/pendingInvestProject';
import { apiAssetUrl } from '../../../config/api';
import { getSiteStats } from '../../../services/siteStatsService';
import './Home.css';
import realEstateImg from '../../../assets/ecosystem/real-estate.jpg';
import fuelEnergyImg from '../../../assets/ecosystem/fuel-energy.jpg';
import farmlandImg from '../../../assets/ecosystem/farmland.jpg';
import commercialImg from '../../../assets/ecosystem/commercial.jpg';
import futureVenturesImg from '../../../assets/ecosystem/future-ventures.jpg';
import technologyImg from '../../../assets/aboutus/d-tech.svg';
import educationImg from '../../../assets/aboutus/d-education.svg';
import futureVenturesVideo from '../../../assets/ecosystem/future-ventures-horizontal.mp4';
import heroBgImg from '../../../assets/hero-bg.jpg';
import Header from '../../../components/header/Header';
import Footer from '../../../components/footer/Footer';
import ScheduleCall from '../../../components/ScheduleCall/ScheduleCall';
import FeaturedIn from '../../../components/FeaturedIn/FeaturedIn';
import ActiveProjectsIntro from '../../../components/ActiveProjectsIntro/ActiveProjectsIntro';

const ecosystemAssets = [
  {
    icon: '🏢',
    name: 'Real Estate',
    slug: 'real-estate',
    desc: 'Premium residential and commercial properties across major metros.',
    cta: 'Learn More →',
    image: realEstateImg,
    imageKey: 'ecosystemRealEstate',
    videoKey: 'ecosystemRealEstateVideo',
    alt: 'Residential high-rise towers',
  },
  {
    icon: '⛽',
    name: 'Fuel & Energy',
    slug: 'fuel-energy',
    desc: 'Strategic investments in renewable and conventional energy.',
    cta: 'Learn More →',
    image: fuelEnergyImg,
    imageKey: 'ecosystemFuelEnergy',
    videoKey: 'ecosystemFuelEnergyVideo',
    alt: 'Modern fuel and EV fast-charging station',
  },
  {
    icon: '🌾',
    name: 'Farmland',
    slug: 'farmland',
    desc: 'Agricultural land with modern farming practices and sustainability.',
    cta: 'Learn More →',
    image: farmlandImg,
    imageKey: 'ecosystemFarmland',
    videoKey: 'ecosystemFarmlandVideo',
    alt: 'Aerial view of modern farmland with greenhouses and wind turbines',
  },
  {
    icon: '🏛️',
    name: 'Commercial',
    slug: 'commercial',
    desc: 'High-yield commercial spaces in prime business districts.',
    cta: 'Learn More →',
    image: commercialImg,
    imageKey: 'ecosystemCommercial',
    videoKey: 'ecosystemCommercialVideo',
    alt: 'Commercial towers in a city business district',
  },
  {
    icon: '💻',
    name: 'Technology',
    slug: 'technology',
    desc: 'Digital platforms and tools supporting efficient, connected operations.',
    cta: 'Learn More',
    image: technologyImg,
    imageKey: 'ecosystemTechnology',
    videoKey: 'ecosystemTechnologyVideo',
    alt: 'Technology and digital infrastructure illustration',
  },
  {
    icon: '🎓',
    name: 'Education',
    slug: 'education',
    desc: 'Exploring educational infrastructure and institutional opportunities.',
    cta: 'Learn More',
    image: educationImg,
    imageKey: 'ecosystemEducation',
    videoKey: 'ecosystemEducationVideo',
    alt: 'Education and learning illustration',
  },
  {
    icon: '🚀',
    name: 'Future Ventures',
    slug: 'future-ventures',
    desc: "Exploring new-age businesses and emerging opportunities that will define tomorrow's economy.",
    cta: 'Explore →',
    image: futureVenturesImg,
    imageKey: 'ecosystemFutureVentures',
    videoKey: 'ecosystemFutureVenturesVideo',
    alt: 'Future Ventures: a plant growing inside a glass dome above a city skyline',
    fullWidth: true,
  },
];

const projectCategoryClasses = {
  'Real Estate': 'proj-real-estate',
  Energy: 'proj-fuel',
  Farmland: 'proj-farmland',
  Commercial: 'proj-commercial',
};

function ProjectArtwork({ category }) {
  if (category === 'Energy') {
    return (
      <svg className="project-img-visual" viewBox="0 0 300 220" fill="none" aria-hidden="true">
        <circle cx="150" cy="110" r="80" fill="rgba(248,232,183,.08)" stroke="rgba(248,232,183,.3)" />
      </svg>
    );
  }

  if (category === 'Farmland') {
    return (
      <svg className="project-img-visual" viewBox="0 0 300 220" fill="none" aria-hidden="true">
        <path d="M50 120Q150 50 250 120v60H50z" fill="rgba(248,232,183,.08)" stroke="rgba(248,232,183,.3)" />
      </svg>
    );
  }

  if (category === 'Commercial') {
    return (
      <svg className="project-img-visual" viewBox="0 0 300 220" fill="none" aria-hidden="true">
        <rect x="60" y="60" width="80" height="100" fill="rgba(248,232,183,.08)" stroke="rgba(248,232,183,.3)" />
        <rect x="160" y="60" width="80" height="100" fill="rgba(248,232,183,.12)" stroke="rgba(248,232,183,.3)" />
      </svg>
    );
  }

  return (
    <svg className="project-img-visual" viewBox="0 0 300 220" fill="none" aria-hidden="true">
      <rect x="40" y="50" width="220" height="140" fill="rgba(248,232,183,.1)" stroke="rgba(248,232,183,.3)" />
      <line x1="40" y1="90" x2="260" y2="90" stroke="rgba(248,232,183,.25)" />
      <line x1="40" y1="130" x2="260" y2="130" stroke="rgba(248,232,183,.25)" />
    </svg>
  );
}

const configuredMediaUrl = (media) => {
  const url = typeof media === 'string' ? media : media?.url;
  return url ? apiAssetUrl(url) : '';
};

function ProjectPhoto({ image, alt }) {
  const src = apiAssetUrl(image);
  const [failedSrc, setFailedSrc] = useState('');
  if (!src || failedSrc === src) return null;

  return (
    <img
      className="project-img-photo"
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(src)}
    />
  );
}

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const videoRefs = useRef({});
  const storyVideoRef = useRef(null);
  const [isStoryVideoPlaying, setIsStoryVideoPlaying] = useState(false);
  const [activeAsset, setActiveAsset] = useState(null);
  const projectsViewportRef = useRef(null);
  const introSentinelRef = useRef(null);
  const [projects, setProjects] = useState([]);
  const [homeMedia, setHomeMedia] = useState({});
  const [siteStats, setSiteStats] = useState(null);
  const [previewHomeMedia, setPreviewHomeMedia] = useState({});
  const [previewProjectPhotos, setPreviewProjectPhotos] = useState({});
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState('');
  const [isSignupStepsOpen, setIsSignupStepsOpen] = useState(false);
  const [isIntroOpen, setIsIntroOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [signupPopupMode, setSignupPopupMode] = useState('onboarding');

  const closeIntro = () => setIsIntroOpen(false);
  const hasActiveProjects = !projectsLoading && !projectsError && projects.length > 0;
  const handleIntroExplore = ({ fromClose }) => {
    closeIntro();
    if (!fromClose) {
      navigate(ROUTES.PROJECTS, { state: { from: 'active-projects-popup' } });
      return;
    }
    if (hasActiveProjects) {
      window.setTimeout(() => {
        document.getElementById('featured-projects')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  useEffect(() => {
    if (!location.state?.showInvestHint) return;
    setSignupPopupMode('guide');
    setIsSignupStepsOpen(true);
    navigate(`${location.pathname}${location.search}${location.hash}`, { replace: true, state: null });
  }, [location.hash, location.pathname, location.search, location.state, navigate]);

  useEffect(() => {
    let cancelled = false;

    getProjects()
      .then((data) => {
        if (!cancelled) setProjects(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setProjectsError('Unable to load featured projects.');
      })
      .finally(() => {
        if (!cancelled) setProjectsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getSiteStats()
      .then((stats) => {
        if (active) setSiteStats(stats);
      })
      .catch((statsError) => {
        console.error('Unable to load homepage statistics:', statsError);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const sentinel = introSentinelRef.current;
    if (!sentinel || !('IntersectionObserver' in window)) return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setIsIntroOpen(true);
      observer.disconnect();
    }, { rootMargin: '0px 0px -30% 0px', threshold: 0 });

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    getHomeMedia()
      .then((media) => {
        if (!cancelled) setHomeMedia(media);
      })
      .catch((mediaError) => {
        console.error('Unable to load homepage media configuration:', mediaError);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (window.parent === window) return undefined;

    const handlePreviewMessage = (event) => {
      if (event.origin !== window.location.origin ||
        event.source !== window.parent ||
        event.data?.type !== 'home-config-preview') return;

      setPreviewHomeMedia(event.data.homeMedia || {});
      setPreviewProjectPhotos(event.data.projectPhotos || {});
    };

    window.addEventListener('message', handlePreviewMessage);
    window.parent.postMessage({ type: 'home-config-preview-ready' }, window.location.origin);
    return () => window.removeEventListener('message', handlePreviewMessage);
  }, []);

  const moveProjects = (direction) => {
    const viewport = projectsViewportRef.current;
    const card = viewport?.querySelector('.project-card');
    if (!viewport || !card) return;

    const styles = window.getComputedStyle(viewport);
    const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
    viewport.scrollBy({
      left: direction * (card.getBoundingClientRect().width + gap),
      behavior: 'smooth',
    });
  };

  const playCardVideo = (name) => {
    setActiveAsset(name);
    const videos = videoRefs.current[name] || [];
    videos.forEach((video) => {
      video.currentTime = 0;
      video.play().catch(() => {});
    });
  };

  const resetCardVideo = (name) => {
    setActiveAsset((current) => current === name ? null : current);
    const videos = videoRefs.current[name] || [];
    videos.forEach((video) => {
      video.pause();
      video.currentTime = 0;
    });
  };
  const displayedHomeMedia = { ...homeMedia, ...previewHomeMedia };
  const heroBackground = configuredMediaUrl(displayedHomeMedia.heroBackground) || heroBgImg;
  const storyVideo = configuredMediaUrl(displayedHomeMedia.storyVideo);
  const statDisplay = (key, fallback) => siteStats?.[key]?.display ?? siteStats?.[key] ?? fallback;

  return (
    <>
      <Header />
     {/* HERO SECTION */}
      <section className="hero">
        <img
          className="hero-bg-img"
          src={heroBackground}
          alt=""
          aria-hidden="true"
          fetchpriority="high"
          decoding="async"
        />
        <div className="hero-overlay"></div>
        <div className="hero-bg-lines"></div>

        {/* LEFT */}
        <div className="hero-left">
          <div className="hero-eyebrow">
            <div className="hero-eyebrow-line"></div>

            <span className="hero-eyebrow-text">
              Diversified Real-Asset Portfolio
            </span>
          </div>

          <h1 className="hero-h1">
            <strong>
              Own Real
            </strong>

            <br />

            <strong>
              Assets.
            </strong>

            <br />

            <em>
              Starting from
            </em>

            <strong>
              ₹10,000
            </strong>
          </h1>

          <p className="hero-sub">
            Bhoomani Holdings
            Private Limited —
            a diversified
            investment company
            creating
            high-quality,
            income-generating
            assets across
            multiple sectors
            of the Indian
            economy.
          </p>

          <div className="hero-actions">
            <Link
              to={ROUTES.PROJECTS}
              className="btn-primary"
            >
              Explore
              Opportunities
            </Link>

            <Link
              to={ROUTES.ABOUT_US}
              className="btn-ghost"
            >
              About Bhoomani
              Holdings →
            </Link>
          </div>
        </div>
      </section>

      {/* HIGHLIGHTS STRIP */}
      <div className="highlights-strip">
        <div className="highlight-item">
          <div className="highlight-title">₹10K Entry Point</div>
          <div className="highlight-text">Accessible starting investment</div>
        </div>

        <div className="highlight-item">
          <div className="highlight-title">Real-Asset Focus</div>
          <div className="highlight-text">Tangible asset opportunities</div>
        </div>

        <div className="highlight-item">
          <div className="highlight-title">Strong Synergies</div>
          <div className="highlight-text">Strategic corporate partners</div>
        </div>

        <div className="highlight-item">
          <div className="highlight-title">Long-Term Vision</div>
          <div className="highlight-text">Built for multi-sector growth</div>
        </div>
      </div>

      {/* ECOSYSTEM SECTION */}
      <section className="ecosystem">
        <div className="ecosystem-inner">
          <div className="ecosystem-left">
            <div className="section-eyebrow">
              <div className="section-eyebrow-line"></div>
              <span className="section-eyebrow-text">Our Ecosystem</span>
            </div>
            <h2 className="section-title">
              Diversified <em>Assets</em> Across Sectors
            </h2>
            <p className="ecosystem-desc">
              Bhoomani Holdings is building a broad ecosystem across real estate, energy, agriculture, technology and education. We explore opportunities with a long-term outlook and careful evaluation.
            </p>
          </div>
          <div className="ecosystem-grid">
            {ecosystemAssets.map((asset) => {
              const assetVideo = configuredMediaUrl(displayedHomeMedia[asset.videoKey])
                || configuredMediaUrl(displayedHomeMedia.ecosystemPreviewVideo)
                || futureVenturesVideo;
              return <Link
                to={`${ROUTES.SECTORS}/${asset.slug}`}
                key={asset.name}
                data-asset={asset.name}
                className={`asset-card${asset.fullWidth ? ' full-width' : ''}${activeAsset === asset.name ? ' is-playing' : ''}`}
                onPointerEnter={(e) => assetVideo && e.pointerType !== 'touch' && playCardVideo(asset.name)}
                onPointerLeave={(e) => assetVideo && e.pointerType !== 'touch' && resetCardVideo(asset.name)}
                onFocus={() => assetVideo && playCardVideo(asset.name)}
                onBlur={() => assetVideo && resetCardVideo(asset.name)}
              >
                <img
                  className="asset-bg"
                  src={configuredMediaUrl(displayedHomeMedia[asset.imageKey]) || asset.image}
                  alt={asset.alt}
                  loading="lazy"
                  decoding="async"
                />
                {assetVideo && (
                  <div className="asset-video-shell" aria-hidden="true">
                    <video
                      ref={(video) => {
                        if (video) {
                          videoRefs.current[asset.name] = [
                            ...(videoRefs.current[asset.name] || []).filter((item) => item !== video),
                            video,
                          ];
                        }
                      }}
                      className="asset-video asset-video-backdrop"
                      src={assetVideo}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                    />
                    <video
                      ref={(video) => {
                        if (video) {
                          videoRefs.current[asset.name] = [
                            ...(videoRefs.current[asset.name] || []).filter((item) => item !== video),
                            video,
                          ];
                        }
                      }}
                      className="asset-video asset-video-foreground"
                      src={assetVideo}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                    />
                  </div>
                )}
                <div className="asset-content">
                  <div className="asset-icon">{asset.icon}</div>
                  <div className="asset-name">{asset.name}</div>
                  <div className="asset-desc">{asset.desc}</div>
                  <div className="asset-link">{asset.cta}</div>
                </div>
              </Link>;
            })}
          </div>
        </div>
      </section>

      {/* Opens the active-projects intro as the visitor reaches featured projects. */}
      <div ref={introSentinelRef} className="aip-sentinel" aria-hidden="true" />

      {/* FEATURED PROJECTS SECTION */}
      <section className="projects-section" id="featured-projects">
        <div className="projects-header">
          <h2 className="section-title projects-title">
            Featured <em>Projects</em>
          </h2>
          <div className="projects-header-actions">
            <Link to={ROUTES.PROJECTS} className="view-all">View All Projects →</Link>
            {projects.length > 1 && (
              <div className="project-carousel-controls">
                <button type="button" aria-label="Previous projects" onClick={() => moveProjects(-1)}>←</button>
                <button type="button" aria-label="Next projects" onClick={() => moveProjects(1)}>→</button>
              </div>
            )}
          </div>
        </div>
        {projectsLoading ? (
          <p className="projects-carousel-state" role="status">Loading featured projects...</p>
        ) : projectsError ? (
          <p className="projects-carousel-state" role="alert">{projectsError}</p>
        ) : projects.length === 0 ? (
          <p className="projects-carousel-state">No featured projects available.</p>
        ) : (
          <div className="projects-grid" ref={projectsViewportRef}>
            {[...projects].sort((first, second) => Number(second.id) - Number(first.id)).map((project) => {
              const category = project.category || 'Project';
              const image = previewProjectPhotos[String(project.id)] || project.photos?.[0];
              const projectPath = `${ROUTES.PROJECTS}/${project.id ?? project._id}`;
              return (
                <article className="project-card" key={project.id}>
                  <div className={`project-img ${projectCategoryClasses[category] || 'proj-real-estate'}`}>
                    {image ? (
                      <ProjectPhoto image={image} alt={project.name || 'Project'} />
                    ) : (
                      <ProjectArtwork category={category} />
                    )}
                    <div className="proj-tag">{category}</div>
                  </div>
                  <div className="project-body">
                    <h3 className="project-name">{project.name || 'Untitled project'}</h3>
                    <div className="project-location">📍 {project.city || project.location || 'Location not provided'}</div>
                    <div className="project-returns">
                      <div>
                        <div className="ret-label">Expected ROI</div>
                        <div className="ret-value">{project.expectedROI == null ? '-' : `${project.expectedROI}%`}</div>
                      </div>
                      <div>
                        <div className="ret-label">Tenure</div>
                        <div className="ret-value">
                          {project.tenure == null ? '-' : `${project.tenure} ${Number(project.tenure) === 1 ? 'Year' : 'Yrs'}`}
                        </div>
                      </div>
                    </div>
                    <button className="project-cta" type="button" onClick={() => {
                      setPendingProject({
                        id: project.id,
                        name: project.name,
                        category: project.category,
                        city: project.city,
                        location: project.location,
                        photo: project.photos?.[0] || '',
                        expectedROI: project.expectedROI ?? null,
                        tenure: project.tenure ?? null,
                        currentValue: project.currentValue ?? null,
                        totalUnits: project.totalUnits ?? null,
                      });
                      navigate(ROUTES.BASIC_INFO);
                    }}>
                      Invest Now
                    </button>
                  </div>
                  <Link
                    className="project-card-details-link"
                    to={projectPath}
                    aria-label={`View details for ${project.name || 'this project'}`}
                  >
                    <span className="project-card-link-label">Click to view more details</span>
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {isIntroOpen && hasActiveProjects && (
        <ActiveProjectsIntro onClose={closeIntro} onExplore={handleIntroExplore} />
      )}

      {isSignupStepsOpen && (
        <div className="signup-steps-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setIsSignupStepsOpen(false);
        }}>
          <section className={`signup-steps-dialog${signupPopupMode === 'guide' ? ' is-guide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="signup-steps-title">
            <div className="signup-steps-header">
              <div>
                <p className="signup-steps-eyebrow">{signupPopupMode === 'guide' ? 'INVESTOR SIGN UP' : 'INVESTOR ONBOARDING'}</p>
                <h2 id="signup-steps-title">{signupPopupMode === 'guide' ? 'Start with a featured project' : 'How to get started'}</h2>
              </div>
              <button className="signup-steps-close" type="button" aria-label="Close signup steps" onClick={() => setIsSignupStepsOpen(false)}>
                ×
              </button>
            </div>
            {signupPopupMode === 'guide' ? (
              <>
                <p className="signup-steps-intro">To sign up as an investor, choose a project in <strong>Featured Projects</strong>, then click its <strong>Invest Now</strong> button.</p>
                <ol className="signup-steps-list">
                  <li><span>01</span><div><strong>Choose a project</strong><p>Browse the featured projects and select one you are interested in.</p></div></li>
                  <li><span>02</span><div><strong>Click Invest Now</strong><p>Use the button on that project's card to begin investor signup.</p></div></li>
                  <li><span>03</span><div><strong>Complete registration</strong><p>Follow the steps to enter your details and submit your investor application.</p></div></li>
                </ol>
                <button className="signup-steps-cta" type="button" onClick={() => { setIsSignupStepsOpen(false); document.getElementById('featured-projects')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
                  View Featured Projects
                </button>
              </>
            ) : (
              <>
                <p className="signup-steps-intro">Complete these steps to create your investor account:</p>
                <ol className="signup-steps-list">
                  <li><span>01</span><div><strong>Basic Details</strong><p>Enter your personal and contact information.</p></div></li>
                  <li><span>02</span><div><strong>Address Information</strong><p>Add your residential address.</p></div></li>
                  <li><span>03</span><div><strong>KYC Verification</strong><p>Provide your PAN and Aadhaar details and upload documents.</p></div></li>
                  <li><span>04</span><div><strong>Nominee and Bank Details</strong><p>Add your nominee and payment information.</p></div></li>
                  <li><span>05</span><div><strong>Earning Preference</strong><p>Choose how you would like to receive earnings.</p></div></li>
                </ol>
                <button className="signup-steps-cta" type="button" onClick={() => navigate(ROUTES.BASIC_INFO)}>
                  Start Basic Details
                </button>
              </>
            )}
          </section>
        </div>
      )}
      {/* WHY US SECTION */}
      <section className="why-section">
        <div className="why-inner">
          <div className="why-left">
            <div className="section-eyebrow">
              <div className="section-eyebrow-line"></div>
              <span className="section-eyebrow-text">Why Choose Us</span>
            </div>
            <h2 className="section-title">
              Trust, Transparency <em>& Results</em>
            </h2>
            <p className="why-desc">
              Over a decade of excellence in real estate investment. We combine deep industry expertise with investor-centric approaches to deliver consistent, measurable returns.
            </p>
            <div className="why-pillars">
              <div className="pillar">
                <div className="pillar-num">01</div>
                <div className="pillar-content">
                  <div className="pillar-title">Expert Management</div>
                  <div className="pillar-desc">
                    Seasoned professionals with 25+ years of combined experience.
                  </div>
                </div>
              </div>
              <div className="pillar">
                <div className="pillar-num">02</div>
                <div className="pillar-content">
                  <div className="pillar-title">Transparent Operations</div>
                  <div className="pillar-desc">
                    Real-time portfolio tracking and detailed quarterly reports.
                  </div>
                </div>
              </div>
              <div className="pillar">
                <div className="pillar-num">03</div>
                <div className="pillar-content">
                  <div className="pillar-title">Consistent Returns</div>
                  <div className="pillar-desc">
                    Proven track record with 12-20% annual returns to investors.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="why-right">
            <div className="why-numbers-grid">
              <div className="why-number-card">
                <div className="wn-num">{statDisplay('years', '11+')}</div>
                <div className="wn-label">Years of Excellence</div>
              </div>
              <div className="why-number-card">
                <div className="wn-num">{statDisplay('assets', '₹500Cr+')}</div>
                <div className="wn-label">Assets Managed</div>
              </div>
              <div className="why-number-card">
                <div className="wn-num">{statDisplay('investors', '2500+')}</div>
                <div className="wn-label">Satisfied Investors</div>
              </div>
              <div className="why-number-card">
                <div className="wn-num">{statDisplay('projects', '25+')}</div>
                <div className="wn-label">Active Projects</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT STRIP */}
      <div className="about-strip">
        <div className="about-left-strip">
          <h2 className="about-strip-title">
            Building <em>Tomorrow's</em> Legacy Today
          </h2>
          <p className="about-strip-text">
            Bhoomani Holdings isn't just an investment firm—we're architects of sustainable growth. Through strategic acquisitions, thoughtful development, and investor-first principles, we're creating assets that stand the test of time.
          </p>
          <a href="#" className="btn-dark">Learn Our Story</a>
        </div>
        <div className="about-right-strip">
          <div className={`about-visual${storyVideo ? ' has-video' : ''}`}>
            {storyVideo ? (
              <>
                <video
                  ref={storyVideoRef}
                  className="about-feature-video"
                  src={storyVideo}
                  controls={isStoryVideoPlaying}
                  playsInline
                  preload="metadata"
                  onPlay={() => setIsStoryVideoPlaying(true)}
                  onPause={() => setIsStoryVideoPlaying(false)}
                  onEnded={() => setIsStoryVideoPlaying(false)}
                />
                {!isStoryVideoPlaying && (
                  <button
                    type="button"
                    className="play-btn story-play-btn"
                    aria-label="Play Building Tomorrow's Legacy video"
                    onClick={() => storyVideoRef.current?.play().catch(() => {})}
                  >
                    ▶
                  </button>
                )}
              </>
            ) : (
              <div className="play-btn" aria-hidden="true">▶</div>
            )}
          </div>
        </div>
      </div>

      {/* PRESS SECTION */}
      <FeaturedIn homeMedia={displayedHomeMedia} />

      {/* CTA BANNER */}
      <div className="cta-banner">
        <div className="cta-text">
          <h2 className="cta-title">Ready to Invest?</h2>
          <p className="cta-sub">Start building your wealth with Bhoomani Holdings today</p>
        </div>
        <div className="cta-actions">
          <Link to={ROUTES.PROJECTS} className="btn-dark">Explore Opportunities</Link>
          <button type="button" className="btn-outline-dark" onClick={() => setIsScheduleOpen(true)}>Schedule a Call</button>
        </div>
      </div>
      {isScheduleOpen && <ScheduleCall onClose={() => setIsScheduleOpen(false)} />}
      <Footer />  
    </>
  );
}
