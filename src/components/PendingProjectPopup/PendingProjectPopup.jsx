import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiShoppingCart, FiX } from 'react-icons/fi';
import { ROUTES } from '../../routes/routesPath';
import { apiAssetUrl } from '../../config/api';
import { formatExpectedROI } from '../../utils/formatExpectedROI';
import { clearPopupProject, getPopupProject } from '../../utils/pendingInvestProject';
import './PendingProjectPopup.css';

// Shown once on the investor dashboard after login when the investor had clicked
// "Invest Now" on a project: "You are looking to purchase <project>".
export default function PendingProjectPopup() {
  const navigate = useNavigate();
  const [project, setProject] = useState(() => getPopupProject());

  const close = () => {
    clearPopupProject();
    setProject(null);
  };

  useEffect(() => {
    if (!project) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [project]);

  if (!project) return null;

  const image = project.photo ? apiAssetUrl(project.photo) : '';
  const place = project.city || project.location;

  return (
    <div className="ppp-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section className="ppp-dialog" role="dialog" aria-modal="true" aria-labelledby="ppp-title">
        <button className="ppp-close" type="button" aria-label="Close" onClick={close}><FiX aria-hidden="true" /></button>
        {image && <img className="ppp-image" src={image} alt={project.name || 'Project'} onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
        <div className="ppp-body">
          <p className="ppp-eyebrow">Added to your cart</p>
          <h2 id="ppp-title">You are looking to purchase this project</h2>
          <h3 className="ppp-name">{project.name || 'Untitled project'}</h3>
          <p className="ppp-meta">
            {[project.category, place].filter(Boolean).join(' • ')}
          </p>
          <div className="ppp-stats">
            <div><span>Expected ROI</span><strong>{project.expectedROI == null ? '-' : `${formatExpectedROI(project.expectedROI)}%`}</strong></div>
            <div><span>Tenure</span><strong>{project.tenure == null ? '-' : `${project.tenure} ${Number(project.tenure) === 1 ? 'Year' : 'Yrs'}`}</strong></div>
          </div>
          <div className="ppp-actions">
            <button type="button" className="ppp-primary" onClick={() => { close(); navigate(ROUTES.INVESTOR_CART); }}>
              <FiShoppingCart aria-hidden="true" /> View Cart
            </button>
            <button type="button" className="ppp-secondary" onClick={close}>Continue browsing</button>
          </div>
        </div>
      </section>
    </div>
  );
}
