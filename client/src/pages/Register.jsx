import { useState } from "react";
import { Link } from "react-router-dom";
import "./Register.css";
import {
    LuShoppingBag,
    LuStore,
    LuMapPin,
    LuEye,
    LuEyeOff,
    LuBell,
    LuShieldCheck,
    LuArrowRight,
} from "react-icons/lu";

const CITY_OPTIONS = [
    "Vijayawada · 10 km radius",
    "Bengaluru · 10 km radius",
    "Hyderabad · 10 km radius",
    "Mumbai · 10 km radius",
    "Delhi · 10 km radius",
    "Chennai · 10 km radius",
];

export default function Register() {
    const [accountType, setAccountType] = useState("shopper");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [cityOption, setCityOption] = useState(CITY_OPTIONS[0]);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [agreed, setAgreed] = useState(false);

    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");

        if (!name.trim() || !email.trim() || !password) {
            setErrorMsg("Please fill in your name, email, and password.");
            return;
        }

        if (password.length < 12) {
            setErrorMsg("Password must be at least 12 characters long.");
            return;
        }

        if (password !== confirmPassword) {
            setErrorMsg("Password and confirm password do not match.");
            return;
        }

        if (!agreed) {
            setErrorMsg("Please agree to the Terms of Service and Refund Guarantee Policy.");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: name.trim(),
                    email: email.trim().toLowerCase(),
                    password,
                    role: accountType,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                setErrorMsg(data.message || "Registration failed. Please try again.");
                return;
            }

            setSuccessMsg(
                accountType === "partner"
                    ? "Store Partner account created successfully! You can now sign in at the Partner Portal."
                    : "Account created successfully! You can now sign in."
            );
            setName("");
            setEmail("");
            setPassword("");
            setConfirmPassword("");
            setAgreed(false);
        } catch (error) {
            console.error("Register error:", error);
            setErrorMsg("Could not connect to server. Please make sure the backend is running.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="reg-page">
            {/* Top Auth Header */}
            <header className="reg-header">
                <div className="reg-header-inner">
                    <Link to="/dashboard" className="reg-brand">
                        <img src="/icon.png" alt="Zelmora Logo" className="reg-logo" />
                        <div className="reg-brand-text">
                            <span className="reg-brand-name">Zelmora</span>
                            <span className="reg-brand-tagline">
                                Find It. Reserve It. Buy It Locally.
                            </span>
                        </div>
                    </Link>

                    <div className="reg-header-right">
                        <span className="reg-signin-prompt">Already have an account?</span>
                        <Link
                            to={accountType === "partner" ? "/partner/login" : "/login"}
                            className="reg-signin-link"
                        >
                            {accountType === "partner" ? "Partner Sign in" : "Sign in"}
                        </Link>
                    </div>
                </div>
            </header>

            {/* Main 2-Column Content */}
            <main className="reg-main">
                <div className="reg-grid">
                    {/* Left: Registration Form Card */}
                    <section className="reg-form-card" aria-label="Create Zelmora Account">
                        <div className="reg-form-header">
                            <h1 className="reg-title">Create your Zelmora account</h1>
                            <p className="reg-subtitle">
                                Find real-time local stock, lock in prices, and reserve items
                                for express counter pickup.
                            </p>
                        </div>

                        {/* Account Type Toggle */}
                        <div className="reg-type-toggle">
                            <button
                                type="button"
                                className={`reg-type-btn ${
                                    accountType === "shopper" ? "active" : ""
                                }`}
                                onClick={() => setAccountType("shopper")}
                            >
                                <LuShoppingBag className="reg-type-icon" />
                                <span>Shopper Account</span>
                            </button>
                            <button
                                type="button"
                                className={`reg-type-btn ${
                                    accountType === "partner" ? "active" : ""
                                }`}
                                onClick={() => setAccountType("partner")}
                            >
                                <LuStore className="reg-type-icon" />
                                <span>Store Partner</span>
                            </button>
                        </div>

                        <form className="reg-form" onSubmit={handleSubmit}>
                            {/* Full Name */}
                            <div className="reg-field">
                                <label htmlFor="reg-name" className="reg-label">
                                    Full Name
                                </label>
                                <input
                                    id="reg-name"
                                    type="text"
                                    className="reg-input"
                                    placeholder="Rahul Sharma"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>

                            {/* Email Address */}
                            <div className="reg-field">
                                <label htmlFor="reg-email" className="reg-label">
                                    Email Address
                                </label>
                                <input
                                    id="reg-email"
                                    type="email"
                                    className="reg-input"
                                    placeholder="rahul@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>

                            {/* Home City / Area */}
                            <div className="reg-field">
                                <label htmlFor="reg-city" className="reg-label">
                                    Home City / Area
                                </label>
                                <div className="reg-select-wrap">
                                    <LuMapPin className="reg-select-icon" />
                                    <select
                                        id="reg-city"
                                        className="reg-select"
                                        value={cityOption}
                                        onChange={(e) => setCityOption(e.target.value)}
                                    >
                                        {CITY_OPTIONS.map((city) => (
                                            <option key={city} value={city}>
                                                {city}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Password & Confirm Password */}
                            <div className="reg-password-grid">
                                <div className="reg-field">
                                    <label htmlFor="reg-password" className="reg-label">
                                        Password
                                    </label>
                                    <div className="reg-password-wrap">
                                        <input
                                            id="reg-password"
                                            type={showPassword ? "text" : "password"}
                                            className="reg-input reg-input-pw"
                                            placeholder="••••••••••••"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            className="reg-eye-btn"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            aria-label="Toggle password visibility"
                                        >
                                            {showPassword ? <LuEyeOff /> : <LuEye />}
                                        </button>
                                    </div>
                                    <span className="reg-hint">Minimum 12 characters</span>
                                </div>

                                <div className="reg-field">
                                    <label
                                        htmlFor="reg-confirm-password"
                                        className="reg-label"
                                    >
                                        Confirm Password
                                    </label>
                                    <div className="reg-password-wrap">
                                        <input
                                            id="reg-confirm-password"
                                            type={showConfirmPassword ? "text" : "password"}
                                            className="reg-input reg-input-pw"
                                            placeholder="••••••••••••"
                                            value={confirmPassword}
                                            onChange={(e) =>
                                                setConfirmPassword(e.target.value)
                                            }
                                        />
                                        <button
                                            type="button"
                                            className="reg-eye-btn"
                                            onClick={() =>
                                                setShowConfirmPassword((prev) => !prev)
                                            }
                                            aria-label="Toggle confirm password visibility"
                                        >
                                            {showConfirmPassword ? (
                                                <LuEyeOff />
                                            ) : (
                                                <LuEye />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Terms Checkbox */}
                            <label className="reg-terms-row">
                                <input
                                    type="checkbox"
                                    checked={agreed}
                                    onChange={(e) => setAgreed(e.target.checked)}
                                />
                                <span>
                                    I agree to Zelmora&apos;s{" "}
                                    <span className="reg-terms-link">Terms of Service</span>{" "}
                                    and{" "}
                                    <span className="reg-terms-link">
                                        Refund Guarantee Policy
                                    </span>
                                </span>
                            </label>

                            {/* Feedback Banners */}
                            {errorMsg && (
                                <div className="reg-alert reg-alert-error" role="alert">
                                    {errorMsg}
                                </div>
                            )}

                            {successMsg && (
                                <div className="reg-alert reg-alert-success" role="status">
                                    {successMsg}
                                </div>
                            )}

                            {/* Submit Button */}
                            <button
                                type="submit"
                                className="reg-submit-btn"
                                disabled={loading}
                            >
                                <span>
                                    {loading ? "Creating Account..." : "Create Account"}
                                </span>
                                {!loading && <LuArrowRight className="reg-submit-arrow" />}
                            </button>
                        </form>
                    </section>

                    {/* Right: Benefits Panel */}
                    <aside className="reg-info-card" aria-label="Why shoppers choose Zelmora">
                        <span className="reg-network-pill">
                            <span className="reg-network-dot" />
                            VERIFIED LOCAL NETWORK
                        </span>

                        <h2 className="reg-info-title">Why shoppers choose Zelmora</h2>

                        <div className="reg-benefits-list">
                            <div className="reg-benefit-item">
                                <div className="reg-benefit-icon">
                                    <LuBell />
                                </div>
                                <div>
                                    <h3 className="reg-benefit-title">
                                        Instant Price &amp; Stock Alerts
                                    </h3>
                                    <p className="reg-benefit-text">
                                        Get notified the moment local stores drop prices or
                                        restock.
                                    </p>
                                </div>
                            </div>

                            <div className="reg-benefit-item">
                                <div className="reg-benefit-icon">
                                    <LuShieldCheck />
                                </div>
                                <div>
                                    <h3 className="reg-benefit-title">
                                        Zero-Walkaway Protection
                                    </h3>
                                    <p className="reg-benefit-text">
                                        Full refund if a store fails stock verification.
                                    </p>
                                </div>
                            </div>

                            <div className="reg-benefit-item">
                                <div className="reg-benefit-icon">
                                    <LuStore />
                                </div>
                                <div>
                                    <h3 className="reg-benefit-title">
                                        1,400+ Verified Local Stores
                                    </h3>
                                    <p className="reg-benefit-text">
                                        Support trusted neighbourhood shops with guaranteed
                                        bookings.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </aside>
                </div>
            </main>

            {/* Footer */}
            <footer className="reg-footer">
                <div className="reg-footer-inner">
                    <span>© 2026 Zelmora. Local pickup bookings guaranteed.</span>
                    <div className="reg-footer-links">
                        <span>Pickup Guarantee</span>
                        <span>Privacy &amp; Terms</span>
                        <span>Help Center</span>
                    </div>
                </div>
            </footer>
        </div>
    );
}
