import { useEffect, useState } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { useWebSocketSync } from "./hooks/useWebSocketSync";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import SearchProducts from "./pages/SearchProducts";
import NearByStores from "./pages/NearByStores";
import Register from "./pages/Register";
import Login from "./pages/Login";
import PartnerLogin from "./pages/PartnerLogin";
import PartnerDashboard from "./pages/PartnerDashboard";
import PartnerInventory from "./pages/PartnerInventory";
import PartnerPickups from "./pages/PartnerPickups";
import PartnerRequests from "./pages/PartnerRequests";

function ShopperOrGuestRoute({ children }) {
  const { user, authLoading } = useAuth();

  if (authLoading) return null;

  if (user?.role === "partner") {
    return <Navigate to="/partner/dashboard" replace />;
  }

  return children;
}

function ProtectedRoute({ children, requiredRole = null }) {
  const { user, isSignedIn, authLoading } = useAuth();

  if (authLoading) {
    return null;
  }

  if (!isSignedIn) {
    return (
      <Navigate
        to={requiredRole === "partner" ? "/partner/login" : "/login"}
        replace
      />
    );
  }

  if (requiredRole === "partner" && user?.role !== "partner") {
    return <Navigate to="/partner/login" replace />;
  }

  if (requiredRole === "shopper" && user?.role === "partner") {
    return <Navigate to="/partner/dashboard" replace />;
  }

  return children;
}

function App() {
  useWebSocketSync();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isSignedIn, authLoading } = useAuth();

  const isAuthPage =
    location.pathname === "/register" ||
    location.pathname === "/login" ||
    location.pathname.startsWith("/partner");

  const isPartner = !authLoading && user?.role === "partner";

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("shelvit-theme") || "light";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("shelvit-theme", theme);
  }, [theme]);

  // Ping Render backend silently on app open so it wakes up immediately
  useEffect(() => {
    fetch("/api/wakeup").catch(() => {});
  }, []);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  function handleQuickSearch(query) {
    if (!isSignedIn) {
      navigate("/login");
      return;
    }
    navigate(`/search-products?q=${encodeURIComponent(query)}`);
  }

  return (
    <div>
      {!isAuthPage && !isPartner && (
        <Navbar theme={theme} onToggleTheme={toggleTheme} />
      )}

      <Routes>
        <Route
          path="/"
          element={
            <ShopperOrGuestRoute>
              <Dashboard onQuickSearch={handleQuickSearch} />
            </ShopperOrGuestRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ShopperOrGuestRoute>
              <Dashboard onQuickSearch={handleQuickSearch} />
            </ShopperOrGuestRoute>
          }
        />
        <Route
          path="/search-products"
          element={
            <ProtectedRoute requiredRole="shopper">
              <SearchProducts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/nearby-stores"
          element={
            <ProtectedRoute requiredRole="shopper">
              <NearByStores />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/partner/login" element={<PartnerLogin />} />
        <Route
          path="/partner/dashboard"
          element={
            <ProtectedRoute requiredRole="partner">
              <PartnerDashboard theme={theme} onToggleTheme={toggleTheme} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/partner/inventory"
          element={
            <ProtectedRoute requiredRole="partner">
              <PartnerInventory theme={theme} onToggleTheme={toggleTheme} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/partner/pickups"
          element={
            <ProtectedRoute requiredRole="partner">
              <PartnerPickups theme={theme} onToggleTheme={toggleTheme} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/partner/requests"
          element={
            <ProtectedRoute requiredRole="partner">
              <PartnerRequests theme={theme} onToggleTheme={toggleTheme} />
            </ProtectedRoute>
          }
        />
        <Route
          path="*"
          element={
            <Navigate
              to={isPartner ? "/partner/dashboard" : "/dashboard"}
              replace
            />
          }
        />
      </Routes>
    </div>
  );
}

export default App;
