import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  FileText,
  Settings as SettingsIcon,
  Shield,
  LogOut,
} from 'lucide-react';

const navItems = [
  { key: 'dashboard', label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { key: 'analytics', label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
  { key: 'audit-logs', label: 'Audit Logs', href: '/admin/audit-logs', icon: FileText },
  { key: 'settings', label: 'Settings', href: '/admin/settings', icon: SettingsIcon },
] as const;

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-navy-950 border-r border-white/10 flex flex-col h-screen">
      {/* Brand */}
      <div className="flex items-center gap-2 px-6 py-5 border-b border-white/10">
        <Shield className="w-5 h-5 text-cyan-400" />
        <span className="font-bold text-lg text-white tracking-tight">Admin</span>
      </div>

      {/* SYSTEM group */}
      <div className="px-6 py-4">
        <h2 className="px-2 text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-5">
          System
        </h2>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.key}
                to={item.href}
                onClick={() => {}}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Spacer + logout */}
      <div className="mt-auto pt-6 border-t border-white/10">
        <div className="px-6 pb-6">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>
    </aside>
  );
};
