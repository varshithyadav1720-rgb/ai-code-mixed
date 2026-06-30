import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./store/auth";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import Repositories from "./pages/Repositories";
import RepoDetail from "./pages/RepoDetail";
import MemoryPage from "./pages/MemoryPage";
import AppLayout from "./layouts/AppLayout";
import { toast } from "sonner";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-white/40 text-sm">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function GoogleCallback() {
  const navigate = useNavigate();
  const { googleExchange } = useAuth();
  useEffect(() => {
    const fragment = window.location.hash;
    const sid = new URLSearchParams(fragment.replace(/^#/, "?")).get("session_id");
    if (!sid) { navigate("/login"); return; }
    googleExchange(sid)
      .then(() => { toast.success("Signed in with Google"); navigate("/dashboard"); })
      .catch((e) => { toast.error("Google sign-in failed"); navigate("/login"); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div className="min-h-screen flex items-center justify-center text-white/40 text-sm">Completing Google sign-in…</div>;
}

export default function App() {
  const { init, loading } = useAuth();
  const location = useLocation();
  useEffect(() => { init(); /* eslint-disable-next-line */ }, []);

  if (loading && location.pathname !== "/login" && location.pathname !== "/auth/callback") {
    return <div className="min-h-screen flex items-center justify-center text-white/40 text-sm">Booting CodeOS AI…</div>;
  }

  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route path="/auth/callback" element={<GoogleCallback />} />
      <Route element={<Protected><AppLayout /></Protected>}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/repositories" element={<Repositories />} />
        <Route path="/repositories/:id" element={<RepoDetail />} />
        <Route path="/memory" element={<MemoryPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
