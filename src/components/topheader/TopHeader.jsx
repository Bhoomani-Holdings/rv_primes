import { useEffect, useState } from "react";
import { FiBell, FiMenu, FiShoppingCart, FiX } from "react-icons/fi";
import UniversalSearch from "../UniversalSearch/UniversalSearch";
import { apiAssetUrl } from "../../config/api";
import getInitials from "../../utils/getInitials";
import "./TopHeader.css";

function TopHeader({ user, role = "admin", notificationCount = 0, cartCount = 0, mobileMenuOpen = false, onMenuClick, onNotificationsClick, onCartClick }) {
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("adminProfile") || "{}");
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const updateProfile = () => {
      try {
        setProfile(JSON.parse(localStorage.getItem("adminProfile") || "{}"));
      } catch {
        setProfile({});
      }
    };
    window.addEventListener("adminProfileUpdated", updateProfile);
    return () => window.removeEventListener("adminProfileUpdated", updateProfile);
  }, []);

  const name = user?.fullName || user?.name || profile.name || "Admin User";
  const initials = getInitials(name);
  const profilePicture = user?.profilePicture;

  return (
    <header className="header">
      <div className="header-brand">
        {onMenuClick && (
          <button
            className="mobile-menu-toggle"
            type="button"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="primary-sidebar"
            onClick={onMenuClick}
          >
            {mobileMenuOpen ? <FiX aria-hidden="true" /> : <FiMenu aria-hidden="true" />}
          </button>
        )}
        <div className="mobile-title">Bhoomani Holdings</div>
      </div>

      <UniversalSearch role={role} />

      <div className="header-right">
        <span className="welcome">
          Welcome, {name}
        </span>

        <div className="user-avatar">
          {profilePicture ? <img src={apiAssetUrl(profilePicture)} alt={`${name}'s profile`} /> : initials}
        </div>

        {onCartClick && (
          <button
            className="bell cart-button"
            type="button"
            onClick={onCartClick}
            aria-label={cartCount > 0 ? `Cart, ${cartCount} ${cartCount === 1 ? "property" : "properties"}` : "Cart"}
          >
            <FiShoppingCart aria-hidden="true" />
            {cartCount > 0 && <span className="bell-count cart-count" aria-hidden="true">{cartCount > 99 ? "99+" : cartCount}</span>}
          </button>
        )}

        <button
          className="bell"
          type="button"
          onClick={onNotificationsClick}
          disabled={!onNotificationsClick}
          aria-label={notificationCount > 0 ? `Notifications, ${notificationCount} unread` : "Notifications"}
        >
          <FiBell aria-hidden="true" />
          {notificationCount > 0 && <span className="bell-count" aria-hidden="true">{notificationCount > 99 ? "99+" : notificationCount}</span>}
        </button>
      </div>
    </header>
  );
}

export default TopHeader;
