
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080",
    timeout: 20000,
    headers: {
        "Content-Type": "application/json"
    }
});

// Endpoints that must NOT carry a token (public in SecurityConfig: /auth/**)
const isPublicRequest = (url = "") =>
    url === "/auth/login" || url === "/auth/register";

// Attach JWT token to protected API requests
api.interceptors.request.use(
    (config) => {

        if (!isPublicRequest(config.url)) {
            const token = localStorage.getItem("token");

            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// The AuthProvider registers a handler so an expired/invalid token logs the
// user out (the backend answers 401 for those) without a circular import.
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
}

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;

        if (status === 401 && !isPublicRequest(error.config?.url) && unauthorizedHandler) {
            unauthorizedHandler();
        }

        return Promise.reject(error);
    }
);

// Turns any axios error into a message that is safe and useful to show.
// Backend error bodies are { "error": "message" } (GlobalExceptionHandler) or
// the default Spring error JSON, which also has a string "error" field.
export function getErrorMessage(err, fallback = "Something went wrong. Please try again.") {
    if (!err) return fallback;

    if (err.code === "ECONNABORTED") {
        return "The server took too long to respond. Please try again.";
    }

    if (!err.response) {
        return "Cannot reach the server. Make sure the backend is running and try again.";
    }

    const { status, data } = err.response;

    if (data && typeof data === "object" && typeof data.error === "string" && data.error) {
        // Spring's default 401/403 bodies say "Unauthorized"/"Forbidden" - friendlier below
        if (status !== 401 && status !== 403) return data.error;
    }

    if (typeof data === "string" && data.trim()) return data;

    switch (status) {
        case 400: return "The request was not valid. Please check the details and try again.";
        case 401: return "Your session has expired. Please sign in again.";
        case 403: return "You do not have permission to perform this action.";
        case 404: return "The requested record was not found.";
        case 500: return "The server hit an unexpected error. Please try again later.";
        default: return fallback;
    }
}

export default api;
