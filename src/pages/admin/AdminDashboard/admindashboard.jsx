import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { getDashboardData } from "../../../services/dashboardService";
import { getUsers } from "../../../services/userService";
import { getAdminSectionCounts, markAdminSectionRead } from "../../../services/sectionActivityService";
import { markStaffNotificationRead } from "../../../services/staffNotificationService";

// Elements that show a badge from section activity (Users and Notifications have their own counts).
const ADMIN_TRACKED_SECTIONS = [
  "Projects", "Units", "Pricing Management", "Employees", "Careers", "KYC Approvals",
  "Bank Approvals", "Transactions", "Reports", "Support", "Settings", "Configurations",
  "Home Configurations", "Site Statistics",
];
import { endStaffSession, getStaffSession, getStaffSupportRequests } from "../../../services/staffSupportService";

import { ROUTES } from "../../../routes/routesPath";
import Sidebar from "../../../components/Sidebar/Sidebar";
import Header from "../../../components/topheader/TopHeader";
import StatCard from "../../../components/StatCard/StatCard";
import ProjectOverview from "../../../components/ProjectOverview/ProjectOverview";
import SalesOverview from "../../../components/SalesOverview/SalesOverview";
import KycApprovals from "../../../components/KycApprovals/KycApprovals";
import RecentTransactions from "../../../components/RecentTransactions/RecentTransactions";
import RevenueOverview from "../../../components/RevenueOverview/RevenueOverview";
import QuickActions from "../../../components/QuickActions/QuickActions";
import ProjectsPage from "../Projects/Projects";
import ProjectManagementPage from "../ProjectManagement/ProjectManagement";
import UsersPage from "../Users/Users";
import EmployeesPage from "../Employees/Employees";
import KycReviewPage from "../KycReview/KycReview";
import KycInvestorDetailsPage from "../KycReview/KycInvestorDetails";
import UserDetailsPage from "../Users/UserDetails";
import AddCustomerPage from "../Users/AddCustomer/AddCustomer";
import CareersPage from "../Careers/Careers";
import CareerApplicantsPage from "../Careers/CareerApplicants";
import AdminSettingsPage from "../Settings/AdminSettings";
import AdminConfigurationsPage from "../Configurations/AdminConfigurations";
import AdminHomeConfigurationsPage from "../HomeConfigurations/AdminHomeConfigurations";
import InvestorSupportRequests from "../Support/InvestorSupportRequests";
import StaffNotifications from "../../../components/StaffNotifications/StaffNotifications";
import useStaffNotifications from "../../../hooks/useStaffNotifications";

import AdminTransactions from "../Transactions/AdminTransactions";
import "./admindashboard.css";

const readAdminSession = () => {
  try {
    return JSON.parse(sessionStorage.getItem("adminSession") || "null");
  } catch {
    return null;
  }
};

