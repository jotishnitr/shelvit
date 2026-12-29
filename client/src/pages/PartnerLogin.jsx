import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Login.css";
import "./PartnerLogin.css";
import {
    LuShoppingBag,
    LuStore,
    LuMail,
    LuLock,
    LuEye,
    LuEyeOff,
    LuArrowRight,
    LuPackageCheck,
    LuQrCode,
    LuTrendingUp,
} from "react-icons/lu";

export default function PartnerLogin() {
    const navigate = useNavigate();
    const { setUser } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);

    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");

        if (!email.trim() || !password) {
            setErrorMsg("Please enter both your partner email and password.");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(
                "/api/auth/partner/login",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                        email: email.trim().toLowerCase(),
                        password,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setErrorMsg(data.message || "Invalid email or password.");
                return;
            }

            // Server set the HttpOnly cookie; save user only in React memory
            setUser(data.user);

            navigate("/partner/dashboard");
        } catch (error) {
            console.error("Partner login error:", error);
            setErrorMsg(
                "Could not connect to server. Please make sure the backend is running."
            );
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
                        <img
                            src="/icon.png"
                            alt="Shelvit Logo"
                            className="log-logo"
                        />
                        <div className="log-brand-text">
                            <span className="log-brand-name">Shelvit</span>
                            <span className="log-brand-tagline">
                                Store Partner Portal
                            </span>
                        </div>
                    </Link>

                    <div className="log-header-right">
                        <span className="log-signup-prompt">
                            New store partner?
                        </span>
                        <Link to="/register" className="log-signup-link">
                            Register your store
                        </Link>
                    </div>
                </div>
            </header>

            {/* Main Split Card */}
            <main className="log-main">
                <div className="log-split-card">
                    {/* Left Column: Partner Login Form */}
                    <section
                        className="log-form-col"
                        aria-label="Store Partner Sign In"
                    >
                        <div className="log-form-header">
                            <h1 className="log-title">
                                Sign in to manage your store
                            </h1>
                            <p className="log-subtitle">
                                Update live stock, manage prices, and verify
                                customer pickup bookings at your counter.
                            </p>
                        </div>

                        {/* Shopper / Store Partner Switcher */}
                        <div
                            className="log-type-toggle"
                            role="tablist"
                            aria-label="Account type"
                        >
                            <Link
                                to="/login"
                                role="tab"
                                aria-selected="false"
                                className="log-type-btn"
                            >
                                <LuShoppingBag className="log-type-icon" />
                                <span>Shopper</span>
                            </Link>
                            <button
                                type="button"
                                role="tab"
                                aria-selected="true"
                                className="log-type-btn active"
                            >
                                <LuStore className="log-type-icon" />
                                <span>Store Partner</span>
                            </button>
                        </div>

                        <form className="log-form" onSubmit={handleSubmit}>
                            {/* Email */}
                            <div className="log-field">
                                <label
                                    htmlFor="plog-email"
                                    className="log-label"
                                >
                                    Partner email address
                                </label>
                                <div className="log-input-wrap">
                                    <LuMail className="log-input-icon" />
                                    <input
                                        id="plog-email"
                                        type="email"
                                        className="log-input"
                                        placeholder="owner@yourstore.com"
                                        value={email}
                                        onChange={(e) =>
                                            setEmail(e.target.value)
                                        }
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div className="log-field">
                                <label
                                    htmlFor="plog-password"
                                    className="log-label"
                                >
                                    Password
                                </label>
                                <div className="log-input-wrap">
                                    <LuLock className="log-input-icon" />
                                    <input
                                        id="plog-password"
                                        type={
                                            showPassword ? "text" : "password"
                                        }
                                        className="log-input log-input-pw"
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
                                    />
                                    <button
                                        type="button"
                                        className="log-eye-btn"
                                        onClick={() =>
                                            setShowPassword((prev) => !prev)
                                        }
                                        aria-label="Toggle password visibility"
                                    >
                                        {showPassword ? (
                                            <LuEyeOff />
                                        ) : (
                                            <LuEye />
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Remember me & Forgot password */}
                            <div className="log-options-row">
                                <label className="log-remember-label">
                                    <input
                                        type="checkbox"
                                        checked={rememberMe}
                                        onChange={(e) =>
                                            setRememberMe(e.target.checked)
                                        }
                                    />
                                    <span>Remember me</span>
                                </label>
                                <span className="log-forgot-link">
                                    Forgot password?
                                </span>
                            </div>

                            {/* Error Banner */}
                            {errorMsg && (
                                <div
                                    className="log-error-banner"
                                    role="alert"
                                >
                                    {errorMsg}
                                </div>
                            )}

                            {/* Success Banner */}
                            {successMsg && (
                                <div
                                    className="plog-success-banner"
                                    role="status"
                                >
                                    {successMsg}
                                </div>
                            )}

                            {/* Submit Button */}
                            <button
                                type="submit"
                                className="log-submit-btn"
                                disabled={loading}
                            >
                                <span>
                                    {loading
                                        ? "Signing In..."
                                        : "Sign In to Partner Portal"}
                                </span>
                                {!loading && (
                                    <LuArrowRight className="log-submit-arrow" />
                                )}
                            </button>
                        </form>

                        <p className="log-bottom-prompt">
                            Need a Store Partner account?{" "}
                            <Link to="/register" className="log-signup-link">
                                Register here
                            </Link>
                        </p>
                    </section>

                    {/* Right Column: Partner Trust Panel */}
                    <aside
                        className="log-info-col"
                        aria-label="Shelvit Partner Benefits"
                    >
                        <div className="log-info-top">
                            <span className="log-guarantee-pill">
                                <span className="log-guarantee-dot" />
                                Shelvit Merchant Network
                            </span>

                            <h2 className="log-info-title">
                                Turn nearby searches into counter walk-ins.
                            </h2>

                            <div className="log-features-list">
                                <div className="log-feature-item">
                                    <div className="log-feature-icon">
                                        <LuPackageCheck />
                                    </div>
                                    <div>
                                        <h3 className="log-feature-title">
                                            Real-Time Inventory Control
                                        </h3>
                                        <p className="log-feature-text">
                                            Keep stock counts, ₹ prices, and
                                            store links synced instantly for
                                            local shoppers.
                                        </p>
                                    </div>
                                </div>

                                <div className="log-feature-item">
                                    <div className="log-feature-icon">
                                        <LuQrCode />
                                    </div>
                                    <div>
                                        <h3 className="log-feature-title">
                                            Fast Counter Pickup Verification
                                        </h3>
                                        <p className="log-feature-text">
                                            Confirm incoming bookings with a
                                            Booking ID or QR pass in seconds.
                                        </p>
                                    </div>
                                </div>

                                <div className="log-feature-item">
                                    <div className="log-feature-icon">
                                        <LuTrendingUp />
                                    </div>
                                    <div>
                                        <h3 className="log-feature-title">
                                            High-Intent Local Buyers
                                        </h3>
                                        <p className="log-feature-text">
                                            Shoppers arrive with a paid
                                            refundable advance ready to pick up
                                            today.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="log-status-bar">
                            <span className="log-status-left">
                                <span className="log-status-dot" />
                                Partner API: Operational
                            </span>
                            <span className="log-status-uptime">99.98%</span>
                        </div>
                    </aside>
                </div>
            </main>

            {/* Footer */}
            <footer className="log-footer">
                <div className="log-footer-inner">
                    <span>
                        © 2026 Shelvit Partner Network. Built for local stores.
                    </span>
                    <div className="log-footer-links">
                        <span>Merchant Guide</span>
                        <span>Privacy &amp; Terms</span>
                        <span>Partner Support</span>
                    </div>
                </div>
            </footer>
        </div>
    );
}
