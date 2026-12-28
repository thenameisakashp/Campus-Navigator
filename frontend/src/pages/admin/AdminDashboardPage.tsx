import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Building2,
  ShieldCheck,
  Activity,
  Search,
  MapPin,
  CheckCircle,
  XCircle,
  Clock,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { GlassCard } from '../../components/common/GlassCard';
import { StatCard } from '../../components/admin/StatCard';
import { api } from '../../api/client';
import { adminService } from '../../services/adminService';
import toast from 'react-hot-toast';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const COLORS = ['#06b6d4', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#10b981'];

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const userRaw = localStorage.getItem('user');
  const user = userRaw ? JSON.parse(userRaw) : null;

  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'campuses' | 'buildings' | 'verification'>('overview');

  // monitoring data
  const [campuses, setCampuses] = useState<any[]>([]);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [pendingBuildings, setPendingBuildings] = useState<any[]>([]);
  const [pendingFacilities, setPendingFacilities] = useState<any[]>([]);

  const [campusSearch, setCampusSearch] = useState('');
  const [buildingSearch, setBuildingSearch] = useState('');
  const [buildingCategory, setBuildingCategory] = useState('');
  const [buildingStatus, setBuildingStatus] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const ov = await adminService.getDashboardOverview();
      setOverview(ov);
      await Promise.all([loadCampuses(), loadBuildings(), loadUsers(), loadPendingVerification()]);
    } catch (err: any) {
      toast.error(err.response?.data?.msg || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const loadCampuses = async () => {
    try {
      const res = await adminService.getCampuses({ search: campusSearch });
      setCampuses(res.campuses || []);
    } catch (err) {
      /* ignore */
    }
  };

  const loadBuildings = async () => {
    try {
      // Load buildings across all campuses by fetching campuses first
      const campusRes = await adminService.getCampuses({});
      const allCampuses = campusRes.campuses || [];
      const allBuildings: any[] = [];
      for (const c of allCampuses) {
        const res = await adminService.getBuildings(c.id, {
          search: buildingSearch,
          category: buildingCategory,
          status: buildingStatus,
        });
        const bs = res.buildings || [];
        bs.forEach((b: any) => {
          b._campusName = c.name;
        });
        allBuildings.push(...bs);
      }
      setBuildings(allBuildings);
    } catch (err) {
      /* ignore */
    }
  };

  const loadUsers = async () => {
    try {
      const res = await api.get('/api/users/', {
        params: { search: userSearch, role: userRoleFilter },
      });
      setUsersList(res.data.users || []);
    } catch (err) {
      /* ignore */
    }
  };

  const loadPendingVerification = async () => {
    try {
      const campusRes = await adminService.getCampuses({});
      const allCampuses = campusRes.campuses || [];
      const pendingB: any[] = [];
      const pendingF: any[] = [];
      for (const c of allCampuses) {
        const res = await adminService.getBuildings(c.id, { verification_status: 'Pending' });
        (res.buildings || []).forEach((b: any) => {
          b._campusName = c.name;
          pendingB.push(b);
        });
        const fRes = await adminService.getCampusFacilities(c.id);
        (fRes || []).forEach((f: any) => {
          if (f.verification_status === 'Pending') {
            f._campusName = c.name;
            pendingF.push(f);
          }
        });
      }
      setPendingBuildings(pendingB);
      setPendingFacilities(pendingF);
    } catch (err) {
      /* ignore */
    }
  };

  const handleVerifyBuilding = async (id: number, status: 'Verified' | 'Rejected', reason?: string) => {
    try {
      await adminService.verifyBuilding(id, status, reason);
      toast.success(`Building ${status.toLowerCase()}`);
      loadPendingVerification();
      loadBuildings();
      loadAll();
    } catch (err: any) {
      toast.error(err.response?.data?.msg || 'Verification failed');
    }
  };

  const handleVerifyFacility = async (id: number, status: 'Verified' | 'Rejected', reason?: string) => {
    try {
      await adminService.verifyFacility(id, status, reason);
      toast.success(`Facility ${status.toLowerCase()}`);
      loadPendingVerification();
      loadAll();
    } catch (err: any) {
      toast.error(err.response?.data?.msg || 'Verification failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (loading && !overview) {
    return (
      <div className="min-h-screen bg-navy-900 text-white flex items-center justify-center">
        <RefreshCw className="w-8 h-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  const u = overview?.users || {};
  const c = overview?.campuses || {};
  const inf = overview?.infrastructure || {};
  const v = overview?.verification || {};
  const charts = overview?.charts || {};

  const userPieData = [
    { name: 'Students', value: u.students || 0 },
    { name: 'Faculty', value: u.faculty || 0 },
    { name: 'Admins', value: u.admins || 0 },
  ];

  const activePieData = [
    { name: 'Active', value: u.active || 0 },
    { name: 'Inactive', value: u.inactive || 0 },
  ];

  const campusBarData = (charts.campus_distribution || []).map((d: any) => ({
    name: d.short_name || d.name,
    buildings: d.buildings,
    facilities: d.facilities,
  }));

  const categoryBarData = (charts.building_category_distribution || []).map((d: any) => ({
    name: d.category,
    count: d.count,
  }));

  const facilityTypeData = (charts.facility_type_distribution || []).map((d: any) => ({
    name: d.type,
    count: d.count,
  }));

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'campuses', label: 'Campuses', icon: Building2 },
    { id: 'buildings', label: 'Buildings', icon: MapPin },
    { id: 'verification', label: 'Verification', icon: ShieldCheck },
  ] as const;

  return (
    <div className="min-h-screen bg-navy-900 text-white flex">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-navy-950 border-r border-white/10 p-6 sticky top-0 h-screen">
        <div className="flex items-center gap-2 mb-8">
          <LayoutDashboard className="w-6 h-6 text-cyan-400" />
          <span className="font-bold text-lg">Admin Panel</span>
        </div>
        <nav className="flex-1 space-y-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                activeTab === t.id
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </nav>
        <div className="pt-6 border-t border-white/10">
          <div className="text-xs text-gray-400 mb-2">Signed in as</div>
          <div className="text-sm font-medium text-white mb-4">{user?.full_name || user?.username}</div>
          <Button outline size="sm" className="w-full" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl md:text-3xl font-bold text-white">
              {tabs.find((t) => t.id === activeTab)?.label}
            </h1>
            <Button outline size="sm" onClick={loadAll}>
              <RefreshCw className="w-4 h-4 mr-2" /> Refresh
            </Button>
          </div>

          {/* Mobile tab selector */}
          <div className="md:hidden flex gap-2 mb-6 overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap ${
                  activeTab === t.id ? 'bg-cyan-500/10 text-cyan-400' : 'text-gray-400 bg-white/5'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <>
              {/* Stat cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <StatCard label="Total Users" value={u.total || 0} icon={<Users className="w-5 h-5" />} color="text-blue-400" sub={`${u.active || 0} active`} />
                <StatCard label="Campuses" value={c.total || 0} icon={<Building2 className="w-5 h-5" />} color="text-cyan-400" sub={`${c.active || 0} active`} />
                <StatCard label="Buildings" value={inf.buildings || 0} icon={<MapPin className="w-5 h-5" />} color="text-purple-400" sub={`${v.verified_buildings || 0} verified`} />
                <StatCard label="Facilities" value={inf.facilities || 0} icon={<Activity className="w-5 h-5" />} color="text-green-400" sub={`${v.verified_facilities || 0} verified`} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <StatCard label="Students" value={u.students || 0} icon={<Users className="w-5 h-5" />} color="text-blue-400" />
                <StatCard label="Faculty" value={u.faculty || 0} icon={<Users className="w-5 h-5" />} color="text-indigo-400" />
                <StatCard label="Admins" value={u.admins || 0} icon={<ShieldCheck className="w-5 h-5" />} color="text-amber-400" />
                <StatCard label="Rooms" value={inf.rooms || 0} icon={<MapPin className="w-5 h-5" />} color="text-pink-400" sub={`${inf.floors || 0} floors`} />
              </div>

              {/* Verification summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <GlassCard>
                  <h3 className="text-lg font-bold text-white mb-4">Building Verification</h3>
                  <div className="flex gap-4">
                    <div className="flex-1 text-center p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                      <div className="text-2xl font-bold text-amber-400">{v.pending_buildings || 0}</div>
                      <div className="text-xs text-gray-400">Pending</div>
                    </div>
                    <div className="flex-1 text-center p-3 rounded-xl bg-green-500/10 border border-green-500/20">
                      <div className="text-2xl font-bold text-green-400">{v.verified_buildings || 0}</div>
                      <div className="text-xs text-gray-400">Verified</div>
                    </div>
                    <div className="flex-1 text-center p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                      <div className="text-2xl font-bold text-red-400">{v.rejected_buildings || 0}</div>
                      <div className="text-xs text-gray-400">Rejected</div>
                    </div>
                  </div>
                </GlassCard>
                <GlassCard>
                  <h3 className="text-lg font-bold text-white mb-4">Facility Verification</h3>
                  <div className="flex gap-4">
                    <div className="flex-1 text-center p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                      <div className="text-2xl font-bold text-amber-400">{v.pending_facilities || 0}</div>
                      <div className="text-xs text-gray-400">Pending</div>
                    </div>
                    <div className="flex-1 text-center p-3 rounded-xl bg-green-500/10 border border-green-500/20">
                      <div className="text-2xl font-bold text-green-400">{v.verified_facilities || 0}</div>
                      <div className="text-xs text-gray-400">Verified</div>
                    </div>
                    <div className="flex-1 text-center p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                      <div className="text-2xl font-bold text-red-400">{v.rejected_facilities || 0}</div>
                      <div className="text-xs text-gray-400">Rejected</div>
                    </div>
                  </div>
                </GlassCard>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <GlassCard>
                  <h3 className="text-lg font-bold text-white mb-4">User Distribution by Role</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie data={userPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                        {userPieData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </GlassCard>
                <GlassCard>
                  <h3 className="text-lg font-bold text-white mb-4">Active vs Inactive Users</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie data={activePieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                        {activePieData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </GlassCard>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <GlassCard>
                  <h3 className="text-lg font-bold text-white mb-4">Buildings & Facilities by Campus</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={campusBarData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                      <XAxis dataKey="name" stroke="#9ca3af" />
                      <YAxis stroke="#9ca3af" />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="buildings" fill="#06b6d4" />
                      <Bar dataKey="facilities" fill="#8b5cf6" />
                    </BarChart>
                  </ResponsiveContainer>
                </GlassCard>
                <GlassCard>
                  <h3 className="text-lg font-bold text-white mb-4">Building Category Distribution</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={categoryBarData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                      <XAxis dataKey="name" stroke="#9ca3af" />
                      <YAxis stroke="#9ca3af" />
                      <Tooltip />
                      <Bar dataKey="count" fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                </GlassCard>
              </div>

              <GlassCard className="mb-6">
                <h3 className="text-lg font-bold text-white mb-4">Facility Type Distribution</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={facilityTypeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                    <XAxis dataKey="name" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip />
                    <Bar dataKey="count" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </GlassCard>
            </>
          )}

          {activeTab === 'users' && (
            <GlassCard>
              <div className="flex flex-col md:flex-row gap-4 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search users..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="">All roles</option>
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                  <option value="admin">Admin</option>
                  <option value="super admin">Super Admin</option>
                </select>
                <Button primary onClick={loadUsers}>Search</Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-gray-400 uppercase">
                      <th className="pb-3">Name</th>
                      <th className="pb-3">Email</th>
                      <th className="pb-3">Role</th>
                      <th className="pb-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {usersList.map((u: any) => (
                      <tr key={u.id} className="text-sm">
                        <td className="py-3 text-white">{u.full_name || u.username}</td>
                        <td className="py-3 text-gray-300">{u.email}</td>
                        <td className="py-3 text-gray-300 capitalize">{u.role}</td>
                        <td className="py-3">
                          {u.is_active ? (
                            <span className="text-xs text-green-400 flex items-center gap-1">
                              <CheckCircle className="w-3 h-3" /> Active
                            </span>
                          ) : (
                            <span className="text-xs text-red-400 flex items-center gap-1">
                              <XCircle className="w-3 h-3" /> Inactive
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {usersList.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-gray-400 text-sm">
                          No users found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}

          {activeTab === 'campuses' && (
            <GlassCard>
              <div className="flex flex-col md:flex-row gap-4 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search campuses..."
                    value={campusSearch}
                    onChange={(e) => setCampusSearch(e.target.value)}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <Button primary onClick={loadCampuses}>Search</Button>
                <Link to="/admin/campuses">
                  <Button outline>Manage Campuses</Button>
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {campuses.map((campus: any) => (
                  <div
                    key={campus.id}
                    className="p-4 rounded-xl bg-navy-900 border border-white/5 hover:border-white/10"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-xs font-bold uppercase bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">
                        {campus.short_name}
                      </span>
                      {campus.is_active ? (
                        <span className="text-xs text-green-400 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="text-xs text-red-400 flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> Inactive
                        </span>
                      )}
                    </div>
                    <h4 className="text-white font-medium">{campus.name}</h4>
                    <p className="text-xs text-gray-400">{campus.institution_name || campus.city}</p>
                    <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {campus.address || `${campus.latitude}, ${campus.longitude}`}
                    </p>
                  </div>
                ))}
                {campuses.length === 0 && (
                  <p className="text-sm text-gray-400 col-span-full text-center py-6">No campuses found.</p>
                )}
              </div>
            </GlassCard>
          )}

          {activeTab === 'buildings' && (
            <GlassCard>
              <div className="flex flex-col md:flex-row gap-4 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search buildings..."
                    value={buildingSearch}
                    onChange={(e) => setBuildingSearch(e.target.value)}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <select
                  value={buildingCategory}
                  onChange={(e) => setBuildingCategory(e.target.value)}
                  className="bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="">All categories</option>
                  <option value="Academic">Academic</option>
                  <option value="Administrative">Administrative</option>
                  <option value="Hostel">Hostel</option>
                  <option value="Sports">Sports</option>
                  <option value="Library">Library</option>
                  <option value="Other">Other</option>
                </select>
                <select
                  value={buildingStatus}
                  onChange={(e) => setBuildingStatus(e.target.value)}
                  className="bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                <Button primary onClick={loadBuildings}>Search</Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-gray-400 uppercase">
                      <th className="pb-3">Building</th>
                      <th className="pb-3">Campus</th>
                      <th className="pb-3">Category</th>
                      <th className="pb-3">Verification</th>
                      <th className="pb-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {buildings.map((b: any) => (
                      <tr key={b.id} className="text-sm">
                        <td className="py-3 text-white">{b.building_name}</td>
                        <td className="py-3 text-gray-300">{b._campusName}</td>
                        <td className="py-3 text-gray-300">{b.building_category || 'Uncategorized'}</td>
                        <td className="py-3">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full ${
                              b.verification_status === 'Verified'
                                ? 'bg-green-500/10 text-green-400'
                                : b.verification_status === 'Rejected'
                                ? 'bg-red-500/10 text-red-400'
                                : 'bg-amber-500/10 text-amber-400'
                            }`}
                          >
                            {b.verification_status}
                          </span>
                        </td>
                        <td className="py-3">
                          {b.is_active ? (
                            <span className="text-xs text-green-400">Active</span>
                          ) : (
                            <span className="text-xs text-red-400">Inactive</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {buildings.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-gray-400 text-sm">
                          No buildings found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}

          {activeTab === 'verification' && (
            <>
              <GlassCard className="mb-6">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-400" /> Pending Buildings ({pendingBuildings.length})
                </h3>
                <div className="space-y-3">
                  {pendingBuildings.map((b: any) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl bg-navy-900 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-white font-medium">{b.building_name}</div>
                        <div className="text-xs text-gray-400">
                          {b._campusName} · {b.building_category || 'Uncategorized'} · {b.latitude}, {b.longitude}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="bg-green-600/20 border border-green-500/30 text-green-400 hover:bg-green-600/30"
                          onClick={() => handleVerifyBuilding(b.id, 'Verified')}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" /> Verify
                        </Button>
                        <Button
                          size="sm"
                          className="bg-red-600/20 border border-red-500/30 text-red-400 hover:bg-red-600/30"
                          onClick={() => {
                            const reason = prompt('Rejection reason:') || '';
                            handleVerifyBuilding(b.id, 'Rejected', reason);
                          }}
                        >
                          <XCircle className="w-4 h-4 mr-1" /> Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                  {pendingBuildings.length === 0 && (
                    <p className="text-sm text-gray-400 text-center py-4">No pending buildings.</p>
                  )}
                </div>
              </GlassCard>

              <GlassCard>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-400" /> Pending Facilities ({pendingFacilities.length})
                </h3>
                <div className="space-y-3">
                  {pendingFacilities.map((f: any) => (
                    <div
                      key={f.id}
                      className="p-4 rounded-xl bg-navy-900 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-white font-medium">{f.facility_name}</div>
                        <div className="text-xs text-gray-400">
                          {f._campusName} · {f.facility_type || 'Other'} · {f.latitude}, {f.longitude}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="bg-green-600/20 border border-green-500/30 text-green-400 hover:bg-green-600/30"
                          onClick={() => handleVerifyFacility(f.id, 'Verified')}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" /> Verify
                        </Button>
                        <Button
                          size="sm"
                          className="bg-red-600/20 border border-red-500/30 text-red-400 hover:bg-red-600/30"
                          onClick={() => {
                            const reason = prompt('Rejection reason:') || '';
                            handleVerifyFacility(f.id, 'Rejected', reason);
                          }}
                        >
                          <XCircle className="w-4 h-4 mr-1" /> Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                  {pendingFacilities.length === 0 && (
                    <p className="text-sm text-gray-400 text-center py-4">No pending facilities.</p>
                  )}
                </div>
              </GlassCard>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminDashboardPage;
