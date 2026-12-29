import React, { useEffect, useState } from "react";
import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    Circle,
    useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./storeMap.css";
import { LuLocateFixed } from "react-icons/lu";
import { apiFetch } from "../utils/apiFetch";

// Default center: Vijayawada
const DEFAULT_CENTER = [16.5062, 80.648];
const RADIUS_OPTIONS = ["5", "10", "25"];

const storeSvg = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>`;

function createStorePin(label, isSelected) {
    return L.divIcon({
        className: "store-pin-wrapper",
        html: `
            <div class="store-pin-marker ${isSelected ? "selected" : ""}">
                <div class="store-pin-bubble">
                    <span class="store-pin-icon">${storeSvg}</span>
                    <span class="store-pin-label">${label}</span>
                </div>
                <div class="store-pin-tip"></div>
            </div>
        `,
        iconSize: [86, 36],
        iconAnchor: [43, 36],
        popupAnchor: [0, -34],
    });
}

const userLiveIcon = L.divIcon({
    className: "user-live-wrapper",
    html: `
        <div class="user-live-beacon">
            <span class="user-live-pulse"></span>
            <span class="user-live-dot"></span>
            <span class="user-live-label">You</span>
        </div>
    `,
    iconSize: [60, 44],
    iconAnchor: [30, 22],
    popupAnchor: [0, -18],
});

// Helper to recenter the map smoothly when center/zoom changes
function MapController({ center, zoom, panTrigger }) {
    const map = useMap();

    useEffect(() => {
        if (center) {
            map.setView(center, zoom, { animate: true });
        }
    }, [center, zoom, panTrigger, map]);

    return null;
}

export default function StoreMap({
    stores: storesProp,
    radius: radiusProp,
    onRadiusChange,
    onSelectStore,
}) {
    const [userLocation, setUserLocation] = useState(DEFAULT_CENTER);
    const [hasLiveGPS, setHasLiveGPS] = useState(false);
    const [panTrigger, setPanTrigger] = useState(0);
    const [internalStores, setInternalStores] = useState([]);
    const [internalRadius, setInternalRadius] = useState("10");
    const [selectedStore, setSelectedStore] = useState(null);
    const [error, setError] = useState("");

    const stores = storesProp !== undefined ? storesProp : internalStores;
    const radius = radiusProp !== undefined ? radiusProp : internalRadius;
    const numericRadius = Number(radius) || 10;

    // Detect and watch user's live location via browser Geolocation API
    useEffect(() => {
        if (!navigator.geolocation) {
            setError("Geolocation not supported. Showing default area.");
            return;
        }

        const watchId = navigator.geolocation.watchPosition(
            (position) => {
                setUserLocation([
                    position.coords.latitude,
                    position.coords.longitude,
                ]);
                setHasLiveGPS(true);
                setError("");
            },
            () => {
                setError("Allow location access to show your live position.");
            },
            { enableHighAccuracy: true, maximumAge: 15000, timeout: 10000 }
        );

        return () => navigator.geolocation.clearWatch(watchId);
    }, []);

    // Fallback fetch only if StoreMap is rendered standalone without stores prop
    useEffect(() => {
        if (storesProp !== undefined) return;
        const controller = new AbortController();

        async function fetchStores() {
            try {
                const response = await apiFetch(
                    `/api/stores?radius=${numericRadius}`,
                    { signal: controller.signal }
                );
                if (!response.ok) return;
                const data = await response.json();
                setInternalStores(data);
            } catch (err) {
                if (err.name !== "AbortError") {
                    console.error("Error fetching map stores:", err);
                }
            }
        }

        fetchStores();
        return () => controller.abort();
    }, [storesProp, numericRadius]);

    // Filter stores with valid coordinates
    const mappableStores = stores.filter(
        (store) =>
            store.latitude != null &&
            store.longitude != null &&
            !Number.isNaN(Number(store.latitude)) &&
            !Number.isNaN(Number(store.longitude))
    );

    // Pick first store as selected when list updates
    useEffect(() => {
        if (mappableStores.length === 0) {
            setSelectedStore(null);
            return;
        }
        const stillExists =
            selectedStore &&
            mappableStores.some((s) => s.id === selectedStore.id);
        if (!stillExists) {
            setSelectedStore(mappableStores[0]);
        }
    }, [stores]);

    // Map centers on live GPS if available, otherwise first store, otherwise Vijayawada default
    const mapCenter = hasLiveGPS
        ? userLocation
        : mappableStores.length > 0
        ? [
              Number(mappableStores[0].latitude),
              Number(mappableStores[0].longitude),
          ]
        : userLocation;

    const mapZoom = numericRadius <= 5 ? 13 : numericRadius <= 10 ? 12 : 11;

    function handleRadiusClick(val) {
        if (onRadiusChange) {
            onRadiusChange(val);
        } else {
            setInternalRadius(val);
        }
    }

    function handleRecenterLive() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setUserLocation([
                        position.coords.latitude,
                        position.coords.longitude,
                    ]);
                    setHasLiveGPS(true);
                    setError("");
                    setPanTrigger((n) => n + 1);
                },
                () => {
                    setError("Please allow location access in your browser.");
                }
            );
        } else {
            setPanTrigger((n) => n + 1);
        }
    }

    function handleViewStore(store) {
        if (!store) return;
        if (onSelectStore) {
            onSelectStore(store);
            return;
        }
        const destination = [store.name, store.address, store.city]
            .filter(Boolean)
            .join(", ");
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
            destination
        )}`;
        window.open(mapsUrl, "_blank", "noopener,noreferrer");
    }

    const cityTitle = mappableStores[0]?.city || "Local";
    const displayLat = Math.abs(mapCenter[0]).toFixed(4);
    const displayLon = Math.abs(mapCenter[1]).toFixed(4);
    const latDir = mapCenter[0] >= 0 ? "N" : "S";
    const lonDir = mapCenter[1] >= 0 ? "E" : "W";

    return (
        <aside className="store-map-card" aria-label="Nearby Store Radar Map">
            {/* Header */}
            <div className="store-map-header">
                <div className="store-map-title-group">
                    <div className="store-map-title-row">
                        <span className="store-map-dot" />
                        <h3 className="store-map-title">{cityTitle} Store Radar</h3>
                    </div>
                    <p className="store-map-coords">
                        LAT {displayLat}° {latDir}, LON {displayLon}° {lonDir}
                    </p>
                </div>

                <div className="store-map-radius-btns">
                    {RADIUS_OPTIONS.map((km) => (
                        <button
                            key={km}
                            type="button"
                            className={`map-radius-btn ${
                                String(radius) === km ? "active" : ""
                            }`}
                            onClick={() => handleRadiusClick(km)}
                        >
                            {km} km
                        </button>
                    ))}
                </div>
            </div>

            {error && <p className="store-map-error">{error}</p>}

            {/* Map Body */}
            <div className="store-map-canvas-wrap">
                <MapContainer
                    center={mapCenter}
                    zoom={mapZoom}
                    scrollWheelZoom={false}
                    className="store-map-leaflet"
                >
                    <MapController
                        center={mapCenter}
                        zoom={mapZoom}
                        panTrigger={panTrigger}
                    />
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {/* Search Radius Circle centered on user's live location */}
                    <Circle
                        center={userLocation}
                        radius={numericRadius * 1000}
                        pathOptions={{
                            color: "#0d766e",
                            fillColor: "#0d766e",
                            fillOpacity: 0.08,
                            weight: 1.5,
                            dashArray: "6 6",
                        }}
                    />

                    {/* Live User Location Beacon Pointer */}
                    <Marker position={userLocation} icon={userLiveIcon} zIndexOffset={1000}>
                        <Popup>
                            <strong>Your Live Location</strong>
                            <br />
                            {hasLiveGPS ? "GPS active" : "Default city center"}
                        </Popup>
                    </Marker>

                    {/* Store Location Pointers */}
                    {mappableStores.map((store) => {
                        const isSelected = selectedStore?.id === store.id;
                        const label =
                            store.distance_km != null
                                ? `${Number(store.distance_km).toFixed(1)} km`
                                : "Store";
                        return (
                            <Marker
                                key={store.id}
                                position={[
                                    Number(store.latitude),
                                    Number(store.longitude),
                                ]}
                                icon={createStorePin(label, isSelected)}
                                zIndexOffset={isSelected ? 600 : 200}
                                eventHandlers={{
                                    click: () => setSelectedStore(store),
                                }}
                            >
                                <Popup>
                                    <strong>{store.name}</strong>
                                    <br />
                                    {store.area ? `${store.area} · ` : ""}
                                    {store.distance_km} km away
                                </Popup>
                            </Marker>
                        );
                    })}
                </MapContainer>

                {/* Recenter to Live Location Floating Button */}
                <button
                    type="button"
                    className="map-recenter-btn"
                    onClick={handleRecenterLive}
                    title="Center on my live location"
                    aria-label="Center on my live location"
                >
                    <LuLocateFixed />
                </button>

                {/* Floating Selected Store Preview Card */}
                {selectedStore && (
                    <div className="store-map-preview">
                        <div className="store-map-preview-info">
                            <div className="preview-name-row">
                                <span className="preview-dot" />
                                <span className="preview-name">
                                    {selectedStore.name}
                                </span>
                            </div>
                            <p className="preview-meta">
                                {selectedStore.distance_km != null
                                    ? `${selectedStore.distance_km} km`
                                    : "Nearby"}
                                {selectedStore.opening_hours
                                    ? ` · ${selectedStore.opening_hours}`
                                    : selectedStore.category
                                    ? ` · ${selectedStore.category}`
                                    : ""}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="preview-view-btn"
                            onClick={() => handleViewStore(selectedStore)}
                        >
                            View Store
                        </button>
                    </div>
                )}
            </div>
        </aside>
    );
}
