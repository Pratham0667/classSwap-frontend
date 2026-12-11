import { NavLink, Outlet } from "react-router-dom";
import { Bell, CalendarDays, LayoutDashboard, LogOut, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/timetable", label: "Timetable", icon: CalendarDays },
  { to: "/inbox", label: "Requests", icon: Bell },
  { to: "/profile", label: "Profile", icon: UserRound },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <aside className="w-full border-b border-slate-200 bg-white p-4 md:min-h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="mb-6 text-xl font-bold text-indigo-700">ClassSwap</div>
        <nav className="flex gap-2 overflow-x-auto md:flex-col">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${isActive ? "bg-indigo-50 font-semibold text-indigo-700" : "text-slate-600 hover:bg-slate-100"}`}>
              <Icon size={18} />{label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <span className="font-medium text-slate-700">ClassSwap Portal</span>
          <div className="flex items-center gap-3 text-sm text-slate-600">
            <span>{user?.name ?? "Signed-in user"}</span>
            <button onClick={logout} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-slate-100" type="button"><LogOut size={16} />Logout</button>
          </div>
        </header>
        <main><Outlet /></main>
      </div>
    </div>
  );
}
