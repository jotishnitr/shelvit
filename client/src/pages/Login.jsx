import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Login.css";
import {
    LuMail,
    LuLock,
    LuEye,
    LuEyeOff,
    LuArrowRight,
    LuShieldCheck,
    LuActivity,
    LuQrCode,
    LuShoppingBag,
    LuStore,
} from "react-icons/lu";

export default function Login() {
    const navigate = useNavigate();
    const { setUser } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);

    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        setErrorMsg("");

        if (!email.trim() || !password) {
            setErrorMsg("Please enter both your email and password.");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    email: email.trim().toLowerCase(),
                    password,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                setErrorMsg(data.message || "Invalid email or password.");
                return;
            }

            // Server set the HttpOnly cookie; save user only in React memory
            setUser(data.user);

            navigate("/dashboard");
        } catch (error) {
            console.error("Login error:", error);
            setErrorMsg("Could not connect to server. Please make sure the backend is running.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="log-page">
            {/* Top Auth Header */}
            <header className="log-header">
                <div className="log-header-inner">
                    <Link to="/dashboard" className="log-brand">
                        <img src="/icon.png" alt="Shelvit Logo" className="log-logo" />
                        <div className="log-brand-text">
                            <span className="log-brand-name">Shelvit</span>
                            <span className="log-brand-tagline">
                                Find It. Reserve It. Buy It Locally.
                            </span>
                        </div>
                    </Link>

                    <div className="log-header-right">
                        <span className="log-signup-prompt">Don&apos;t have an account?</span>
                        <Link to="/register" className="log-signup-link">
                            Create account
                        </Link>
                    </div>
                </div>
            </header>

            {/* Main Split Card */}
            <main className="log-main">
                <div className="log-split-card">
                    {/* Left Column: Login Form */}
                    <section className="log-form-col" aria-label="Sign in to Shelvit">
                        <div className="log-form-header">
                            <h1 className="log-title">Welcome back to Shelvit</h1>
                            <p className="log-subtitle">
                                Sign in to manage your local pickup bookings, price alerts,
                                and digital passes.
                            </p>
                        </div>

                        {/* Shopper / Store Partner Switcher */}
                        <div className="log-type-toggle" role="tablist" aria-label="Account type">
                            <button
                                type="button"
                                role="tab"
                                aria-selected="true"
                                className="log-type-btn active"
                            >
                                <LuShoppingBag className="log-type-icon" />
                                <span>Shopper</span>
                            </button>
                            <Link
                                to="/partner/login"
                                role="tab"
                                aria-selected="false"
                                className="log-type-btn"
                            >
                                <LuStore className="log-type-icon" />
                                <span>Store Partner</span>
                            </Link>
                        </div>

                        <form className="log-form" onSubmit={handleSubmit}>
                            {/* Email */}
                            <div className="log-field">
                                <label htmlFor="log-email" className="log-label">
                                    Email address
                                </label>
                                <div className="log-input-wrap">
                                    <LuMail className="log-input-icon" />
                                    <input
                                        id="log-email"
                                        type="email"
                                        className="log-input"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div className="log-field">
                                <label htmlFor="log-password" className="log-label">
                                    Password
                                </label>
                                <div className="log-input-wrap">
                                    <LuLock className="log-input-icon" />
                                    <input
                                        id="log-password"
                                        type={showPassword ? "text" : "password"}
                                        className="log-input log-input-pw"
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                    <button
                                        type="button"
                                        className="log-eye-btn"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label="Toggle password visibility"
                                    >
                                        {showPassword ? <LuEyeOff /> : <LuEye />}
                                    </button>
                                </div>
                            </div>

                            {/* Remember me & Forgot password */}
                            <div className="log-options-row">
                                <label className="log-remember-label">
                                    <input
                                        type="checkbox"
                                        checked={rememberMe}
                                        onChange={(e) => setRememberMe(e.target.checked)}
                                    />
                                    <span>Remember me</span>
                                </label>
                                <span className="log-forgot-link">Forgot password?</span>
                            </div>

                            {/* Error Banner */}
                            {errorMsg && (
                                <div className="log-error-banner" role="alert">
                                    {errorMsg}
                                </div>
                            )}

                            {/* Submit Button */}
                            <button
                                type="submit"
                                className="log-submit-btn"
                                disabled={loading}
                            >
                                <span>{loading ? "Signing In..." : "Sign In"}</span>
                                {!loading && <LuArrowRight className="log-submit-arrow" />}
                            </button>
                        </form>

                        <p className="log-bottom-prompt">
                            New to Shelvit?{" "}
                            <Link to="/register" className="log-signup-link">
                                Create an account
                            </Link>
                        </p>
                    </section>

                    {/* Right Column: Trust Panel */}
                    <aside className="log-info-col" aria-label="Shelvit Guarantee">
                        <div className="log-info-top">
                            <span className="log-guarantee-pill">
                                <span className="log-guarantee-dot" />
                                Shelvit Zero-Walkaway Guarantee
                            </span>

                            <h2 className="log-info-title">
                                Local commerce with real-time certainty.
                            </h2>

                            <div className="log-features-list">
                                <div className="log-feature-item">
                                    <div className="log-feature-icon">
                                        <LuShieldCheck />
                                    </div>
                                    <div>
                                        <h3 className="log-feature-title">
                                            100% Refundable Bookings
                                        </h3>
                                        <p className="log-feature-text">
                                            Your advance is protected until you inspect the
                                            item at the counter.
                                        </p>
                                    </div>
                                </div>

                                <div className="log-feature-item">
                                    <div className="log-feature-icon">
                                        <LuActivity />
                                    </div>
                                    <div>
                                        <h3 className="log-feature-title">
                                            Live Local Stock
                                        </h3>
                                        <p className="log-feature-text">
                                            Verified inventory across 1,400+ local partner
                                            stores.
                                        </p>
                                    </div>
                                </div>

                                <div className="log-feature-item">
                                    <div className="log-feature-icon">
                                        <LuQrCode />
                                    </div>
                                    <div>
                                        <h3 className="log-feature-title">
                                            Express Counter Pickup
                                        </h3>
                                        <p className="log-feature-text">
                                            Skip the line with your Digital Pickup Pass QR.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="log-status-bar">
                            <span className="log-status-left">
                                <span className="log-status-dot" />
                                Store Sync: Operational
                            </span>
                            <span className="log-status-uptime">99.98%</span>
                        </div>
                    </aside>
                </div>
            </main>

            {/* Footer */}
            <footer className="log-footer">
                <div className="log-footer-inner">
                    <span>© 2026 Shelvit. Local pickup bookings guaranteed.</span>
                    <div className="log-footer-links">
                        <span>Pickup Guarantee</span>
                        <span>Privacy &amp; Terms</span>
                        <span>Help Center</span>
                    </div>
                </div>
            </footer>
        </div>
    );
}
