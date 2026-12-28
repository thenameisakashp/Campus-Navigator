import React, { useState, useEffect } from 'react';
import { Compass, MapPin, Calendar, Users, Shield, TrendingUp, LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { GlassCard } from '../../components/common/GlassCard';
import { Footer } from '../../components/layout/Footer';
import { api } from '../../api/client';
import toast from 'react-hot-toast';

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const userRaw = localStorage.getItem('user');
  const user = userRaw ? JSON.parse(userRaw) : null;

  // Stats
  const [stats, setStats] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [gallerySubmissions, setGallerySubmissions] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{ id?: number; type: 'event' | 'gallery' | 'comment' } | null>(null);

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    fetchStats();
    fetchLocations();
    fetchEvents();
    fetchGallerySubmissions();
    fetchNotifications();
  }, [token]);

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/dashboard-stats');
      setStats(res.data || []);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to load stats');
    }
  };

  const fetchLocations = async () => {
    try {
      const res = await api.get('/api/locations');
      setLocations(res.data || []);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to load locations');
    }
  };

  const fetchEvents = async () => {
    try {
      const res = await api.get('/api/events?published=true');
      setEvents(res.data || []);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to load events');
    }
  };

  const fetchGallerySubmissions = async () => {
    try {
      const res = await api.get('/api/gallery/', {
        params: { status: 'pending', per_page: 20 },
      });
      setGallerySubmissions(res.data?.submissions || []);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to load gallery submissions');
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/api/notifications/', {
        params: { per_page: 10 },
      });
      setNotifications(res.data?.notifications || []);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to load notifications');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleDeleteEvent = async (eventId: number) => {
    if (!confirm('Cancel this event?')) return;
    try {
      await api.delete(`/api/events/${eventId}`);
      toast.success('Event cancelled successfully');
      fetchEvents();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to cancel event');
    }
  };

  const handleModerateGallery = async (submissionId: number, action: 'approve' | 'reject') => {
    try {
      const res = await api.post(`/api/gallery/${submissionId}/moderate`, { action });
      toast.success(`Gallery submission ${action === 'approve' ? 'approved' : 'rejected'}`);
      fetchGallerySubmissions();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Moderation failed');
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!confirm('Delete this comment?')) return;
    try {
      await api.delete(`/api/gallery/comments/${commentId}`);
      toast.success('Comment deleted');
      fetchGallerySubmissions();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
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
            <GlassCard key={stat.id} delay={i * 0.05}>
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
          {/* Locations Management */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-navy-950 rounded-3xl border border-white/10 p-6">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                <MapPin className="w-5 h-5 text-cyan-400" /> Campus Locations
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-gray-400 uppercase">
                      <th className="pb-3 font-medium text-white">Building</th>
                      <th className="pb-3 font-medium text-white">Category</th>
                      <th className="pb-3 font-medium text-white">Coordinates</th>
                      <th className="pb-3 text-right font-medium text-white">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {locations.map((loc, i) => (
                      <tr key={loc.id} className="text-sm">
                        <td className="py-3 text-white">{loc.name}</td>
                        <td className="py-3 text-gray-300">{loc.category_name || 'Uncategorized'}</td>
                        <td className="py-3 text-gray-300">{loc.latitude?.toFixed(4)}, {loc.longitude?.toFixed(4)}</td>
                        <td className="py-3 text-right">
                          <Button outline size="sm" className="w-auto">
                            <Link to={`/locations/${loc.name.toLowerCase().replace(' ', '-')}`} className="ml-1">Details</Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-navy-950 rounded-3xl border border-white/10 p-6">
              <h3 className="text-lg font-bold text-white mb-4">Recent Gallery Submissions (Pending)</h3>
              <div className="space-y-4">
                {gallerySubmissions.map((sub, i) => (
                  <div key={sub.id} className="p-4 rounded-xl bg-navy-900 border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="text-white font-medium text-sm">{sub.title}</h4>
                        <p className="text-xs text-gray-500">{sub.category || 'Uncategorized'}</p>
                        <p className="text-xs text-gray-400">By {sub.full_name || 'Unknown'}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-medium text-cyan-400">{sub.submitted_at}</span>
                        <span className="text-xs text-gray-400 ml-2">({sub.like_count} likes, {sub.comment_count} comments)</span>
                      </div>
                    </div>
                    <div className="flex space-x-2 mt-3">
                      <Button
                        size="sm"
                        onClick={() => handleModerateGallery(sub.id, 'approve')}
                        className="flex-1 bg-green-600/20 border border-green-500/30 text-green-400 hover:bg-green-600/30"
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleModerateGallery(sub.id, 'reject')}
                        className="flex-1 bg-red-600/20 border border-red-500/30 text-red-400 hover:bg-red-600/30"
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
                {gallerySubmissions.length === 0 && (
                  <p className="text-xs text-gray-500">No pending submissions</p>
                )}
              </div>
            </div>
          </div>

          {/* Events Management */}
          <div className="bg-navy-950 rounded-3xl border border-white/10 p-6">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-cyan-400" /> Campus Events
            </h3>
            <div className="space-y-4">
              {events.map((ev, i) => (
                <div key={ev.id} className="p-4 rounded-xl bg-navy-900 border border-white/5 hover:border-white/10 transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="text-white font-medium text-sm">{ev.title}</h4>
                      <p className="text-xs text-gray-500">{ev.category || 'Uncategorized'}</p>
                      <p className="text-xs text-gray-400">Status: {ev.status}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-medium text-cyan-400">{ev.date}</span>
                      <span className="text-xs text-gray-400 ml-2">Cap: {ev.capacity}</span>
                    </div>
                  </div>
                  <div className="flex space-x-2 mt-3">
                    {user?.role === 'admin' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleDeleteEvent(ev.id)}
                          className="flex-1 bg-red-600/20 border border-red-500/30 text-red-400 hover:bg-red-600/30"
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {events.length === 0 && (
                <p className="text-xs text-gray-500">No events found</p>
              )}
            </div>
          </div>

          {/* Announcements */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-navy-950 rounded-3xl border border-white/10 p-6 h-fit sticky top-24">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                <Shield className="w-5 h-5 text-blue-400" /> Announcements
              </h3>
              <div className="space-y-4">
                {notifications.map((ann, i) => (
                  <div key={ann.id} className="p-4 rounded-xl bg-navy-900 border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-bold uppercase text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">{ann.type || 'Notice'}</span>
                      <span className="text-xs text-gray-500">{ann.date || ''}</span>
                    </div>
                    <h4 className="text-white font-medium text-sm mb-2">{ann.message || 'No announcement'}</h4>
                    <p className="text-xs text-gray-300 line-clamp-2">{ann.short_message || ''}</p>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <p className="text-xs text-gray-500">No announcements</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Admin Actions */}
        <div className="mt-8 space-y-4">
          <Button primary className="w-full justify-center py-4" onClick={() => navigate('/users')}>
            <Users className="w-5 h-5 mr-3" /> Manage Users & Roles
          </Button>
          <Button primary className="w-full justify-center py-4" onClick={() => navigate('/locations')}>
            <Compass className="w-5 h-5 mr-3" /> Manage Campus Locations
          </Button>
          <Button primary className="w-full justify-center py-4" onClick={() => navigate('/events')}>
            <Calendar className="w-5 h-5 mr-3" /> Manage Campus Events
          </Button>
          <Button outline className="w-full justify-center py-4" onClick={() => window.open('/export-reports', '_blank')}>
            <TrendingUp className="w-5 h-5 mr-3" /> Export Campus Reports
          </Button>
        </div>
      </div>
      <Footer />
    </div>
  );
};