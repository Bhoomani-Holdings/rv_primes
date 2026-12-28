import { useNavigate } from "react-router-dom";
import { FiBell, FiMessageCircle, FiX } from "react-icons/fi";
import bhoomaniLogo from "../../assets/bhoomani-logo.png";
import { ROUTES } from "../../routes/routesPath";
import "./Sidebar.css";

const adminItems = [
  { name: "Dashboard", icon: "⌂" }, { name: "Projects", icon: "▦" },
  { name: "Units", icon: "▣" }, { name: "Pricing Management", icon: "◇" },
  { name: "Users", icon: "♙" }, { name: "Employees", icon: "♙" },
  { name: "Careers", icon: "▤" }, { name: "KYC Approvals", icon: "✓" },
  { name: "Bank Approvals", icon: "✓" },
  { name: "Transactions", icon: "◇" }, { name: "Reports", icon: "▥" },
  { name: "Settings", icon: "⚙" }, { name: "Configurations", icon: "⌘" },
  { name: "Home Configurations", icon: "▧" }, { name: "Site Statistics", icon: "▲" },
  { name: "Support", icon: <FiMessageCircle aria-hidden="true" /> },
  { name: "Notifications", icon: "♧", notification: 3 }
];

function Sidebar({
  activePage,
  onNavigate,
  onLogout,
  menuItems = adminItems,
  brand = "Bhoomani Holdings",
  logoTo = ROUTES.HOME,
  isMobileOpen = false,
  onClose,
  notificationCount,
  pendingUserCount = 0,
  sectionCounts = {}
}) {
  const navigate = useNavigate();

  const handleBrandClick = () => {
    if (onClose) onClose();
    navigate(logoTo);
  };

  return (
    <>
      {isMobileOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Close navigation menu"
          onClick={onClose}
        />
      )}
      <aside
        id="primary-sidebar"
        className={`sidebar${isMobileOpen ? " sidebar--mobile-open" : ""}`}
        aria-label="Primary navigation"
      >
        <div className="logo">
          <button
            className="logo-brand"
            type="button"
            onClick={handleBrandClick}
            aria-label={`Go to ${brand} dashboard`}
          >
            <img className="logo-image" src={bhoomaniLogo} alt="" />
            <span className="logo-text">{brand}</span>
          </button>
          {onClose && (
            <button
              className="sidebar-close"
              type="button"
              aria-label="Close navigation menu"
              onClick={onClose}
            >
              <FiX aria-hidden="true" />
            </button>
          )}
        </div>
        <nav>
          {menuItems.map((item) => {
            const count = item.name === "Notifications" && notificationCount != null
              ? notificationCount
              : item.name === "Users"
                ? pendingUserCount
                : Object.prototype.hasOwnProperty.call(sectionCounts, item.name)
                  ? sectionCounts[item.name]
                  : item.notification;
            return (
              <button key={item.name} type="button" className={`menu-item ${activePage === item.name ? "active" : ""}`} onClick={() => onNavigate(item.name)}>
                <span className="menu-icon">
                  {item.name === "Notifications" ? <FiBell aria-hidden="true" /> : item.icon}
                </span>
                <span>{item.name}</span>
                {Number(count) > 0 && <span className="notification-count">{count}</span>}
              </button>
            );
          })}
          <button type="button" className="menu-item logout" onClick={onLogout}>
            <span className="menu-icon">↪</span><span>Logout</span>
          </button>
        </nav>
      </aside>
    </>
  );
}

export default Sidebar;
