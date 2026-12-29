import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, User, Building2, LogOut, Mail, Phone, Globe } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { GlassCard } from '../../components/common/GlassCard';

export const AdminSettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const userRaw = localStorage.getItem('user');
  const user = userRaw ? JSON.parse(userRaw) : null;

  const [tab, setTab] = useState<'profile' | 'security' | 'campus' | 'system'>('profile');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const tabs = [
    { key: 'profile', label: 'Profile', icon: User },
    { key: 'security', label: 'Security', icon: Shield },
    { key: 'campus', label: 'Campus', icon: Building2 },
    { key: 'system', label: 'System', icon: Globe },
  ];

  return (
    <div className="min-h-screen bg-navy-900 text-white p-4 md:p-8">
      <GlassCard className="mb-6 p-6">
        <div className="flex items-center gap-3 mb-1">
          <Shield className="w-5 h-5 text-cyan-400" />
          <h1 className="text-xl font-bold text-white">Admin Settings</h1>
        </div>
        <p className="text-gray-400 text-sm">Manage your administrator account and system preferences.</p>
      </GlassCard>

      <div className="flex gap-4 mb-6">
        <div className="hidden md:flex flex-col w-24">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key as any)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                tab === t.key
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <t.icon className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:block">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="flex-1">
          {tab === 'profile' && (
            <GlassCard className="p-6">
              <h2 className="text-lg font-bold text-white mb-4">Profile</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Username</label>
                  <p className="text-sm text-white">{user?.username || '—'}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Email</label>
                  <p className="text-sm text-white">{user?.email || '—'}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Role</label>
                  <p className="text-sm text-white capitalize">{user?.role || '—'}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Full name</label>
                  <p className="text-sm text-white">{user?.full_name || '—'}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Status</label>
                  <p className="text-sm text-green-400">{user?.is_active ? 'Active' : 'Inactive'}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Member since</label>
                  <p className="text-sm text-white">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}</p>
                </div>
              </div>
            </GlassCard>
          )}
          {tab === 'security' && (
            <GlassCard className="p-6">
              <h2 className="text-lg font-bold text-white mb-4">Security</h2>
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-navy-900 border border-white/5">
                  <p className="text-sm text-gray-300 mb-1">Change password</p>
                  <p className="text-xs text-gray-500">Update your account password.</p>
                </div>
                <div className="p-4 rounded-xl bg-navy-900 border border-white/5">
                  <p className="text-sm text-gray-300 mb-1">Active sessions</p>
                  <p className="text-xs text-gray-500">No active sessions other than current.</p>
                </div>
              </div>
              <Button outline size="sm" onClick={handleLogout} className="mt-4 text-red-400 border-red-500/20 hover:bg-red-500/10">
                <LogOut className="w-4 h-4 mr-2" /> Log out of all sessions
              </Button>
            </GlassCard>
          )}
          {tab === 'campus' && (
            <GlassCard className="p-6">
              <h2 className="text-lg font-bold text-white mb-4">Campus Management</h2>
              <p className="text-gray-400 text-sm mb-4">
                View and manage campuses you administer. Use the navigation to create or edit campuses.
              </p>
              <Link to="/admin/campuses" className="text-cyan-400 hover:text-cyan-300 text-sm font-medium">
                Go to Campus Management <span className="ml-1">→</span>
              </Link>
            </GlassCard>
          )}
          {tab === 'system' && (
            <GlassCard className="p-6">
              <h2 className="text-lg font-bold text-white mb-4">System Preferences</h2>
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-navy-900 border border-white/5 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-300">Email notifications</p>
                    <p className="text-xs text-gray-500">Receive admin activity alerts by email.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <span className="w-10 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></span>
                  </label>
                </div>
                <div className="p-4 rounded-xl bg-navy-900 border border-white/5 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-300">Audit log alerts</p>
                    <p className="text-xs text-gray-500">Notify on critical administrative actions.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" checked />
                    <span className="w-10 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></span>
                  </label>
                </div>
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSettingsPage;
