import axios from "axios";

// Vite exposes env vars prefixed with `VITE_` on `import.meta.env`.
const BACKEND = import.meta.env.VITE_BACKEND_URL || "";
export const API = `${BACKEND}/api`;

export const api = axios.create({ baseURL: API });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("codeos_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401 && !window.location.pathname.startsWith("/login")) {
      localStorage.removeItem("codeos_token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);
