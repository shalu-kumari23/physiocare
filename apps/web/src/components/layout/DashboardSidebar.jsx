import { Link, NavLink, useNavigate } from "react-router-dom";
import { Activity, Home, LogOut } from "lucide-react";
import useAuth from "../../hooks/useAuth.js";
import Badge from "../common/Badge.jsx";
import Button from "../common/Button.jsx";

export default function DashboardSidebar({ title, navItems, onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <aside className="flex h-full flex-col justify-between border-r border-slate-200 bg-white p-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Activity className="h-5 w-5" />
            </span>
            <div>
              <span className="text-lg font-bold text-slate-900">
                Physio<span className="text-teal-600">Care</span>
              </span>
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {title}
              </p>
            </div>
          </Link>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
          <p className="truncate text-sm font-semibold text-slate-900">
            {user?.fullName}
          </p>
          <p className="truncate text-xs text-slate-500">{user?.email}</p>
          <div className="mt-2">
            <Badge variant="teal" className="capitalize">
              {user?.role}
            </Badge>
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-teal-50 text-teal-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`
                }
              >
                {Icon && <Icon className="h-4 w-4 shrink-0" />}
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-100 pt-4">
        <Link to="/" onClick={onNavigate} className="block">
          <Button variant="ghost" size="sm" className="w-full justify-start">
            <Home className="h-4 w-4" />
            Public Website
          </Button>
        </Link>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="w-full justify-start text-rose-600 hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
