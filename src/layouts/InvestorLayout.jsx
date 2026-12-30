import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../routes/routesPath';
import Sidebar from '../components/Sidebar/Sidebar';
import TopHeader from '../components/topheader/TopHeader';
import { authApi } from '../api/authApi';
import { getInvestorNotifications, getInvestorAccessStatus } from '../services/investorService';
import { RiWallet3Line } from 'react-icons/ri';
import { useInvestmentBasket } from '../hooks/useInvestmentBasket';
import PendingProjectPopup from '../components/PendingProjectPopup/PendingProjectPopup';

const investorMenuItems = [
  { name: "Dashboard", icon: "▦" },
  { name: "My Investments", icon: "▣" },
  { name: "Earnings", icon: "↗" },
  { name: "Wallet", icon: <RiWallet3Line aria-hidden="true" /> },
  { name: "Withdrawals", icon: "↥" },
  { name: "Transactions", icon: "⇄" },
  { name: "Documents", icon: "▤" },
  { name: "Notifications", icon: "♧" },
  { name: "Profile", icon: "♙" },
  { name: "Support", icon: "⊙" },
];

import { getInvestorSectionCounts, markInvestorSectionRead } from "../services/sectionActivityService";

// Elements that show a badge from section activity, keyed by route. Notifications has its own count.
const INVESTOR_SECTION_BY_PATH = {
  [ROUTES.INVESTOR_INVESTMENTS]: "My Investments",
  [ROUTES.EARNINGS]: "Earnings",
  [ROUTES.WALLET]: "Wallet",
  [ROUTES.INVESTOR_WITHDRAWALS]: "Withdrawals",
  [ROUTES.INVESTOR_TRANSACTIONS]: "Transactions",
  [ROUTES.INVESTOR_DOCUMENTS]: "Documents",
  [ROUTES.INVESTOR_PROFILE]: "Profile",
  [ROUTES.INVESTOR_SUPPORT]: "Support",
};

