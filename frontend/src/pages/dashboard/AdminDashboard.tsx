import React from 'react';
import { Calendar, Users, Shield, TrendingUp, LogOut, Compass } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { GlassCard } from '../../components/common/GlassCard';
import { Footer } from '../../components/layout/Footer';

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();

  const stats = [
    { label: 'Total Students', value: '1,240', icon: Users, color: 'text-blue-400 bg-blue-500/10', sub: '+12 this month' },
    { label: 'Campus Buildings', value: '42', icon: Compass, color: 'text-cyan-400 bg-cyan-500/10', sub: 'All mapped' },
    { label: 'Events This Month', value: '8', icon: Calendar, color: 'text-purple-400 bg-purple-500/10', sub: 'Active events' },
    { label: 'System Health', value: '98%', icon: Shield, color: 'text-green-400 bg-green-500/10', sub: 'Operational' },
  ];

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-navy-900 text-white flex flex-col pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-grow">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Admin Dashboard</h1>
            <p className="text-gray-400 text-sm mt-1">Campus management and administration controls.</p>
          </div>
          <div className="flex items-center space-x-3">
            <Button outline onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" /> Logout
            </Button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((stat, i) => (
            <GlassCard key={stat.label} delay={i * 0.05}>
              <div className="flex justify-between items-start mb-4">
                <div className={`w-10 h-10 rounded-xl ${stat.color} flex items-center justify-center`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <div className="text-right">
                  <div className="text-xs font-medium text-gray-400 uppercase tracking-wider">{stat.label}</div>
                  <div className="text-2xl font-bold text-white">{stat.value}</div>
                </div>
              </div>
              <div className="flex items-center space-x-1">
                <TrendingUp className="w-3 h-3 text-green-400" />
                <span className="text-xs font-medium text-green-400">{stat.sub}</span>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Management Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-navy-950 rounded-3xl border border-white/10 p-6">
              <h3 className="text-lg font-bold text-white mb-4">Location Management</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-gray-400 uppercase">
                      <th className="pb-3 font-medium text-white">Building</th>
                      <th className="pb-3 font-medium text-white">Category</th>
                      <th className="pb-3 font-medium text-white">Status</th>
                      <th className="pb-3 text-right font-medium text-white">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {[
                      { name: 'Campus Library', cat: 'Academic', status: 'Active' },
                      { name: 'Science Lab', cat: 'Laboratory', status: 'Active' },
                      { name: 'Cafeteria West', cat: 'Canteen', status: 'Maintenance' },
                      { name: 'Main Auditorium', cat: 'Auditorium', status: 'Active' },
                      { name: 'Student Center', cat: 'Student Life', status: 'Active' },
                    ].map((b) => (
                      <tr key={b.name} className="text-sm">
                        <td className="py-3 text-white">{b.name}</td>
                        <td className="py-3 text-gray-300">{b.cat}</td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            b.status === 'Active' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'
                          }`}>{b.status}</span>
                        </td>
                        <td className="py-3 text-right">
                          <Button outline size="sm" className="w-auto">
                            Edit <Link to={`/locations/${b.name.toLowerCase().replace(' ', '-')}`} className="ml-1">Details</Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-navy-950 rounded-3xl border border-white/10 p-6">
              <h3 className="text-lg font-bold text-white mb-4">Recent Activity</h3>
              <div className="space-y-4">
                {[
                  { actor: 'Alex Johnson', action: 'Uploaded campus memory', time: '2h ago' },
                  { actor: 'Sarah Connor', action: 'Registered for Tech Symposium', time: '5h ago' },
                  { actor: 'System', action: 'Location data synced', time: '1d ago' },
                ].map((act, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-navy-900 border border-white/5">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-blue-600/20 flex items-center justify-center text-blue-400 text-xs font-bold">
                        {act.actor.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm text-white font-medium">{act.actor}</p>
                        <p className="text-xs text-gray-400">{act.action}</p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-500">{act.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Admin Actions */}
          <div className="space-y-4">
            <Button primary className="w-full justify-center py-4" onClick={() => alert('User management opened')}>
              <Users className="w-5 h-5 mr-3" /> Manage Users & Roles
            </Button>
            <Button primary className="w-full justify-center py-4" onClick={() => alert('Location manager opened')}>
              <Compass className="w-5 h-5 mr-3" /> Manage Campus Locations
            </Button>
            <Button primary className="w-full justify-center py-4" onClick={() => alert('Event manager opened')}>
              <Calendar className="w-5 h-5 mr-3" /> Manage Campus Events
            </Button>
            <Button outline className="w-full justify-center py-4" onClick={() => alert('Reports opened')}>
              <TrendingUp className="w-5 h-5 mr-3" /> Export Campus Reports
            </Button>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};
