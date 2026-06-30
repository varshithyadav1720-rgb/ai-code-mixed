import { create } from "zustand";
import { api } from "../lib/api";

export const useAuth = create((set, get) => ({
  user: null,
  token: localStorage.getItem("codeos_token"),
  loading: true,

  init: async () => {
    const token = localStorage.getItem("codeos_token");
    if (!token) { set({ loading: false }); return; }
    try {
      const r = await api.get("/auth/me");
      set({ user: r.data.user, token, loading: false });
    } catch {
      localStorage.removeItem("codeos_token");
      set({ user: null, token: null, loading: false });
    }
  },

  login: async (email, password) => {
    const r = await api.post("/auth/login", { email, password });
    localStorage.setItem("codeos_token", r.data.token);
    set({ user: r.data.user, token: r.data.token });
    return r.data.user;
  },

  signup: async (email, password, name) => {
    const r = await api.post("/auth/signup", { email, password, name });
    localStorage.setItem("codeos_token", r.data.token);
    set({ user: r.data.user, token: r.data.token });
    return r.data.user;
  },

  googleExchange: async (sessionId) => {
    const r = await api.post("/auth/google", { session_id: sessionId });
    localStorage.setItem("codeos_token", r.data.token);
    set({ user: r.data.user, token: r.data.token });
    return r.data.user;
  },

  logout: () => {
    localStorage.removeItem("codeos_token");
    set({ user: null, token: null });
  },
}));
