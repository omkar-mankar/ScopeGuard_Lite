import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  Sparkles,
  FileText,
  CheckCircle2,
  CreditCard,
  Settings,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Logo } from "../components/Logo";
import { PwaInstallPrompt } from "../components/PwaInstallPrompt";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/projects", label: "My Projects", icon: FolderKanban, end: false },
  { to: "/dashboard/analyse", label: "New Analysis", icon: Sparkles, end: false },
  { to: "/dashboard/analyses", label: "Change Requests", icon: FileText, end: false },
  { to: "/dashboard/approvals", label: "Customer Approvals", icon: CheckCircle2, end: false },
  { to: "/dashboard/billing", label: "Usage & Billing", icon: CreditCard, end: false },
  { to: "/dashboard/settings", label: "Account Settings", icon: Settings, end: false },
];

export function DashboardLayout({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    showToast("Logged out successfully.", "info");
    navigate("/login");
  };

  return (
    <div className="dashboard-shell">
      {/* Desktop Sidebar */}
      <aside className={`sidebar ${collapsed ? "collapsed" : ""}`} aria-label="Dashboard navigation">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 4px" }}>
          <Logo compact={collapsed} to="/dashboard" />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ padding: 6, minHeight: 34 }}
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
                title={item.label}
              >
                <Icon size={18} style={{ flexShrink: 0 }} />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: 12 }}>
          <button
            type="button"
            className="sidebar-link"
            onClick={handleLogout}
            title="Logout"
          >
            <LogOut size={18} style={{ flexShrink: 0 }} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <>
          <div className="mobile-drawer-overlay" onClick={() => setMobileNavOpen(false)} />
          <aside className="mobile-drawer" aria-label="Mobile dashboard navigation">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <Logo to="/dashboard" />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ fontSize: "0.82rem", color: "var(--color-text-muted)", marginBottom: 6 }}>
              Signed in as {user?.full_name}
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            <div style={{ borderTop: "1px solid var(--color-border)", margin: "8px 0" }} />
            <button type="button" className="sidebar-link" onClick={handleLogout}>
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </aside>
        </>
      )}

      {/* Main Content */}
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open dashboard menu"
            >
              <Menu size={20} />
            </button>
            <h1
              style={{
                margin: 0,
                fontSize: "1.15rem",
                color: "var(--color-navy)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {title}
            </h1>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {actions}
            {user && (
              <span className="badge badge-blue desktop-only">
                {user.credits_remaining} credit{user.credits_remaining === 1 ? "" : "s"} left
              </span>
            )}
          </div>
        </header>

        <main className="dashboard-content">
          <PwaInstallPrompt />
          {children}
        </main>
      </div>
    </div>
  );
}
