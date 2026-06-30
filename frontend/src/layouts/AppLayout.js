import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../store/auth";
import { LayoutDashboard, FolderGit2, LogOut, Cpu, Terminal, Brain } from "lucide-react";

const NavItem = ({ to, icon: Icon, label, testId }) => (
  <NavLink
    to={to}
    data-testid={testId}
    className={({ isActive }) =>
      `flex items-center gap-3 px-4 py-2.5 text-sm transition-colors border-l-2 ${
        isActive
          ? "bg-white/10 text-white border-[#00E5FF]"
          : "text-white/60 hover:text-white hover:bg-white/5 border-transparent"
      }`
    }
  >
    <Icon size={16} />
    <span>{label}</span>
  </NavLink>
);

export default function AppLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const onLogout = () => { logout(); nav("/login"); };

  return (
    <div className="min-h-screen flex bg-[#0A0A0A] text-white">
      <aside className="w-60 shrink-0 bg-[#0A0A0A] border-r border-white/10 flex flex-col" data-testid="sidebar">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-sm bg-[#00E5FF] text-black flex items-center justify-center pulse-accent">
              <Terminal size={14} strokeWidth={2.5} />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight" style={{ fontFamily: "Chivo" }}>CodeOS</div>
              <div className="text-[10px] text-white/40 mono uppercase tracking-widest">AI for Software</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 py-4">
          <div className="px-4 mb-2 text-[10px] uppercase tracking-[0.18em] text-white/30 mono">Workspace</div>
          <NavItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" testId="nav-dashboard" />
          <NavItem to="/repositories" icon={FolderGit2} label="Repositories" testId="nav-repositories" />
          <NavItem to="/memory" icon={Brain} label="Engineering Memory" testId="nav-memory" />
        </nav>

        <div className="px-4 py-3 border-t border-white/10 text-xs">
          <div className="flex items-center gap-2 mb-2 text-white/70">
            <div className="w-6 h-6 rounded-sm bg-white/10 flex items-center justify-center text-[10px]">
              {(user?.name || user?.email || "U").slice(0, 1).toUpperCase()}
            </div>
            <div className="truncate" data-testid="user-email">{user?.email}</div>
          </div>
          <button
            data-testid="logout-button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2 border border-white/10 hover:border-white/30 text-white/70 hover:text-white transition-colors rounded-sm"
          >
            <LogOut size={12} /> Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="border-b border-white/10 h-12 flex items-center px-6 text-xs text-white/40 mono">
          <Cpu size={12} className="mr-2" />
          <span>codeos-ai // {user?.email}</span>
          <span className="ml-auto text-white/30">v0.1.0</span>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