export default function InvestorLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [notificationCount, setNotificationCount] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [accessStatus, setAccessStatus] = useState(null);
  const [accessLoading, setAccessLoading] = useState(true);
  const { items: cartItems } = useInvestmentBasket();
  // Re-render the header when the profile picture changes
  const [, setProfileVersion] = useState(0);
  useEffect(() => {
    const refresh = () => setProfileVersion((version) => version + 1);
    window.addEventListener('investor-profile-updated', refresh);
    return () => window.removeEventListener('investor-profile-updated', refresh);
  }, []);

  let investor = null;
  try {
    investor = JSON.parse(sessionStorage.getItem('investorSession') || 'null');
  } catch {
    investor = null;
  }

  useEffect(() => {
    let active = true;
    const refreshNotificationCount = () => {
      if (!investor?.accessToken) return;
      getInvestorNotifications()
        .then((result) => {
          if (active) setNotificationCount(Number(result.unreadCount) || 0);
        })
        .catch((error) => console.error("Unable to load investor notification count:", error));
    };
    const expireSession = () => navigate(ROUTES.LOGIN, { replace: true });

    refreshNotificationCount();
    const interval = window.setInterval(refreshNotificationCount, 15000);
    window.addEventListener('investor-notifications-updated', refreshNotificationCount);
    window.addEventListener('investor-session-expired', expireSession);
    document.addEventListener("visibilitychange", refreshNotificationCount);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('investor-notifications-updated', refreshNotificationCount);
      window.removeEventListener('investor-session-expired', expireSession);
      document.removeEventListener("visibilitychange", refreshNotificationCount);
    };
  }, [investor?.accessToken, pathname, navigate]);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Badge counts for the investor elements. Opening an element clears its count.
  const [sectionCounts, setSectionCounts] = useState({});
  useEffect(() => {
    const token = investor?.accessToken;
    if (!token) return undefined;
    let active = true;
    const currentSection = INVESTOR_SECTION_BY_PATH[pathname];
    const refreshSectionCounts = async () => {
      try {
        let counts = await getInvestorSectionCounts(token);
        if (currentSection && counts[currentSection] > 0) {
          counts = await markInvestorSectionRead(token, currentSection);
        }
        if (active) setSectionCounts(counts);
      } catch (countError) {
        console.error("Unable to load section counts:", countError);
      }
    };
    refreshSectionCounts();
    const interval = window.setInterval(refreshSectionCounts, 15000);
    window.addEventListener("investor-section-activity-updated", refreshSectionCounts);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("investor-section-activity-updated", refreshSectionCounts);
    };
  }, [investor?.accessToken, pathname]);

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsMobileMenuOpen(false);
    };
    const closeOnDesktop = () => {
      if (window.innerWidth > 600) setIsMobileMenuOpen(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnDesktop);
    };
  }, [isMobileMenuOpen]);

  // Access status: refreshed KYC + whether first payment (holding) is done
  useEffect(() => {
    if (!investor?.accessToken) {
      setAccessLoading(false);
      return undefined;
    }
    let cancelled = false;
    const loadAccess = () => {
      getInvestorAccessStatus()
        .then((result) => {
          if (cancelled) return;
          setAccessStatus(result);
          try {
            const session = JSON.parse(sessionStorage.getItem("investorSession") || "null");
            if (session && result) {
              if (result.kycStatus) session.kycStatus = result.kycStatus;
              session.paymentCompleted = Boolean(result.paymentCompleted);
              sessionStorage.setItem("investorSession", JSON.stringify(session));
            }
          } catch { /* ignore */ }
        })
        .catch((error) => {
          if (!cancelled) console.error("Unable to load investor access status:", error);
        })
        .finally(() => {
          if (!cancelled) setAccessLoading(false);
        });
    };
    loadAccess();
    const onPaid = () => {
      setAccessLoading(true);
      loadAccess();
    };
    window.addEventListener("investor-payment-completed", onPaid);
    return () => {
      cancelled = true;
      window.removeEventListener("investor-payment-completed", onPaid);
    };
  }, [pathname, investor?.accessToken]);

  if (!investor?.accessToken) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  const status = String(investor.kycStatus || 'Not Submitted').trim().toLowerCase();
  const sessionKycApproved = status === 'approved' || status === 'accept';
  const isKycStatusPage = pathname === ROUTES.INVESTOR_KYC_APPROVALS;
  const isPaymentPage = pathname === ROUTES.INVESTOR_PAYMENT;
  const activePageByRoute = {
    [ROUTES.INVESTOR_PROFILE]: "Profile",
    [ROUTES.INVESTOR_INVESTMENTS]: "My Investments",
    [ROUTES.WALLET]: "Wallet",
    [ROUTES.EARNINGS]: "Earnings",
    [ROUTES.INVESTOR_WITHDRAWALS]: "Withdrawals",
    [ROUTES.INVESTOR_TRANSACTIONS]: "Transactions",
    [ROUTES.INVESTOR_DOCUMENTS]: "Documents",
    [ROUTES.INVESTOR_NOTIFICATIONS]: "Notifications",
    [ROUTES.INVESTOR_SUPPORT]: "Support",
  };
  const activePage = activePageByRoute[pathname] || "Dashboard";

  const kycApproved = accessStatus
    ? Boolean(accessStatus.kycApproved)
    : sessionKycApproved;
  const paymentCompleted = accessStatus
    ? Boolean(accessStatus.paymentCompleted)
    : Boolean(investor.paymentCompleted);

  if (accessLoading && !isKycStatusPage && !isPaymentPage) {
    return (
      <div className="investor-layout" style={{ display: "grid", placeItems: "center", minHeight: "40vh" }}>
        <p role="status">Checking account access…</p>
      </div>
    );
  }

  if (!kycApproved && !isKycStatusPage) {
    return <Navigate to={ROUTES.INVESTOR_KYC_APPROVALS} replace />;
  }

  // After KYC approval, only payment gateway until payment is done
  if (kycApproved && !paymentCompleted && !isPaymentPage && !isKycStatusPage) {
    return <Navigate to={ROUTES.INVESTOR_PAYMENT} replace />;
  }

  // Payment page is full-screen (no sidebar)
  if (isPaymentPage) {
    if (!kycApproved) return <Navigate to={ROUTES.INVESTOR_KYC_APPROVALS} replace />;
    return <Outlet />;
  }

  const handleNavigate = (page) => {
    setIsMobileMenuOpen(false);
    const destinations = {
      Dashboard: ROUTES.INVESTOR,
      "My Investments": ROUTES.INVESTOR_INVESTMENTS,
      Earnings: ROUTES.EARNINGS,
      Wallet: ROUTES.WALLET,
      Withdrawals: ROUTES.INVESTOR_WITHDRAWALS,
      Transactions: ROUTES.INVESTOR_TRANSACTIONS,
      Documents: ROUTES.INVESTOR_DOCUMENTS,
      Notifications: ROUTES.INVESTOR_NOTIFICATIONS,
      Profile: ROUTES.INVESTOR_PROFILE,
      Support: ROUTES.INVESTOR_SUPPORT,
    };
    if (destinations[page]) navigate(destinations[page]);
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error("Unable to revoke investor session:", error);
    } finally {
      sessionStorage.removeItem('investorSession');
      navigate(ROUTES.LOGIN, { replace: true });
    }
  };

  const menuItems = kycApproved
    ? investorMenuItems.map((item) => item.name === "Notifications"
      ? { ...item, notification: notificationCount }
      : item)
    : [];

  return (
    <div className="investor-layout">
      <Sidebar
        activePage={activePage}
        menuItems={menuItems}
        brand="Bhoomani Holdings"
        logoTo={ROUTES.INVESTOR}
        isMobileOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
        sectionCounts={sectionCounts}
      />
      <div className="investor-main">
        <TopHeader
          user={investor}
          notificationCount={notificationCount}
          cartCount={cartItems.length}
          onCartClick={() => navigate(ROUTES.INVESTOR_CART)}
          mobileMenuOpen={isMobileMenuOpen}
          onMenuClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
        />
        <Outlet />
      </div>
      <PendingProjectPopup />
    </div>
  );
}
