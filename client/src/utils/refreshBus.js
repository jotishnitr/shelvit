// Lightweight event helper to re-trigger useEffect fetches across Shelvit
// whenever any booking, pickup, stock, or store mutation succeeds.
const EVENT_NAME = "shelvit-data-updated";

export function emitDataRefresh() {
    window.dispatchEvent(new Event(EVENT_NAME));
}

export function onDataRefresh(handler) {
    window.addEventListener(EVENT_NAME, handler);
    return () => window.removeEventListener(EVENT_NAME, handler);
}
