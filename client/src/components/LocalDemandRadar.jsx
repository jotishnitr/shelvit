import { LuRadar, LuArrowRight, LuTrendingUp, LuTag } from "react-icons/lu";
import "./LocalDemandRadar.css";

const DEFAULT_INSIGHTS = [
    {
        id: "search-1",
        type: "search",
        prefix: "18 nearby shoppers",
        middle: " searched for ",
        highlight: "Fujifilm X100VI",
        suffix: " in Vijayawada (10 km)",
        actionLabel: "Adjust Stock / Price",
    },
    {
        id: "price-1",
        type: "price",
        prefix: "Price-match opportunity: ",
        highlight: "Sony WH-1000XM5",
        middle: " is ",
        accentValue: "₹750 below",
        suffix: " city avg",
        actionLabel: "Promote Booking",
    },
];

export default function LocalDemandRadar({
    insights = DEFAULT_INSIGHTS,
    loading = false,
    onAction,
}) {
    function handleAction(item) {
        if (onAction) {
            onAction(item);
        }
    }

    return (
        <aside className="ldr-card" aria-label="Local Demand Radar">
            <header className="ldr-header">
                <div className="ldr-title-group">
                    <LuRadar className="ldr-header-icon" aria-hidden="true" />
                    <h2 className="ldr-title">Local Demand Radar</h2>
                </div>
                <span className="ldr-live-pill">
                    <span className="ldr-live-dot" aria-hidden="true" />
                    Live
                </span>
            </header>

            <div className="ldr-list">
                {loading ? (
                    <div className="ldr-empty">Loading local demand insights...</div>
                ) : insights.length === 0 ? (
                    <div className="ldr-empty">
                        No local demand alerts for your city yet.
                    </div>
                ) : (
                    insights.map((item) => (
                        <article
                            key={item.id}
                            className={`ldr-item ldr-item-${item.type || "search"}`}
                        >
                            <div className="ldr-item-top">
                                <span
                                    className="ldr-item-icon"
                                    aria-hidden="true"
                                >
                                    {item.type === "price" ? (
                                        <LuTag />
                                    ) : (
                                        <LuTrendingUp />
                                    )}
                                </span>
                                <p className="ldr-item-text">
                                    <strong>{item.prefix}</strong>
                                    {item.type === "price" ? (
                                        <>
                                            <strong>{item.highlight}</strong>
                                            {item.middle}
                                            <span className="ldr-accent-val">
                                                {item.accentValue}
                                            </span>
                                            {item.suffix}
                                        </>
                                    ) : (
                                        <>
                                            {item.middle}
                                            <strong>{item.highlight}</strong>
                                            {item.suffix}
                                        </>
                                    )}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="ldr-action-link"
                                onClick={() => handleAction(item)}
                            >
                                <span>{item.actionLabel}</span>
                                <LuArrowRight aria-hidden="true" />
                            </button>
                        </article>
                    ))
                )}
            </div>
        </aside>
    );
}
