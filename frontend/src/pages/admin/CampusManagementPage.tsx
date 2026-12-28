import React, { useState, useEffect } from 'react';
import { Building2, Plus, MapPin, Users, Edit3, Trash2, Shield, Search, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { GlassCard } from '../../components/common/GlassCard';
import { api } from '../../api/client';
import toast from 'react-hot-toast';

export const CampusManagementPage: React.FC = () => {
  const [campuses, setCampuses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCampus, setEditingCampus] = useState<any | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    short_name: '',
    description: '',
    institution_name: '',
    address: '',
    city: '',
    state: '',
    country: 'India',
    postal_code: '',
    latitude: '',
    longitude: '',
    boundary_coordinates: '',
    contact_email: '',
    contact_phone: '',
    website: '',
    logo_url: '',
    default_zoom: 17,
    is_active: true,
  });

  const [selectedCampusId, setSelectedCampusId] = useState<number | null>(null);
  const [administrators, setAdministrators] = useState<any[]>([]);
  const [allAdmins, setAllAdmins] = useState<any[]>([]);
  const [selectedAdminId, setSelectedAdminId] = useState('');

  useEffect(() => {
    fetchCampuses();
  }, [search]);

  const fetchCampuses = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/campuses/', { params: { search } });
      setCampuses(res.data.campuses || []);
    } catch (err: any) {
      toast.error(err.response?.data?.msg || 'Failed to load campuses');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingCampus(null);
    setFormData({
      name: '',
      short_name: '',
      description: '',
      institution_name: '',
      address: '',
      city: '',
      state: '',
      country: 'India',
      postal_code: '',
      latitude: '',
      longitude: '',
      boundary_coordinates: '',
      contact_email: '',
      contact_phone: '',
      website: '',
      logo_url: '',
      default_zoom: 17,
      is_active: true,
    });
    setShowModal(true);
  };

  const handleOpenEdit = (campus: any) => {
    setEditingCampus(campus);
    setFormData({
      name: campus.name || '',
      short_name: campus.short_name || '',
      description: campus.description || '',
      institution_name: campus.institution_name || '',
      address: campus.address || '',
      city: campus.city || '',
      state: campus.state || '',
      country: campus.country || 'India',
      postal_code: campus.postal_code || '',
      latitude: campus.latitude || '',
      longitude: campus.longitude || '',
      boundary_coordinates: campus.boundary_coordinates || '',
      contact_email: campus.contact_email || '',
      contact_phone: campus.contact_phone || '',
      website: campus.website || '',
      logo_url: campus.logo_url || '',
      default_zoom: campus.default_zoom || 17,
      is_active: campus.is_active ?? true,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCampus) {
        await api.put(`/api/campuses/${editingCampus.id}`, formData);
        toast.success('Campus updated successfully');
      } else {
        await api.post('/api/campuses/', formData);
        toast.success('Campus created successfully');
      }
      setShowModal(false);
      fetchCampuses();
    } catch (err: any) {
      toast.error(err.response?.data?.msg || 'Operation failed');
    }
  };

  const handleToggleStatus = async (id: number) => {
    try {
      await api.patch(`/api/campuses/${id}/status`);
      toast.success('Campus status updated');
      fetchCampuses();
    } catch (err: any) {
      toast.error(err.response?.data?.msg || 'Failed to update status');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this campus?')) return;
    try {
      await api.delete(`/api/campuses/${id}`);
      toast.success('Campus deleted successfully');
      fetchCampuses();
    } catch (err: any) {
      toast.error(err.response?.data?.msg || 'Failed to delete campus');
    }
  };

  const handleOpenAdmins = async (campusId: number) => {
    setSelectedCampusId(campusId);
    try {
      const res = await api.get(`/api/campuses/${campusId}/administrators`);
      setAdministrators(res.data.administrators || []);

      const usersRes = await api.get('/api/users/', { params: { role: 'admin' } });
      setAllAdmins(usersRes.data.users || []);
    } catch (err: any) {
      toast.error('Failed to load administrators');
    }
  };

  const handleAssignAdmin = async () => {
    if (!selectedCampusId || !selectedAdminId) return;
    try {
      await api.post(`/api/campuses/${selectedCampusId}/administrators`, { user_id: Number(selectedAdminId) });
      toast.success('Administrator assigned successfully');
      handleOpenAdmins(selectedCampusId);
      setSelectedAdminId('');
    } catch (err: any) {
      toast.error(err.response?.data?.msg || 'Failed to assign administrator');
    }
  };

  const handleRemoveAdmin = async (userId: number) => {
    if (!selectedCampusId) return;
    try {
      await api.delete(`/api/campuses/${selectedCampusId}/administrators/${userId}`);
      toast.success('Administrator removed successfully');
      handleOpenAdmins(selectedCampusId);
    } catch (err: any) {
      toast.error(err.response?.data?.msg || 'Failed to remove administrator');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <Building2 className="w-8 h-8 text-cyan-400" /> Multi-Campus Management
          </h1>
          <p className="text-gray-400 text-sm mt-1">Create and manage institutional campuses, boundaries, and assigned administrators.</p>
        </div>
        <Button primary onClick={handleOpenCreate}>
          <Plus className="w-4 h-4 mr-2" /> Add New Campus
        </Button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-navy-950 rounded-2xl border border-white/10 p-4 mb-6 flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search campuses by name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-navy-900 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Campuses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {campuses.map((campus) => (
          <GlassCard key={campus.id} className="flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-3">
                <span className="text-xs font-bold uppercase tracking-wider bg-cyan-500/10 text-cyan-400 px-2.5 py-1 rounded-lg border border-cyan-500/20">
                  {campus.short_name}
                </span>
                <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${campus.is_active ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                  {campus.is_active ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                  {campus.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <h3 className="text-lg font-bold text-white mb-1">{campus.name}</h3>
              <p className="text-xs text-gray-400 mb-4">{campus.institution_name || campus.city || 'Campus Institution'}</p>

              <div className="space-y-2 text-xs text-gray-300 mb-6">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{campus.address || `${campus.latitude}, ${campus.longitude}`}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-4 border-t border-white/10">
              <Button size="sm" outline className="flex-1" onClick={() => handleOpenEdit(campus)}>
                <Edit3 className="w-3.5 h-3.5 mr-1" /> Edit
              </Button>
              <Button size="sm" outline className="flex-1" onClick={() => handleOpenAdmins(campus.id)}>
                <Shield className="w-3.5 h-3.5 mr-1" /> Admins
              </Button>
              <Button size="sm" outline className="text-red-400 border-red-500/20 hover:bg-red-500/10" onClick={() => handleDelete(campus.id)}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </GlassCard>
        ))}
        {campuses.length === 0 && !loading && (
          <div className="col-span-full text-center py-12 text-gray-400">
            No campuses found. Click "Add New Campus" to create one.
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-navy-950 border border-white/10 rounded-3xl max-w-2xl w-full p-6 my-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">
                {editingCampus ? 'Edit Campus' : 'Create New Campus'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Campus Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Campus Code (Short Name) *</label>
                  <input
                    type="text"
                    required
                    value={formData.short_name}
                    onChange={(e) => setFormData({ ...formData, short_name: e.target.value })}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Institution Name</label>
                  <input
                    type="text"
                    value={formData.institution_name}
                    onChange={(e) => setFormData({ ...formData, institution_name: e.target.value })}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Latitude *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.latitude}
                    onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Longitude *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.longitude}
                    onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Boundary Coordinates (GeoJSON Polygon or JSON array)</label>
                <textarea
                  rows={2}
                  value={formData.boundary_coordinates}
                  onChange={(e) => setFormData({ ...formData, boundary_coordinates: e.target.value })}
                  placeholder="[[lat, lng], [lat, lng], ...]"
                  className="w-full bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white font-mono focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <Button outline type="button" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button primary type="submit">{editingCampus ? 'Save Changes' : 'Create Campus'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Administrators Management Modal */}
      {selectedCampusId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-navy-950 border border-white/10 rounded-3xl max-w-lg w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Manage Campus Administrators</h2>
              <button onClick={() => setSelectedCampusId(null)} className="text-gray-400 hover:text-white">
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-3 mb-6 max-h-60 overflow-y-auto">
              {administrators.map((admin) => (
                <div key={admin.id} className="flex justify-between items-center p-3 bg-navy-900 rounded-xl border border-white/5">
                  <div>
                    <div className="text-sm font-medium text-white">{admin.name}</div>
                    <div className="text-xs text-gray-400">{admin.email}</div>
                  </div>
                  <Button size="sm" outline className="text-red-400 border-red-500/20 hover:bg-red-500/10" onClick={() => handleRemoveAdmin(admin.id)}>
                    Remove
                  </Button>
                </div>
              ))}
              {administrators.length === 0 && (
                <p className="text-xs text-gray-500 text-center py-4">No administrators assigned to this campus.</p>
              )}
            </div>

            <div className="border-t border-white/10 pt-4">
              <label className="block text-xs font-medium text-gray-400 mb-2">Assign Administrator</label>
              <div className="flex gap-2">
                <select
                  value={selectedAdminId}
                  onChange={(e) => setSelectedAdminId(e.target.value)}
                  className="flex-1 bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="">Select admin user...</option>
                  {allAdmins.map((adm) => (
                    <option key={adm.id} value={adm.id}>{adm.full_name || adm.username} ({adm.email})</option>
                  ))}
                </select>
                <Button primary onClick={handleAssignAdmin} disabled={!selectedAdminId}>Assign</Button>
              </div>
            </div>

            <div className="flex justify-end pt-6">
              <Button outline onClick={() => setSelectedCampusId(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};