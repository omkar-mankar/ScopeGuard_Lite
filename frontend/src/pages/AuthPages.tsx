import React, { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { PublicLayout } from "../layouts/PublicLayout";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../services/api";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/dashboard";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.login({ email, password });
      setUser(res.user);
      showToast("Welcome back!", "success");
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to log in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section style={{ padding: "48px 16px" }}>
        <div className="card" style={{ maxWidth: 440, margin: "0 auto", padding: 28 }}>
          <h1 style={{ margin: "0 0 6px", fontSize: "1.5rem", color: "var(--color-navy)" }}>
            Sign in to ScopeGuard Lite
          </h1>
          <p style={{ margin: "0 0 22px", color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
            Access your projects, scope analyses, and client approval links.
          </p>

          {error && (
            <div className="alert alert-danger" style={{ marginBottom: 16 }}>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                type="email"
                className="form-input"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@agency.com"
              />
            </div>

            <div className="form-group">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label className="form-label" htmlFor="login-password">Password</label>
                <Link to="/forgot-password" style={{ fontSize: "0.82rem", color: "var(--color-primary)" }}>
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                className="form-input"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={submitting}>
              {submitting ? "Signing in..." : "Login"}
            </button>
          </form>

          <p style={{ margin: "18px 0 0", textAlign: "center", fontSize: "0.88rem", color: "var(--color-text-secondary)" }}>
            Don&apos;t have an account?{" "}
            <Link to="/register" style={{ color: "var(--color-primary)", fontWeight: 600 }}>
              Start free
            </Link>
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}

export function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.register({
        full_name: fullName,
        email,
        password,
        confirm_password: confirmPassword,
      });
      setUser(res.user);
      showToast("Account created! You have 2 free scope analysis credits.", "success");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section style={{ padding: "48px 16px" }}>
        <div className="card" style={{ maxWidth: 460, margin: "0 auto", padding: 28 }}>
          <h1 style={{ margin: "0 0 6px", fontSize: "1.5rem", color: "var(--color-navy)" }}>
            Create your ScopeGuard Lite account
          </h1>
          <p style={{ margin: "0 0 22px", color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
            Includes 1 project and 2 free AI scope analyses.
          </p>

          {error && (
            <div className="alert alert-danger" style={{ marginBottom: 16 }}>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Full name or studio name</label>
              <input
                id="reg-name"
                className="form-input"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Morgan"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Work email</label>
              <input
                id="reg-email"
                type="email"
                className="form-input"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@northstudio.com"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-pass">Password</label>
              <input
                id="reg-pass"
                type="password"
                className="form-input"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-confirm">Confirm password</label>
              <input
                id="reg-confirm"
                type="password"
                className="form-input"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={submitting}>
              {submitting ? "Creating account..." : "Get Started Free"}
            </button>
          </form>

          <p style={{ margin: "18px 0 0", textAlign: "center", fontSize: "0.88rem", color: "var(--color-text-secondary)" }}>
            Already have an account?{" "}
            <Link to="/login" style={{ color: "var(--color-primary)", fontWeight: 600 }}>
              Login
            </Link>
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setDevResetUrl("");
    setSubmitting(true);
    try {
      const res = await api.forgotPassword(email);
      setMessage(res.message);
      if (res.dev_reset_token) {
        setDevResetUrl(`/reset-password?token=${encodeURIComponent(res.dev_reset_token)}`);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not process request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section style={{ padding: "48px 16px" }}>
        <div className="card" style={{ maxWidth: 440, margin: "0 auto", padding: 28 }}>
          <h1 style={{ margin: "0 0 8px", fontSize: "1.45rem", color: "var(--color-navy)" }}>
            Forgot your password?
          </h1>
          <p style={{ margin: "0 0 20px", color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
            Enter your email address to generate a password reset token.
          </p>

          {error && (
            <div className="alert alert-danger" style={{ marginBottom: 16 }}>
              <span>{error}</span>
            </div>
          )}
          {message && (
            <div className="alert alert-success" style={{ marginBottom: 16, flexDirection: "column" }}>
              <span>{message}</span>
              {devResetUrl && (
                <Link to={devResetUrl} style={{ fontWeight: 600, textDecoration: "underline" }}>
                  Development Mode: Click here to reset password
                </Link>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="fp-email">Email address</label>
              <input
                id="fp-email"
                type="email"
                className="form-input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@agency.com"
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={submitting}>
              {submitting ? "Sending..." : "Request Password Reset"}
            </button>
          </form>

          <p style={{ margin: "16px 0 0", textAlign: "center", fontSize: "0.88rem" }}>
            <Link to="/login" style={{ color: "var(--color-primary)" }}>
              Back to Login
            </Link>
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get("token") || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await api.resetPassword({ token, password, confirm_password: confirmPassword });
      showToast("Password updated! Please sign in.", "success");
      navigate("/login");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to reset password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section style={{ padding: "48px 16px" }}>
        <div className="card" style={{ maxWidth: 440, margin: "0 auto", padding: 28 }}>
          <h1 style={{ margin: "0 0 8px", fontSize: "1.45rem", color: "var(--color-navy)" }}>
            Set a new password
          </h1>
          <p style={{ margin: "0 0 20px", color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
            Enter your reset token and choose a strong new password.
          </p>

          {error && (
            <div className="alert alert-danger" style={{ marginBottom: 16 }}>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="rp-token">Reset token</label>
              <input
                id="rp-token"
                className="form-input"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset token"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="rp-pass">New password</label>
              <input
                id="rp-pass"
                type="password"
                className="form-input"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="rp-confirm">Confirm new password</label>
              <input
                id="rp-confirm"
                type="password"
                className="form-input"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={submitting}>
              {submitting ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        </div>
      </section>
    </PublicLayout>
  );
}
