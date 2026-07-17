import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

// Access token kept only in module-level memory — NEVER localStorage —
// so an XSS payload can't read it off disk/storage. It's lost on hard
// refresh by design; the interceptor below silently re-derives it from
// the httpOnly refresh cookie.
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

// The refresh/logout endpoints require this header (double-submit CSRF
// cookie pattern) in addition to the httpOnly refresh cookie itself.
export function getCsrfToken(): string | null {
  const match = document.cookie.match(/(?:^|; )bp_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:4000/api",
  withCredentials: true, // sends the httpOnly refresh cookie
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  // Cookie-authenticated routes (not Bearer-token-authenticated) need the
  // CSRF header attached automatically, wherever they're called from.
  if (config.url?.includes("/auth/refresh") || config.url?.includes("/auth/logout")) {
    config.headers["X-CSRF-Token"] = getCsrfToken() ?? "";
  }
  return config;
});

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const res = await axios.post(
    `${api.defaults.baseURL}/auth/refresh`,
    {},
    { withCredentials: true, headers: { "X-CSRF-Token": getCsrfToken() ?? "" } }
  );
  const newToken = res.data.accessToken as string;
  setAccessToken(newToken);
  return newToken;
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !original._retry && !original.url?.includes("/auth/")) {
      original._retry = true;
      try {
        // Coalesce concurrent 401s into a single refresh call.
        refreshPromise ??= refreshAccessToken().finally(() => (refreshPromise = null));
        const newToken = await refreshPromise;
        original.headers = original.headers ?? {};
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch (refreshError) {
        setAccessToken(null);
        window.location.href = "/login";
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