function AdminDashboard({ initialPage = "Dashboard" }) {
  const navigate = useNavigate();
  const { userId, employeeId } = useParams();
  const [adminSession, setAdminSession] = useState(readAdminSession);
  const staffNotifications = useStaffNotifications(adminSession);
  const isAuthenticatedAdmin = adminSession?.userRole === "admin" && Boolean(adminSession.accessToken);
  const [adminAuthStatus, setAdminAuthStatus] = useState(() => isAuthenticatedAdmin ? "checking" : "unauthenticated");
  const [activePage, setActivePage] = useState(initialPage);
  const dashboardDataPages = ["Dashboard", "Site Statistics", "Units", "Pricing Management"];
  const skipDashboardLoad = !dashboardDataPages.includes(activePage);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(!skipDashboardLoad);
  const [error, setError] = useState("");
  const [dashboardReloadKey, setDashboardReloadKey] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [pendingUserCount, setPendingUserCount] = useState(0);
  const [notificationNavigationError, setNotificationNavigationError] = useState("");

  useEffect(() => {
    setActivePage(initialPage);
  }, [initialPage]);

  useEffect(() => {
    if (!isAuthenticatedAdmin) return undefined;
    let active = true;
    getStaffSession(adminSession.accessToken)
      .then(({ userRole }) => {
        if (!active) return;
        if (userRole !== "admin") {
          sessionStorage.removeItem("adminSession");
          setAdminSession(null);
          setAdminAuthStatus("unauthenticated");
          return;
        }
        setAdminAuthStatus("authenticated");
      })
      .catch((sessionError) => {
        if (!active) return;
        console.error("Unable to verify admin session:", sessionError);
        sessionStorage.removeItem("adminSession");
        setAdminSession(null);
        setAdminAuthStatus("unauthenticated");
      });
    return () => { active = false; };
  }, [adminSession, isAuthenticatedAdmin]);

  const resolveStaffNotificationLink = async (notification) => {
    const { title, message = "", link = "" } = notification;
    const projectLink = link.match(/^\/admin\/projects\/([^/?]+)$/);
    if (title === "New project added" && !projectLink) {
      const projectName = message.match(/^(.+) has been added\.$/)?.[1];
      if (projectName) {
        const data = await getDashboardData();
        const project = data.projects?.find((item) => item.name === projectName);
        if (project) return `${ROUTES.ADMIN_PROJECTS}/${project.id ?? project._id}`;
      }
    } else if (projectLink) {
      return link;
    }

    if (title === "Investor completed KYC details") {
      if (/^\/admin\/kyc-approvals\/[^/?]+$/.test(link)) return link;
      const investorName = message.match(/^(.+) filled KYC details\.$/)?.[1];
      const users = await getUsers();
      const user = users.find((item) => item.fullName === investorName);
      if (user) return `${ROUTES.ADMIN_KYC_APPROVALS}/${user.id}`;
    }

    if (title === "New Investor submitted basic details") {
      if (/^\/admin\/users\/[^/?]+$/.test(link)) return link;
      const oldKycLink = link.match(/^\/admin\/kyc-approvals\/([^/?]+)$/);
      if (oldKycLink) return `${ROUTES.ADMIN_USERS}/${oldKycLink[1]}`;

      const orderedBasicNotifications = staffNotifications.notifications
        .filter((item) => item.title === title)
        .sort((first, second) => new Date(first.createdAt) - new Date(second.createdAt));
      const basicIndex = orderedBasicNotifications.findIndex((item) => item._id === notification._id);
      const notificationTime = new Date(notification.createdAt).getTime();
      const nextBasicTime = orderedBasicNotifications[basicIndex + 1]
        ? new Date(orderedBasicNotifications[basicIndex + 1].createdAt).getTime()
        : Infinity;
      const matchWindowEnd = Math.min(nextBasicTime, notificationTime + 24 * 60 * 60 * 1000);
      const relatedKycNotification = staffNotifications.notifications
        .filter((item) => item.title === "Investor completed KYC details")
        .filter((item) => {
          const createdAt = new Date(item.createdAt).getTime();
          return createdAt >= notificationTime && createdAt < matchWindowEnd;
        })
        .sort((first, second) => new Date(first.createdAt) - new Date(second.createdAt))[0];
      const investorName = relatedKycNotification?.message.match(/^(.+) filled KYC details\.$/)?.[1];
      if (investorName) {
        const users = await getUsers();
        const user = users.find((item) => item.fullName === investorName);
        if (user) return `${ROUTES.ADMIN_USERS}/${user.id}`;
      }
    }

    if (title === "Investor requested a call") {
      if (/^\/admin\/support\?requestId=[^&]+$/.test(link)) return link;
      const callSubject = message.match(/ asked for a call: (.+)$/)?.[1];
      if (callSubject) {
        const { requests } = await getStaffSupportRequests(adminSession.accessToken);
        const digitsInMessage = message.replace(/\D/g, "");
        const matches = (requests || []).filter((request) =>
          request.type === "call" &&
          request.subject === callSubject &&
          message.includes(request.investor?.fullName || "") &&
          (!request.investor?.mobileNumber ||
            digitsInMessage.includes(request.investor.mobileNumber.replace(/\D/g, "")))
        );
        matches.sort((first, second) =>
          Math.abs(new Date(first.submittedAt).getTime() - new Date(notification.createdAt).getTime()) -
          Math.abs(new Date(second.submittedAt).getTime() - new Date(notification.createdAt).getTime())
        );
        if (matches[0]) {
          return `${ROUTES.ADMIN_SUPPORT}?requestId=${encodeURIComponent(matches[0].id)}`;
        }
      }
    }

    if ([
      "New project added",
      "New Investor submitted basic details",
      "Investor completed KYC details",
      "Investor requested a call"
    ].includes(title)) return "";
    return link;
  };

  // Opening a notification marks it read and goes to the page it refers to.
  const openStaffNotification = async (notification) => {
    setNotificationNavigationError("");
    try {
      if (!notification.readAt) await markStaffNotificationRead(adminSession.accessToken, notification._id);
    } catch (openError) {
      console.error("Unable to mark notification as read:", openError);
    }
    window.dispatchEvent(new Event("staff-notifications-updated"));
    window.dispatchEvent(new Event("section-activity-updated"));
    try {
      const link = await resolveStaffNotificationLink(notification);
      if (link) {
        navigate(link);
      } else {
        setNotificationNavigationError(
          "This older notification does not identify its investor or request. Open KYC Approvals or Support to select the record."
        );
      }
    } catch (openError) {
      console.error("Unable to resolve notification destination:", openError);
      setNotificationNavigationError(openError.message || "Unable to open the related record.");
    }
  };

  const [sectionCounts, setSectionCounts] = useState({});

  // Badge counts for the admin elements. Opening an element clears its count.
  useEffect(() => {
    if (adminAuthStatus !== "authenticated" || !adminSession?.accessToken) return undefined;
    let active = true;
    const token = adminSession.accessToken;
    const refreshSectionCounts = async () => {
      try {
        let counts = await getAdminSectionCounts(token);
        if (ADMIN_TRACKED_SECTIONS.includes(activePage) && counts[activePage] > 0) {
          counts = await markAdminSectionRead(token, activePage);
        }
        if (active) setSectionCounts(counts);
      } catch (countError) {
        console.error("Unable to refresh section counts:", countError);
      }
    };
    refreshSectionCounts();
    const interval = window.setInterval(refreshSectionCounts, 15000);
    window.addEventListener("section-activity-updated", refreshSectionCounts);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("section-activity-updated", refreshSectionCounts);
    };
  }, [adminAuthStatus, adminSession?.accessToken, activePage]);

  useEffect(() => {
    if (adminAuthStatus !== "authenticated") return undefined;
    let active = true;
    const refreshPendingUsers = async () => {
      try {
        const users = await getUsers();
        if (!active) return;
        const count = users.filter((user) =>
          (user.approvalStatus || "Pending for Approval") === "Pending for Approval" &&
          !user.basicDetailsViewedAt
        ).length;
        setPendingUserCount(count);
      } catch (countError) {
        console.error("Unable to refresh pending user count:", countError);
      }
    };
    refreshPendingUsers();
    const interval = window.setInterval(refreshPendingUsers, 15000);
    window.addEventListener("pending-user-count-updated", refreshPendingUsers);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("pending-user-count-updated", refreshPendingUsers);
    };
  }, [adminAuthStatus]);

  useEffect(() => {
    if (adminAuthStatus !== "authenticated") return undefined;
    if (skipDashboardLoad) {
      setLoading(false);
      setError("");
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError("");
    const loadDashboard = async () => {
      try {
        const data = await getDashboardData();
        if (!cancelled) setDashboard(data);
      } catch (dashboardError) {
        if (!cancelled) {
          console.error("Unable to load dashboard:", dashboardError);
          const detail = dashboardError instanceof Error && dashboardError.message
            ? dashboardError.message
            : "The server did not return dashboard data.";
          setError(`Unable to load dashboard. ${detail}`);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [adminAuthStatus, dashboardReloadKey, skipDashboardLoad]);

  const handleLogout = async () => {
    try {
      if (adminSession?.accessToken) await endStaffSession(adminSession.accessToken);
    } catch (logoutError) {
      console.error("Unable to revoke admin session:", logoutError);
    } finally {
      sessionStorage.removeItem("adminSession");
      setAdminSession(null);
      setAdminAuthStatus("unauthenticated");
      navigate(ROUTES.HOME, { replace: true });
    }
  };

  if (adminAuthStatus === "checking") return <div className="loading">Verifying admin session...</div>;
  if (adminAuthStatus !== "authenticated") return <Navigate to={ROUTES.EMPLOYEE_LOGIN} replace />;

  if (loading && !skipDashboardLoad) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error && !skipDashboardLoad) {
    return (
      <div className="error" role="alert">
        <p>{error}</p>
        <button
          type="button"
          onClick={() => {
            setError("");
            setLoading(true);
            setDashboardReloadKey((key) => key + 1);
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!skipDashboardLoad && !dashboard) {
    return <div className="loading">Loading dashboard...</div>;
  }

  const handleProjectCreated = ({ project, totalProjects, totalUnits }) => {
    setDashboard((current) => current && ({
      ...current,
      projects: [...(current?.projects || []), project],
      stats: { ...(current?.stats || {}), totalProjects, totalUnits }
    }));
  };

  const handleProjectUpdated = ({ project, stats }) => {
    setDashboard((current) => current && ({
      ...current,
      projects: (current?.projects || []).map((item) => item.id === project.id ? project : item),
      stats: { ...(current?.stats || {}), ...stats }
    }));
  };

  return (
    <div className="admin-layout">

      <Sidebar
        notificationCount={staffNotifications.unreadCount}
        pendingUserCount={pendingUserCount}
        sectionCounts={sectionCounts}
        activePage={activePage === "User Details" || activePage === "Add User" ? "Users" : activePage === "KYC Investor Details" ? "KYC Approvals" : activePage === "Add Employee" || activePage === "Employee Details" ? "Employees" : activePage}
        onLogout={handleLogout}
        isMobileOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        onNavigate={(page) => {
          setIsMobileMenuOpen(false);
          if (["Dashboard", "Projects", "Units", "Pricing Management", "Users", "Employees", "Careers", "KYC Approvals", "Bank Approvals", "Transactions", "Settings", "Configurations", "Home Configurations", "Support", "Notifications"].includes(page)) {
            setActivePage(page);
            if (page === "Dashboard") navigate(ROUTES.ADMIN_DASHBOARD);
            if (page === "Projects") navigate(ROUTES.ADMIN_PROJECTS);
            if (page === "Units") navigate(ROUTES.ADMIN_UNITS);
            if (page === "Users") navigate(ROUTES.ADMIN_USERS);
            if (page === "Employees") navigate(ROUTES.ADMIN_EMPLOYEES);
            if (page === "Careers") navigate(ROUTES.ADMIN_CAREERS);
            if (page === "KYC Approvals") navigate(ROUTES.ADMIN_KYC_APPROVALS);
            if (page === "Bank Approvals") navigate("/admin/bank-approvals");
            if (page === "Transactions") navigate(ROUTES.ADMIN_TRANSACTIONS);
            if (page === "Settings") navigate(ROUTES.ADMIN_SETTINGS);
            if (page === "Configurations") navigate(ROUTES.ADMIN_CONFIGURATIONS);
            if (page === "Home Configurations") navigate(ROUTES.ADMIN_HOME_CONFIGURATIONS);
            if (page === "Site Statistics") navigate(ROUTES.ADMIN_SITE_STATISTICS);
            if (page === "Support") navigate(ROUTES.ADMIN_SUPPORT);
            if (page === "Notifications") navigate(ROUTES.ADMIN_NOTIFICATIONS);
          }
        }}
      />

      <main className="main-content">

        <Header
          user={adminSession}
          notificationCount={staffNotifications.unreadCount}
          mobileMenuOpen={isMobileMenuOpen}
          onMenuClick={() => setIsMobileMenuOpen((open) => !open)}
          onNotificationsClick={() => navigate(ROUTES.ADMIN_NOTIFICATIONS)}
        />

        {activePage === "Users" ? (
          <UsersPage />
        ) : activePage === "Add User" ? (
          <AddCustomerPage basePath={ROUTES.ADMIN_USERS} kycBasePath={ROUTES.ADMIN_KYC_APPROVALS} staffRole="admin" entityLabel="User" />
        ) : activePage === "Employees" ? (
          <EmployeesPage />
        ) : activePage === "Add Employee" ? (
          <EmployeesPage mode="create" />
        ) : activePage === "Employee Details" ? (
          <EmployeesPage mode="detail" employeeId={employeeId} />
        ) : activePage === "User Details" ? (
          <UserDetailsPage userId={userId} />
        ) : activePage === "KYC Approvals" ? (
          <KycReviewPage />
        ) : activePage === "KYC Investor Details" ? (
          <KycInvestorDetailsPage userId={userId} />
        ) : activePage === "Bank Approvals" ? (
          <BankApprovals staffRole="admin" />
        ) : activePage === "Transactions" ? (
          <AdminTransactions accessToken={adminSession.accessToken} />
        ) : activePage === "Careers" ? (
          <CareersPage />
        ) : activePage === "Career Applicants" ? (
          <CareerApplicantsPage />
        ) : activePage === "Settings" ? (
          <AdminSettingsPage />
        ) : activePage === "Configurations" ? (
          <AdminConfigurationsPage accessToken={adminSession.accessToken} />
        ) : activePage === "Home Configurations" ? (
          <AdminHomeConfigurationsPage accessToken={adminSession.accessToken} />
        ) : activePage === "Site Statistics" ? (
          <SiteStatistics accessToken={adminSession.accessToken} />
        ) : activePage === "Support" ? (
          <InvestorSupportRequests staffRole="admin" />
        ) : activePage === "Notifications" ? (
          <>
            {notificationNavigationError && (
              <p className="staff-notifications__error" role="alert">{notificationNavigationError}</p>
            )}
            <StaffNotifications
              {...staffNotifications}
              onRetry={staffNotifications.retry}
              onMarkAllRead={staffNotifications.markAllRead}
              onOpen={openStaffNotification}
            />
          </>
        ) : activePage === "Projects" ? (
          <ProjectsPage
            mode="list"
            onProjectCreated={handleProjectCreated}
          />
        ) : activePage === "Add Project" || activePage === "Edit Project" ? (
          <ProjectsPage
            mode={activePage === "Add Project" ? "create" : "edit"}
            onProjectCreated={handleProjectCreated}
            onProjectUpdated={handleProjectUpdated}
          />
        ) : activePage === "Units" || activePage === "Pricing Management" ? (
          <ProjectManagementPage
            projects={dashboard.projects}
            mode={activePage === "Units" ? "units" : "pricing"}
            onProjectUpdated={handleProjectUpdated}
          />
        ) : (
        <section className="dashboard-content">

          <div className="stats-grid">

            <StatCard
              title="Total Projects"
              value={dashboard.stats.totalProjects}
              icon="▣"
              type="blue"
            />

            <StatCard
              title="Total Units"
              value={dashboard.stats.totalUnits.toLocaleString()}
              icon="▥"
              type="green"
            />

            <StatCard
              title="Total Investors"
              value={dashboard.stats.totalInvestors.toLocaleString()}
              icon="♙"
              type="purple"
            />

            <StatCard
              title="Total Sales"
              value={`₹ ${dashboard.stats.totalSales.toLocaleString("en-IN")}`}
              icon="₹"
              type="orange"
            />

            <StatCard
              title="Total Revenue"
              value={`₹ ${dashboard.stats.totalRevenue.toLocaleString("en-IN")}`}
              icon="₹"
              type="red"
            />

          </div>

          <div className="dashboard-row">

            <ProjectOverview
              projects={dashboard.projects}
              compact
              onViewAll={() => setActivePage("Projects")}
            />

            <SalesOverview
              sales={dashboard.salesOverview}
            />

          </div>

          <div className="dashboard-row bottom-row">

            <KycApprovals
              data={dashboard.kycApprovals}
              onReview={() => {
                setActivePage("KYC Approvals");
                navigate(ROUTES.ADMIN_KYC_APPROVALS);
              }}
            />

            <RecentTransactions
              accessToken={adminSession.accessToken}
              onViewAll={() => {
                setActivePage("Transactions");
                navigate(ROUTES.ADMIN_TRANSACTIONS);
              }}
            />

            <RevenueOverview
              data={dashboard.revenueOverview}
            />

          </div>

          <QuickActions />

        </section>
        )}

      </main>

    </div>
  );
}

export default AdminDashboard;
