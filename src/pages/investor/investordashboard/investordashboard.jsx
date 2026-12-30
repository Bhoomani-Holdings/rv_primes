import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiActivity,
  FiArrowDownCircle,
  FiArrowUpRight,
  FiBriefcase,
  FiCalendar,
  FiCheckCircle,
  FiCheck,
  FiCreditCard,
  FiDollarSign,
  FiFileText,
  FiMapPin,
  FiPieChart,
  FiRefreshCw,
  FiShoppingCart,
  FiTrendingUp,
} from 'react-icons/fi';
import {
  getInvestorEarnings,
  getInvestorInvestments,
  getInvestorSellRequests,
  getInvestorTransactions,
  getInvestorWallet,
} from '../../../services/investorService';
import SellUnitsDialog from './SellUnitsDialog';
import { getProjects } from '../../../services/dashboardService';
import { apiAssetUrl } from '../../../config/api';
import { ROUTES } from '../../../routes/routesPath';
import { useInvestmentBasket } from '../../../hooks/useInvestmentBasket';
import realEstateImg from '../../../assets/ecosystem/real-estate.jpg';
import fuelEnergyImg from '../../../assets/ecosystem/fuel-energy.jpg';
import farmlandImg from '../../../assets/ecosystem/farmland.jpg';
import commercialImg from '../../../assets/ecosystem/commercial.jpg';
import './investordashboard.css';

const projectFallbackImages = {
  'Real Estate': realEstateImg,
  Energy: fuelEnergyImg,
  Farmland: farmlandImg,
  Commercial: commercialImg,
};

const getProjectLocation = (project) => {
  const city = typeof project.city === 'string' ? project.city.trim() : '';
  const location = typeof project.location === 'string' ? project.location.trim() : '';
  const address = typeof project.address === 'string' ? project.address.trim() : '';
  return city || location || address;
};

const getProjectImage = (project) => {
  const photo = Array.isArray(project.photos)
    ? project.photos.find((item) => typeof item === 'string' && item.trim())
    : '';
  return (photo && apiAssetUrl(photo)) || projectFallbackImages[project.category] || realEstateImg;
};

const NEW_TRANSACTION_WINDOW_MS = 24 * 60 * 60 * 1000;
const isNewTransaction = (createdAt, now) => {
  const timestamp = new Date(createdAt).getTime();
  return Number.isFinite(timestamp) && timestamp <= now && now - timestamp < NEW_TRANSACTION_WINDOW_MS;
};

