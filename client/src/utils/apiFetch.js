/**
 * Shared fetch wrapper for authenticated API calls.
 * - Uses `credentials: "include"` so the browser automatically sends the
 *   HttpOnly `shelvit_token` cookie (no localStorage!).
 * - If the backend responds with 401 (missing/expired/logged-out session),
 *   redirects the user to the login page.
 */
export async function apiFetch(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        credentials: "include",
    });

    if (response.status === 401) {
        const path = window.location.pathname;
        if (path.startsWith("/partner") && path !== "/partner/login") {
            window.location.href = "/partner/login";
        } else if (path !== "/login" && path !== "/register") {
            window.location.href = "/login";
        }
    }

    return response;
}
