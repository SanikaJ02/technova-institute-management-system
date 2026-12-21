// Minimal JWT helpers. The token is signed by the backend (HS256); the frontend
// only READS the public payload (exp / sub / role) to manage the session.
// The backend remains the single source of truth for authorization.

export function decodeJwt(token) {
    try {
        const part = token.split(".")[1];
        if (!part) return null;

        const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
        const json = decodeURIComponent(
            atob(base64)
                .split("")
                .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
                .join("")
        );

        return JSON.parse(json);
    } catch {
        return null;
    }
}

// Returns expiry time in milliseconds, or null if the token has no/invalid exp
export function getTokenExpiry(token) {
    const payload = decodeJwt(token);
    return payload && typeof payload.exp === "number" ? payload.exp * 1000 : null;
}

export function isTokenExpired(token) {
    if (!token) return true;

    const expiry = getTokenExpiry(token);

    // A token we cannot read is treated as unusable
    if (expiry === null) return true;

    return expiry <= Date.now();
}
