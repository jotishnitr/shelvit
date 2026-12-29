import { useEffect, useState } from "react";
import { LuX, LuPackagePlus, LuLink, LuImage } from "react-icons/lu";
import { apiFetch } from "../utils/apiFetch";
import { emitDataRefresh } from "../utils/refreshBus";
import "./AddProductModal.css";

const CATEGORY_OPTIONS = [
    "Headphones",
    "Earbuds",
    "Smartphones",
    "Laptops",
    "Cameras",
    "Speakers",
    "Gaming",
    "Appliances",
    "Accessories",
];

const INITIAL_FORM = {
    name: "",
    brand: "",
    model_number: "",
    category: "Headphones",
    edition_specs: "",
    price: "",
    mrp: "",
    advance_amount: "250",
    stock_count: "1",
    product_info_by_store: "",
    image_url: "",
};

export default function AddProductModal({
    isOpen,
    onClose,
    onSuccess,
    storeId = null,
    initialProduct = null,
    modalMode = "add",
}) {
    const [form, setForm] = useState(INITIAL_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    // Pre-fill form whenever the modal opens for Add / Edit / Restock
    useEffect(() => {
        if (!isOpen) return;
        setErrorMsg("");
        setSuccessMsg("");

        if (initialProduct) {
            const matchedCategory = CATEGORY_OPTIONS.find(
                (cat) =>
                    cat.toLowerCase() ===
                    (initialProduct.category || "").toLowerCase()
            );
            setForm({
                name: initialProduct.name || "",
                brand: initialProduct.brand || "",
                model_number: initialProduct.model_number || "",
                category: matchedCategory || "Headphones",
                edition_specs: initialProduct.edition_specs || "",
                price:
                    initialProduct.price !== undefined &&
                    initialProduct.price !== null
                        ? String(initialProduct.price)
                        : "",
                mrp:
                    initialProduct.mrp !== undefined &&
                    initialProduct.mrp !== null
                        ? String(initialProduct.mrp)
                        : "",
                advance_amount:
                    initialProduct.advance_amount !== undefined &&
                    initialProduct.advance_amount !== null
                        ? String(initialProduct.advance_amount)
                        : "250",
                // Default to 0 on Edit so changing price never accidentally adds stock
                stock_count: modalMode === "restock" ? "1" : "0",
                product_info_by_store:
                    initialProduct.product_info_by_store || "",
                image_url: initialProduct.image_url || "",
            });
        } else {
            setForm(INITIAL_FORM);
        }
    }, [isOpen, initialProduct, modalMode]);

    if (!isOpen) return null;

    const headingText =
        modalMode === "restock"
            ? "Restock Product"
            : modalMode === "edit"
            ? "Edit Product Details & Price"
            : "Add New Product";

    const subtitleText =
        modalMode === "restock" && initialProduct
            ? `Currently ${initialProduct.stock_count} in stock. Enter how many units to add.`
            : modalMode === "edit" && initialProduct
            ? `Currently ${initialProduct.stock_count} in stock. Keep 'Add Extra Stock' at 0 to only update price/details.`
            : "If already in your store, stock count will be added automatically.";

    const stockLabel =
        modalMode === "edit"
            ? "Add Extra Stock (0 = keep same)"
            : modalMode === "restock"
            ? "Units to Add *"
            : "Quantity to Add *";

    function handleChange(e) {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    }

    function handleClose() {
        setErrorMsg("");
        setSuccessMsg("");
        onClose();
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");

        if (!form.name.trim()) {
            setErrorMsg("Please enter the product name.");
            return;
        }
        if (!form.price || Number(form.price) <= 0) {
            setErrorMsg("Please enter a valid selling price.");
            return;
        }
        if (form.stock_count === "" || Number(form.stock_count) < 0) {
            setErrorMsg("Please enter a valid stock quantity.");
            return;
        }

        setSubmitting(true);
        try {
            const response = await apiFetch(
                "/api/partner/inventory/add",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ...form, storeId }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setErrorMsg(data.message || "Could not save product.");
                return;
            }

            setSuccessMsg(data.message || "Product saved successfully!");
            emitDataRefresh();
            if (onSuccess) {
                onSuccess(data);
            }
            setTimeout(() => {
                setSuccessMsg("");
                onClose();
            }, 800);
        } catch (error) {
            console.error("Add product error:", error);
            setErrorMsg(
                "Server is temporarily unavailable. Please try again in a moment."
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div
            className="apm-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={headingText}
            onClick={handleClose}
        >
            <div className="apm-modal" onClick={(e) => e.stopPropagation()}>
                <header className="apm-header">
                    <div className="apm-title-wrap">
                        <span className="apm-icon-box" aria-hidden="true">
                            <LuPackagePlus />
                        </span>
                        <div>
                            <h2 className="apm-title">{headingText}</h2>
                            <p className="apm-subtitle">{subtitleText}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="apm-close-btn"
                        onClick={handleClose}
                        aria-label="Close modal"
                    >
                        <LuX />
                    </button>
                </header>

                <form className="apm-form" onSubmit={handleSubmit}>
                    {/* Product Name */}
                    <div className="apm-field">
                        <label htmlFor="apm-name" className="apm-label">
                            Product Name *
                        </label>
                        <input
                            id="apm-name"
                            name="name"
                            type="text"
                            className="apm-input"
                            placeholder="e.g. Sony WH-1000XM5 Wireless Headphones"
                            value={form.name}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    {/* Brand & Model Number */}
                    <div className="apm-row-2">
                        <div className="apm-field">
                            <label htmlFor="apm-brand" className="apm-label">
                                Brand
                            </label>
                            <input
                                id="apm-brand"
                                name="brand"
                                type="text"
                                className="apm-input"
                                placeholder="e.g. Sony"
                                value={form.brand}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="apm-field">
                            <label htmlFor="apm-model" className="apm-label">
                                Model Number
                            </label>
                            <input
                                id="apm-model"
                                name="model_number"
                                type="text"
                                className="apm-input"
                                placeholder="e.g. WH1000XM5/S"
                                value={form.model_number}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    {/* Category & Quantity */}
                    <div className="apm-row-2">
                        <div className="apm-field">
                            <label htmlFor="apm-category" className="apm-label">
                                Category
                            </label>
                            <select
                                id="apm-category"
                                name="category"
                                className="apm-input"
                                value={form.category}
                                onChange={handleChange}
                            >
                                {CATEGORY_OPTIONS.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="apm-field">
                            <label htmlFor="apm-stock" className="apm-label">
                                {stockLabel}
                            </label>
                            <input
                                id="apm-stock"
                                name="stock_count"
                                type="number"
                                min="0"
                                className="apm-input"
                                value={form.stock_count}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>

                    {/* Specs / Variant */}
                    <div className="apm-field">
                        <label htmlFor="apm-specs" className="apm-label">
                            Specs / Variant
                        </label>
                        <input
                            id="apm-specs"
                            name="edition_specs"
                            type="text"
                            className="apm-input"
                            placeholder="e.g. Silver · 30hr Battery · Active Noise Cancellation"
                            value={form.edition_specs}
                            onChange={handleChange}
                        />
                    </div>

                    {/* Price, MRP, Advance */}
                    <div className="apm-row-3">
                        <div className="apm-field">
                            <label htmlFor="apm-price" className="apm-label">
                                Store Price (₹) *
                            </label>
                            <input
                                id="apm-price"
                                name="price"
                                type="number"
                                min="1"
                                className="apm-input"
                                placeholder="26990"
                                value={form.price}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="apm-field">
                            <label htmlFor="apm-mrp" className="apm-label">
                                MRP (₹)
                            </label>
                            <input
                                id="apm-mrp"
                                name="mrp"
                                type="number"
                                min="1"
                                className="apm-input"
                                placeholder="29990"
                                value={form.mrp}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="apm-field">
                            <label htmlFor="apm-advance" className="apm-label">
                                Advance (₹)
                            </label>
                            <input
                                id="apm-advance"
                                name="advance_amount"
                                type="number"
                                min="0"
                                className="apm-input"
                                placeholder="250"
                                value={form.advance_amount}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    {/* Store Product Detail Page Link */}
                    <div className="apm-field">
                        <label htmlFor="apm-link" className="apm-label">
                            Store Product Page Link
                        </label>
                        <div className="apm-input-icon-wrap">
                            <LuLink className="apm-input-icon" />
                            <input
                                id="apm-link"
                                name="product_info_by_store"
                                type="url"
                                className="apm-input apm-input-with-icon"
                                placeholder="https://yourstore.com/products/sony-xm5"
                                value={form.product_info_by_store}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    {/* Product Photo URL + Preview */}
                    <div className="apm-field">
                        <label htmlFor="apm-photo" className="apm-label">
                            Product Photo URL
                        </label>
                        <div className="apm-photo-row">
                            <div className="apm-input-icon-wrap apm-flex-1">
                                <LuImage className="apm-input-icon" />
                                <input
                                    id="apm-photo"
                                    name="image_url"
                                    type="url"
                                    className="apm-input apm-input-with-icon"
                                    placeholder="https://example.com/product-photo.jpg"
                                    value={form.image_url}
                                    onChange={handleChange}
                                />
                            </div>
                            {form.image_url && (
                                <img
                                    src={form.image_url}
                                    alt="Preview"
                                    className="apm-photo-preview"
                                    onError={(e) => {
                                        e.currentTarget.style.display = "none";
                                    }}
                                />
                            )}
                        </div>
                    </div>

                    {errorMsg && (
                        <div className="apm-alert apm-alert-error" role="alert">
                            {errorMsg}
                        </div>
                    )}
                    {successMsg && (
                        <div
                            className="apm-alert apm-alert-success"
                            role="status"
                        >
                            {successMsg}
                        </div>
                    )}

                    <footer className="apm-footer">
                        <button
                            type="button"
                            className="apm-btn apm-btn-cancel"
                            onClick={handleClose}
                            disabled={submitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="apm-btn apm-btn-submit"
                            disabled={submitting}
                        >
                            {submitting
                                ? "Saving..."
                                : modalMode === "restock"
                                ? "Update Stock"
                                : modalMode === "edit"
                                ? "Save Changes"
                                : "Save Product"}
                        </button>
                    </footer>
                </form>
            </div>
        </div>
    );
}