function MetricCard({ label, value, note, icon: Icon, tone }) {
  return (
    <article className={`investor-dashboard__metric investor-dashboard__tone-${tone}`}>
      <div className="investor-dashboard__metric-heading">
        <span>{label}</span>
        <Icon aria-hidden="true" />
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function QuickAction({ to, title, description, icon: Icon, tone }) {
  return (
    <Link className={`investor-dashboard__action investor-dashboard__tone-${tone}`} to={to}>
      <span className="investor-dashboard__action-icon"><Icon aria-hidden="true" /></span>
      <span className="investor-dashboard__action-copy">
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <FiArrowUpRight className="investor-dashboard__action-arrow" aria-hidden="true" />
    </Link>
  );
}

function EmptyPanel({ icon: Icon, children }) {
  return (
    <div className="investor-dashboard__empty-panel">
      <span><Icon aria-hidden="true" /></span>
      <p>{children}</p>
    </div>
  );
}

// Holdings are matched to projects by name. Sell is offered only for projects with units (not lease-type).
const sellNameKey = (name) => String(name || '').trim().toLowerCase();
const isSellableProject = (project) =>
  Number(project.totalUnits) > 0 && String(project.projectType || '').trim().toLowerCase() !== 'leasing';

function ProjectCard({ project, ownedUnits = 0, pendingSell = null, onSellRequested }) {
  const [sellOpen, setSellOpen] = useState(false);
  const { items: cartItems, addItem } = useInvestmentBasket();
  const location = getProjectLocation(project);
  const image = getProjectImage(project);
  const projectId = project.id ?? project._id;
  const inCart = cartItems.some((item) => String(item.projectId) === String(projectId));
  const unitPrice = Number(project.totalUnits) > 0 && Number(project.currentValue) > 0
    ? Math.round(Number(project.currentValue) / Number(project.totalUnits))
    : 0;
  const handleAddToCart = () => {
    addItem({
      projectId,
      name: project.name || 'Untitled project',
      category: project.category || '',
      location,
      source: 'dashboard',
      unitKey: 'unit',
      quantity: 1,
      unitPrice,
      amount: unitPrice,
      expectedROI: project.expectedROI ?? null,
      tenure: project.tenure ?? null,
    });
  };
  const details = [
    project.projectType && { label: 'Project type', value: project.projectType },
    project.expectedROI !== undefined && project.expectedROI !== null && {
      label: 'Expected ROI',
      value: `${project.expectedROI}%`,
    },
    project.tenure !== undefined && project.tenure !== null && project.tenure !== '' && {
      label: 'Tenure',
      value: `${project.tenure} ${Number(project.tenure) === 1 ? 'Year' : 'Yrs'}`,
    },
  ].filter(Boolean);

  return (
    <article className="investor-dashboard__project-card">
      <div className="investor-dashboard__project-image">
        <img
          src={image}
          alt={project.name ? `${project.name} project` : 'Project'}
          loading="lazy"
          onError={(event) => {
            const fallback = projectFallbackImages[project.category] || realEstateImg;
            if (event.currentTarget.src !== new URL(fallback, window.location.href).href) {
              event.currentTarget.src = fallback;
            }
          }}
        />
        {projectId !== null && projectId !== undefined && (
          <Link
            className="investor-dashboard__project-info-trigger"
            to={`${ROUTES.INVESTOR_PROJECTS}/${encodeURIComponent(String(projectId))}`}
            aria-label={`Click for more info about ${project.name || 'this project'}`}
          >
            Click for more info
          </Link>
        )}
        {project.category && <span className="investor-dashboard__project-brand">{project.category}</span>}
      </div>
      <div className="investor-dashboard__project-body">
        <div className="investor-dashboard__project-meta">
          {project.status && <span className="investor-dashboard__project-status">{project.status}</span>}
          {(project.id || project._id) && (
            <span className="investor-dashboard__project-id">ID: {project.id || project._id}</span>
          )}
        </div>
        <h3>{project.name || 'Untitled project'}</h3>
        {location && (
          <p className="investor-dashboard__project-location">
            <FiMapPin aria-hidden="true" />
            {location}
          </p>
        )}
        {project.description && (
          <p className="investor-dashboard__project-description">{project.description}</p>
        )}
        {details.length > 0 && (
          <dl className="investor-dashboard__project-details">
            {details.map((detail) => (
              <div key={detail.label}>
                <dt>{detail.label}</dt>
                <dd>{detail.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {projectId !== null && projectId !== undefined && (
          <div className="investor-dashboard__project-actions">
            <button
              type="button"
              className={`investor-dashboard__project-cart${inCart ? ' is-added' : ''}`}
              onClick={inCart ? undefined : handleAddToCart}
              aria-live="polite"
            >
              {inCart ? <FiCheck aria-hidden="true" /> : <FiShoppingCart aria-hidden="true" />}
              {inCart ? 'In cart' : 'Add to cart'}
            </button>
            <Link
              className="investor-dashboard__project-buy"
              to={`${ROUTES.INVESTOR_PAYMENT}?projectId=${encodeURIComponent(projectId)}`}
            >
              Buy Now
              <FiArrowUpRight aria-hidden="true" />
            </Link>
            {ownedUnits > 0 && isSellableProject(project) && (
              pendingSell ? (
                <button type="button" className="investor-dashboard__project-sell" disabled>
                  Sell requested
                </button>
              ) : (
                <button type="button" className="investor-dashboard__project-sell" onClick={() => setSellOpen(true)}>
                  Sell
                </button>
              )
            )}
          </div>
        )}
        {sellOpen && (
          <SellUnitsDialog
            project={project}
            projectId={projectId}
            owned={ownedUnits}
            unitPrice={unitPrice}
            onClose={() => setSellOpen(false)}
            onSubmitted={(request) => {
              setSellOpen(false);
              onSellRequested?.(request);
            }}
          />
        )}
      </div>
    </article>
  );
}

export default function InvestorDashboard({ projectOnly = false }) {
  const [investor, setInvestor] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedTransactionId, setSelectedTransactionId] = useState('');
  const [transactionNow, setTransactionNow] = useState(() => Date.now());
  // Units the investor holds per project (by name), and their sell requests.
  const [holdingUnits, setHoldingUnits] = useState({});
  const [sellRequests, setSellRequests] = useState([]);

  useEffect(() => {
    const interval = window.setInterval(() => setTransactionNow(Date.now()), 60000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!investor?.accessToken) return undefined;
    let cancelled = false;
    Promise.all([getInvestorInvestments(), getInvestorSellRequests()])
      .then(([investments, sellResult]) => {
        if (cancelled) return;
        const units = {};
        (investments.holdings || []).forEach((holding) => {
          const key = sellNameKey(holding.projectName);
          units[key] = (units[key] || 0) + Number(holding.units || 0);
        });
        setHoldingUnits(units);
        setSellRequests(sellResult.requests || []);
      })
      .catch((error) => console.error('Unable to load holdings for selling:', error));
    return () => { cancelled = true; };
  }, [investor?.accessToken]);

  useEffect(() => {
    try {
      setInvestor(JSON.parse(sessionStorage.getItem('investorSession') || 'null'));
    } catch (error) {
      console.error('Unable to read investor session:', error);
      setInvestor(null);
    }
  }, []);

  const [account, setAccount] = useState(null);
  const [accountError, setAccountError] = useState('');

  useEffect(() => {
    if (projectOnly) return undefined;
    let cancelled = false;
    const load = () => Promise.all([
      getInvestorInvestments(), getInvestorWallet(), getInvestorEarnings(), getInvestorTransactions(),
    ])
      .then(([investments, wallet, earnings, transactions]) => {
        if (cancelled) return;
        setAccount({ investments, wallet, earnings, transactions });
        setAccountError('');
      })
      .catch((error) => {
        if (!cancelled) setAccountError(error.message);
      });
    load();
    const timer = window.setInterval(load, 10000);
    window.addEventListener('focus', load);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [projectOnly]);

  useEffect(() => {
    let cancelled = false;
    setLoadingProjects(true);
    setProjectsError('');

    getProjects()
      .then((response) => {
        if (!Array.isArray(response)) {
          throw new Error('The server returned an invalid projects response.');
        }
        if (!cancelled) setProjects(response);
      })
      .catch((error) => {
        if (!cancelled) setProjectsError(error.message || 'Unable to load projects.');
      })
      .finally(() => {
        if (!cancelled) setLoadingProjects(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const fullName = typeof investor?.fullName === 'string' ? investor.fullName.trim() : '';
  const firstName = fullName ? fullName.split(/\s+/)[0] : '';
  const investorId = investor?.investorId || investor?.id;
  const kycStatus = typeof investor?.kycStatus === 'string' ? investor.kycStatus.trim() : '';
  const money = (value) => (value === undefined ? undefined : `₹${Number(value || 0).toLocaleString('en-IN')}`);
  const day = (value) => (value ? new Date(value).toLocaleDateString('en-IN') : '—');
  const invested = account?.investments.summary;
  const wallet = account?.wallet.summary;
  const earned = account?.earnings.summary;
  const note = account ? 'Your account' : accountError ? 'Unable to load' : 'Loading…';
  const holdings = (account?.investments.holdings || []).slice(0, 5);
  const latestEarnings = (account?.earnings.entries || []).slice(0, 4);
  const latestTransactions = (account?.transactions.entries || []).slice(0, 4);
  const entryList = (entries, selectableTransactions = false) => (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {entries.map((entry) => (
        <li
          key={entry._id}
          className={selectableTransactions
            ? entry._id === selectedTransactionId
              ? 'investor-dashboard__transaction-row--selected'
              : isNewTransaction(entry.createdAt, transactionNow)
                ? 'investor-dashboard__transaction-row--new'
                : 'investor-dashboard__transaction-row--old'
            : ''}
          role={selectableTransactions ? 'button' : undefined}
          tabIndex={selectableTransactions ? 0 : undefined}
          aria-selected={selectableTransactions ? entry._id === selectedTransactionId : undefined}
          onClick={selectableTransactions ? () => setSelectedTransactionId(entry._id) : undefined}
          onKeyDown={selectableTransactions ? (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              setSelectedTransactionId(entry._id);
            }
          } : undefined}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            padding: selectableTransactions ? '10px' : '10px 0',
            borderBottom: selectableTransactions ? 0 : '1px solid #e8ecf2'
          }}
        >
          <span>{entry.projectName || entry.type}<br /><small>{entry.type}, {day(entry.createdAt)}</small></span>
          <span style={{ textAlign: 'right', marginLeft: 'auto' }}><strong>{money(entry.amount)}</strong><br /><small>{entry.status}</small></span>
        </li>
      ))}
    </ul>
  );
  const metrics = [
    { label: 'Total Investment', value: money(invested?.totalInvested), note, icon: FiDollarSign, tone: 'blue' },
    { label: 'Portfolio Value', value: money(invested?.currentPortfolioValue), note, icon: FiBriefcase, tone: 'purple' },
    { label: 'Appreciation', value: money(invested?.appreciationProfit), note, icon: FiTrendingUp, tone: 'green' },
    { label: 'Earnings Received', value: money(earned?.received), note, icon: FiActivity, tone: 'green' },
    { label: 'Pending Earnings', value: money(earned?.pending), note, icon: FiCalendar, tone: 'orange' },
    { label: 'Wallet Balance', value: money(wallet?.availableBalance), note, icon: FiCreditCard, tone: 'blue' },
    { label: 'Total Withdrawn', value: money(wallet?.totalWithdrawn), note, icon: FiArrowDownCircle, tone: 'purple' },
    {
      label: 'Projects Listed',
      value: loadingProjects ? '…' : projects.length,
      note: 'All platform projects',
      icon: FiPieChart,
      tone: 'orange',
    },
  ];
  const sortedProjects = [...projects].sort((first, second) => Number(second.id) - Number(first.id));
  const displayedProjects = projectOnly ? sortedProjects : sortedProjects.slice(0, 3);

  const projectSection = (
    <>
      <div className="investor-dashboard__section-heading">
        <div>
          <p className="investor-dashboard__eyebrow">Explore opportunities</p>
          <h2>Project updates</h2>
          <p>Browse featured projects currently listed on the platform.</p>
        </div>
        {!projectOnly && (
          <Link className="investor-dashboard__text-action" to={ROUTES.INVESTOR_PROJECTS}>
            View all projects
            <FiArrowUpRight aria-hidden="true" />
          </Link>
        )}
      </div>

      {loadingProjects ? (
        <div className="investor-dashboard__message" role="status">Loading projects…</div>
      ) : projectsError ? (
        <div className="investor-dashboard__message investor-dashboard__message--error" role="alert">
          <p>{projectsError}</p>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
            <FiRefreshCw aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : projects.length === 0 ? (
        <div className="investor-dashboard__message">There are no projects to display.</div>
      ) : (
        <div className="investor-dashboard__project-grid">
          {displayedProjects.map((project, index) => (
            <ProjectCard
              key={project.id || project._id || `${project.name}-${index}`}
              project={project}
              ownedUnits={holdingUnits[sellNameKey(project.name)] || 0}
              pendingSell={sellRequests.find((request) =>
                String(request.projectId) === String(project.id ?? project._id) && request.status === 'Pending') || null}
              onSellRequested={(request) => setSellRequests((current) => [request, ...current])}
            />
          ))}
        </div>
      )}
    </>
  );

  if (projectOnly) {
    return (
      <main className="investor-dashboard investor-dashboard--projects-only">
        <div className="investor-dashboard__page-stack">
          <section className="investor-dashboard__project-section" id="project-investments">
            {projectSection}
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="investor-dashboard">
      <div className="investor-dashboard__page-stack">
        <section className="investor-dashboard__hero">
          <div className="investor-dashboard__hero-copy">
            <p className="investor-dashboard__eyebrow">Investor portal</p>
            <h1>{firstName ? `Welcome back, ${firstName}` : 'Investor dashboard'}</h1>
            <p>
              Your investor overview and the projects currently listed on the platform.
            </p>
            <div className="investor-dashboard__hero-meta">
              {kycStatus && (
                <span>
                  <FiCheckCircle aria-hidden="true" />
                  KYC status: {kycStatus}
                </span>
              )}
              {investorId !== undefined && investorId !== null && investorId !== '' && (
                <span>Investor ID: {investorId}</span>
              )}
            </div>
          </div>
          <div className="investor-dashboard__hero-art" aria-hidden="true">
            <span className="investor-dashboard__hero-sun" />
            <span className="investor-dashboard__hero-building investor-dashboard__hero-building--back" />
            <span className="investor-dashboard__hero-building investor-dashboard__hero-building--front" />
            <span className="investor-dashboard__hero-ground" />
          </div>
        </section>

        {accountError && (
          <div className="investor-dashboard__message investor-dashboard__message--error" role="alert">
            <p>{accountError}</p>
          </div>
        )}

        <section className="investor-dashboard__stats" aria-label="Investor summary">
          {metrics.map((metric) => (
            <MetricCard
              key={metric.label}
              {...metric}
              value={metric.value ?? '—'}
            />
          ))}
        </section>

        <section className="investor-dashboard__quick-actions" aria-label="Quick links">
          <QuickAction
            to={ROUTES.WALLET}
            title="Wallet"
            description="Review your wallet page"
            icon={FiCreditCard}
            tone="blue"
          />
          <QuickAction
            to={ROUTES.EARNINGS}
            title="Earnings"
            description="Open earnings"
            icon={FiDollarSign}
            tone="purple"
          />
          <QuickAction
            to={ROUTES.INVESTOR_PROJECTS}
            title="Projects"
            description="Explore listed projects"
            icon={FiBriefcase}
            tone="green"
          />
          <QuickAction
            to={ROUTES.INVESTOR_PROFILE}
            title="Profile"
            description="Review profile information"
            icon={FiFileText}
            tone="orange"
          />
        </section>

        <div className="investor-dashboard__chart-row">
          <section className="investor-dashboard__panel">
            <div className="investor-dashboard__panel-heading">
              <h2>Investment Overview</h2>
            </div>
            <EmptyPanel icon={FiTrendingUp}>
              Investment history is not available.
            </EmptyPanel>
          </section>
          <section className="investor-dashboard__panel">
            <div className="investor-dashboard__panel-heading">
              <h2>Portfolio Distribution</h2>
            </div>
            <EmptyPanel icon={FiPieChart}>
              Personal holdings data is not available.
            </EmptyPanel>
          </section>
        </div>

        <div className="investor-dashboard__activity-row">
          <section className="investor-dashboard__panel">
            <div className="investor-dashboard__panel-heading">
              <h2>Earnings Trend</h2>
            </div>
            <EmptyPanel icon={FiActivity}>
              Earnings history is not available.
            </EmptyPanel>
          </section>
          <section className="investor-dashboard__panel">
            <div className="investor-dashboard__panel-heading">
              <h2>Latest Earnings</h2>
              <Link to={ROUTES.EARNINGS}>View all</Link>
            </div>
            {latestEarnings.length ? entryList(latestEarnings) : (
              <EmptyPanel icon={FiDollarSign}>
                {account ? 'No earnings yet.' : note}
              </EmptyPanel>
            )}
          </section>
          <section className="investor-dashboard__panel">
            <div className="investor-dashboard__panel-heading">
              <h2>Recent Transactions</h2>
              <Link to={ROUTES.WALLET}>View all</Link>
            </div>
            {latestTransactions.length ? entryList(latestTransactions, true) : (
              <EmptyPanel icon={FiRefreshCw}>
                {account ? 'No transactions yet.' : note}
              </EmptyPanel>
            )}
          </section>
        </div>

        <section className="investor-dashboard__panel investor-dashboard__investments">
          <div className="investor-dashboard__panel-heading">
            <h2>Recent Investments</h2>
            <Link to={ROUTES.INVESTOR_INVESTMENTS}>View all</Link>
          </div>
          <div className="investor-dashboard__table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Unit</th>
                  <th>Type</th>
                  <th>Purchase date</th>
                  <th>Units</th>
                  <th>Invested</th>
                  <th>Current value</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {holdings.map((holding) => (
                  <tr key={holding._id}>
                    <td>{holding.projectName}</td>
                    <td>{holding.unit}</td>
                    <td>{projects.find((project) => project.name === holding.projectName)?.category || '—'}</td>
                    <td>{day(holding.purchasedAt)}</td>
                    <td>{holding.units}</td>
                    <td>{money(holding.investedAmount)}</td>
                    <td>{money(holding.currentValue)}</td>
                    <td>{holding.status}</td>
                  </tr>
                ))}
                {!holdings.length && (
                  <tr>
                    <td colSpan="8">{account ? 'No investments yet.' : note}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="investor-dashboard__project-section" id="project-investments">
          {projectSection}
        </section>
      </div>
    </main>
  );
}
