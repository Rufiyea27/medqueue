import { NavLink, useNavigate } from 'react-router-dom';
import {
  Stethoscope,
  LayoutDashboard,
  Users,
  UserCog,
  Calendar,
  UserCheck,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';

const NAV_ITEMS = {
  SUPER_ADMIN: [
    { label: 'Analytics', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Manage Doctors', to: '/admin/doctors', icon: UserCog },
  ],
  DOCTOR: [
    { label: 'Dashboard', to: '/doctor/dashboard', icon: LayoutDashboard },
    { label: 'Appointments', to: '/doctor/appointments', icon: Calendar },
    { label: 'My Patients', to: '/doctor/patients', icon: Users },
    { label: 'My Receptionists', to: '/doctor/receptionists', icon: UserCheck },
    { label: 'Profile & Schedule', to: '/doctor/profile', icon: Settings },
  ],
  RECEPTIONIST: [
    { label: 'Live Clinic Desk', to: '/receptionist/dashboard', icon: LayoutDashboard },
  ],
};

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = NAV_ITEMS[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold leading-none text-slate-900">
                Med<span className="text-teal-600">Queue</span>
              </p>
              <p className="mt-0.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                {user?.role?.replace('_', ' ')}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close Sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {links.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User Footer */}
        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 truncate">
            <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}