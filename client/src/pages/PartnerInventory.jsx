import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import RetailerNavbar from "../components/RetailerNavbar";
import InventoryStatsHeader from "../components/InventoryStatsHeader";
import InventorySearchBar from "../components/InventorySearchBar";
import InventoryResultsTable from "../components/InventoryResultsTable";
import LowStockSettingsCard from "../components/LowStockSettingsCard";
import AddProductModal from "../Popups/AddProductModal";
import { usePartnerStore } from "../context/PartnerStoreContext";
import { apiFetch } from "../utils/apiFetch";
import { onDataRefresh } from "../utils/refreshBus";

export default function PartnerInventory({ theme, onToggleTheme }) {
    const [searchParams] = useSearchParams();
    const { activeStoreId, storesLoading } = usePartnerStore();

    const [stats, setStats] = useState(undefined);
    const [items, setItems] = useState([]);
    const [lowStockThreshold, setLowStockThreshold] = useState(2);
    const [alertsEnabled, setAlertsEnabled] = useState(true);
    const [loadingStats, setLoadingStats] = useState(true);
    const [loadingItems, setLoadingItems] = useState(true);

    // Search & filter state (reads ?q= when linked from Dashboard alerts)
    const [searchQuery, setSearchQuery] = useState(
        () => searchParams.get("q") || ""
    );
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [activeStatus, setActiveStatus] = useState("all");

    // Add / Edit / Restock modal state
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [modalMode, setModalMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);

    const qs = activeStoreId ? `?storeId=${activeStoreId}` : "";

    async function loadInventoryStats(currentThreshold = lowStockThreshold) {
        setLoadingStats(true);
        try {
            const response = await apiFetch(
                `/api/partner/inventory-stats${qs}`
            );
            if (!response.ok) return;

            const data = await response.json();
            const limit = data.threshold ?? currentThreshold;
            setLowStockThreshold(limit);

            setStats({
                totalProducts: data.totalProducts ?? 0,
                totalNote: "Listed in your store",
                inStock: data.inStock ?? 0,
                availabilityPct: `${data.availabilityPct ?? "0.0"}%`,
                lowStock: data.lowStock ?? 0,
                lowStockNote: `1–${limit} left · Needs restock`,
                outOfStock: data.outOfStock ?? 0,
                outOfStockNote: "Hidden from pickup bookings",
            });
        } catch (error) {
            console.error("Error loading inventory stats:", error);
        } finally {
            setLoadingStats(false);
        }
    }

    async function loadInventoryItems() {
        setLoadingItems(true);
        try {
            const response = await apiFetch(
                `/api/partner/inventory${qs}`
            );
            if (!response.ok) return;

            const data = await response.json();
            setItems(data.items || []);
        } catch (error) {
            console.error("Error loading inventory items:", error);
        } finally {
            setLoadingItems(false);
        }
    }

    async function loadStockSettings() {
        try {
            const response = await apiFetch(
                `/api/partner/stock-settings${qs}`
            );
            if (!response.ok) return;

            const data = await response.json();
            setLowStockThreshold(data.threshold ?? 2);
            setAlertsEnabled(Boolean(data.alertsEnabled));
        } catch (error) {
            console.error("Error loading stock settings:", error);
        }
    }

    function refreshAll() {
        loadStockSettings();
        loadInventoryStats();
        loadInventoryItems();
    }

    useEffect(() => {
        return onDataRefresh(() => setRefreshKey((k) => k + 1));
    }, []);

    useEffect(() => {
        if (storesLoading) return;
        refreshAll();
    }, [activeStoreId, storesLoading, refreshKey]);

    function handleSettingsSaved(newThreshold, newEnabled) {
        setLowStockThreshold(newThreshold);
        setAlertsEnabled(newEnabled);
        loadInventoryStats(newThreshold);
    }

    // Build category list dynamically from the store's products
    const categories = useMemo(() => {
        const set = new Set();
        items.forEach((item) => {
            if (item.category) set.add(item.category);
        });
        return Array.from(set).sort();
    }, [items]);

    // Filter pill counts using the store's live threshold
    const counts = useMemo(() => {
        return {
            all: items.length,
            in_stock: items.filter((i) => i.stock_count > 0).length,
            low_stock: items.filter(
                (i) => i.stock_count > 0 && i.stock_count <= lowStockThreshold
            ).length,
            out_of_stock: items.filter((i) => i.stock_count === 0).length,
        };
    }, [items, lowStockThreshold]);

    // Filtered table rows
    const filteredItems = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return items.filter((item) => {
            const matchesSearch =
                !q ||
                item.name.toLowerCase().includes(q) ||
                item.brand.toLowerCase().includes(q) ||
                item.model_number.toLowerCase().includes(q);

            const matchesCategory =
                selectedCategory === "all" ||
                item.category.toLowerCase() === selectedCategory.toLowerCase();

            const matchesStatus =
                activeStatus === "all" ||
                (activeStatus === "in_stock" && item.stock_count > 0) ||
                (activeStatus === "low_stock" &&
                    item.stock_count > 0 &&
                    item.stock_count <= lowStockThreshold) ||
                (activeStatus === "out_of_stock" && item.stock_count === 0);

            return matchesSearch && matchesCategory && matchesStatus;
        });
    }, [items, searchQuery, selectedCategory, activeStatus, lowStockThreshold]);

    function openAddModal() {
        setSelectedProduct(null);
        setModalMode("add");
        setIsAddModalOpen(true);
    }

    function openEditModal(product) {
        setSelectedProduct(product);
        setModalMode("edit");
        setIsAddModalOpen(true);
    }

    function openRestockModal(product) {
        setSelectedProduct(product);
        setModalMode("restock");
        setIsAddModalOpen(true);
    }

    return (
        <div>
            <RetailerNavbar theme={theme} onToggleTheme={onToggleTheme} />
            <main className="partner-dashboard-container">
                <InventoryStatsHeader
                    stats={stats}
                    loading={loadingStats}
                    onSyncPos={refreshAll}
                    onAddProduct={openAddModal}
                />

                <div className="inv-main-grid">
                    <div>
                        <InventorySearchBar
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            selectedCategory={selectedCategory}
                            onCategoryChange={setSelectedCategory}
                            categories={categories}
                            activeStatus={activeStatus}
                            onStatusChange={setActiveStatus}
                            counts={counts}
                        />

                        <InventoryResultsTable
                            items={filteredItems}
                            loading={loadingItems}
                            lowStockThreshold={lowStockThreshold}
                            alertsEnabled={alertsEnabled}
                            onEdit={openEditModal}
                            onRestock={openRestockModal}
                        />
                    </div>

                    <LowStockSettingsCard
                        storeId={activeStoreId}
                        threshold={lowStockThreshold}
                        alertsEnabled={alertsEnabled}
                        onSaved={handleSettingsSaved}
                    />
                </div>
            </main>

            <AddProductModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onSuccess={refreshAll}
                storeId={activeStoreId}
                initialProduct={selectedProduct}
                modalMode={modalMode}
            />
        </div>
    );
}
