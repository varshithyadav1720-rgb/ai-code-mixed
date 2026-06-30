import axios from "axios";

// Vite exposes env vars prefixed with `VITE_` on `import.meta.env`.
const BACKEND = import.meta.env.VITE_BACKEND_URL || "";
export const API = `${BACKEND}/api`;

// `withCredentials: true` ensures the HttpOnly auth cookie issued by the
// backend on signup / login is sent on every subsequent request. We no
// longer store the JWT in localStorage (which would be readable by any
// successful XSS).
export const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401 && !window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);
