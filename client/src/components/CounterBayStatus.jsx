import { useMemo } from "react";
import "./CounterBayStatus.css";

const DEFAULT_TOTAL_BAYS = 6;

function extractBayNumber(pickupSpot) {
    if (!pickupSpot) return null;
    const match = String(pickupSpot).match(/(?:bay|shelf|tray)\s*#?\s*0?(\d+)/i);
    if (!match) return null;
    const num = Number(match[1]);
    return Number.isInteger(num) && num >= 1 ? num : null;
}

function shortProductName(name) {
    if (!name) return "";
    return name.split(" ").slice(0, 2).join(" ");
}

export default function CounterBayStatus({
    bookings = [],
    totalBays = DEFAULT_TOTAL_BAYS,
}) {
    const { bays, frontCounterCount } = useMemo(() => {
        const bayMap = new Map();
        let generalCount = 0;

        bookings.forEach((b) => {
            if (!b.isActive) return;
            const bayNum = extractBayNumber(b.pickupSpot);
            if (bayNum && bayNum <= totalBays && !bayMap.has(bayNum)) {
                bayMap.set(bayNum, b);
            } else if (!bayNum) {
                generalCount += 1;
            }
        });

        const list = [];
        for (let i = 1; i <= totalBays; i++) {
            const label = `Bay #${String(i).padStart(2, "0")}`;
            const booking = bayMap.get(i) || null;
            let state = "available";
            let subtitle = "Available";

            if (booking) {
                if (booking.status === "ready_for_pickup") {
                    state = "occupied";
                    subtitle = `${booking.customerName} · ${shortProductName(
                        booking.productName
                    )}`;
                } else {
                    state = "reserved";
                    subtitle = `Reserved · ${booking.customerName}`;
                }
            }

            list.push({
                number: i,
                label,
                state,
                subtitle,
                booking,
            });
        }

        return { bays: list, frontCounterCount: generalCount };
    }, [bookings, totalBays]);

    return (
        <aside className="cbs-card" aria-label="Counter Bay Status">
            <header className="cbs-header">
                <h2 className="cbs-title">Counter Bay Status</h2>
                <span className="cbs-count">{totalBays} Bays Active</span>
            </header>

            <div className="cbs-grid">
                {bays.map((bay) => (
                    <div
                        key={bay.number}
                        className={`cbs-bay ${bay.state}`}
                        title={
                            bay.booking
                                ? `#${bay.booking.bookingCode} - ${bay.booking.productName}`
                                : `${bay.label} is free`
                        }
                    >
                        <div className="cbs-bay-top">
                            <span className="cbs-bay-label">{bay.label}</span>
                            <span
                                className="cbs-bay-dot"
                                aria-hidden="true"
                            />
                        </div>
                        <span className="cbs-bay-sub">{bay.subtitle}</span>
                    </div>
                ))}
            </div>

            {frontCounterCount > 0 && (
                <p className="cbs-footer-note">
                    {frontCounterCount}{" "}
                    {frontCounterCount === 1 ? "booking" : "bookings"} currently
                    at <strong>Front Counter</strong> (unassigned bay).
                </p>
            )}
        </aside>
    );
}
