import React from "react";
import "./QuickSearch.css";
import { FiSearch } from "react-icons/fi";
import { LuArrowRight } from "react-icons/lu";

export default function QuickSearch({ onSearch }) {
    const [searchInput, setSearchInput] = React.useState("");

    const handleSubmit = (e) => {
        e.preventDefault();
        const trimmed = searchInput.trim();
        if (trimmed && onSearch) {
            onSearch(trimmed);
        }
    };

    return (
        <form className="quick-search-container" onSubmit={handleSubmit} role="search">
            <div className="search-bar-container">
                <div className="search-bar-icon">
                    <FiSearch />
                </div>
                <input
                    type="text"
                    className="search-input"
                    placeholder="Search 1,400+ local verified stores by model #, product name, or spec..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    aria-label="Search local verified stores"
                />
            </div>

            <button type="submit" className="search-btn-container">
                <div className="search-btn-text">Quick Search</div>
                <div className="search-btn-arrow-icon">
                    <LuArrowRight />
                </div>
            </button>
        </form>
    );
}
