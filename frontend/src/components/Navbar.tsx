import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Logo } from "./Logo";

export function Navbar() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user } = useAuth();

  const close = () => setDrawerOpen(false);

  return (
    <header className="public-header">
      <div className="container public-header-inner">
        <Logo />

        <nav className="public-nav" aria-label="Primary navigation">
          <NavLink to="/features">Features</NavLink>
          <NavLink to="/how-it-works">How It Works</NavLink>
          <NavLink to="/pricing">Pricing</NavLink>
        </nav>

        <div className="public-actions">
          {user ? (
            <Link to="/dashboard" className="btn btn-primary btn-sm">
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen(true)}
        >
          <Menu size={20} />
        </button>
      </div>

      {drawerOpen && (
        <>
          <div className="mobile-drawer-overlay" onClick={close} />
          <aside className="mobile-drawer" aria-label="Mobile navigation">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <Logo />
              <button
                type="button"
                onClick={close}
                aria-label="Close menu"
                className="btn btn-ghost btn-sm"
              >
                <X size={20} />
              </button>
            </div>
            <Link to="/features" className="sidebar-link" onClick={close}>
              Features
            </Link>
            <Link to="/how-it-works" className="sidebar-link" onClick={close}>
              How It Works
            </Link>
            <Link to="/pricing" className="sidebar-link" onClick={close}>
              Pricing
            </Link>
            <Link to="/contact" className="sidebar-link" onClick={close}>
              Contact
            </Link>
            <div style={{ borderTop: "1px solid var(--color-border)", margin: "10px 0" }} />
            {user ? (
              <Link to="/dashboard" className="btn btn-primary" onClick={close}>
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary" onClick={close}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary" onClick={close}>
                  Get Started
                </Link>
              </>
            )}
          </aside>
        </>
      )}
    </header>
  );
}
