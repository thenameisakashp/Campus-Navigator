import { useEffect, useState } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { adminService } from '../../services/adminService';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function AdminAnalyticsPage() {
  const [overview, setOverview] = useState<any>(null);
  const [nav, setNav] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [o, n] = await Promise.all([
          adminService.getAnalyticsOverview(),
          adminService.getNavigationAnalytics(),
        ]);
        setOverview(o);
        setNav(n);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="p-8 text-center">Loading analytics...</div>;
  if (!overview) return <div className="p-8 text-center text-red-500">Failed to load analytics.</div>;

  const userPie = [
    { name: 'Students', value: overview.users.students },
    { name: 'Faculty', value: overview.users.faculty },
    { name: 'Admins', value: overview.users.admins },
  ];
  const activePie = [
    { name: 'Active', value: overview.users.active },
    { name: 'Inactive', value: overview.users.inactive },
  ];

  return (
    <div className="p-6 space-y-8">
      <h1 className="text-2xl font-bold">Advanced Analytics & Reporting</h1>

      {/* Overview KPIs */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Kpi label="Total Users" value={overview.users.total} />
        <Kpi label="New Users" value={overview.users.new} />
        <Kpi label="Campuses" value={overview.campuses.total} />
        <Kpi label="Buildings" value={overview.buildings.total} />
        <Kpi label="Facilities" value={overview.facilities.total} />
        <Kpi label="Verified Buildings" value={overview.buildings.verified} />
        <Kpi label="Pending Buildings" value={overview.buildings.pending} />
        <Kpi label="Nav Events" value={overview.navigation.total_events} />
      </section>

      {/* User Analytics */}
      <section>
        <h2 className="text-xl font-semibold mb-3">User Analytics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ChartCard title="User Distribution by Role">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={userPie} dataKey="value" nameKey="name" outerRadius={90} label>
                  {userPie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Active vs Inactive Users">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={activePie} dataKey="value" nameKey="name" outerRadius={90} label>
                  {activePie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </section>

      {/* Navigation Analytics */}
      <section>
        <h2 className="text-xl font-semibold mb-3">Navigation Analytics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ChartCard title="Top Destinations">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={nav?.top_destinations || []}>
                <XAxis dataKey="destination" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Event Type Counts">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={nav?.event_type_counts || []}>
                <XAxis dataKey="event_type" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </section>

      {/* Reports */}
      <section>
        <h2 className="text-xl font-semibold mb-3">Reports</h2>
        <div className="flex gap-3 flex-wrap">
          {['csv', 'xlsx', 'pdf'].map((fmt) => (
            <button
              key={fmt}
              onClick={() => window.open(`/api/admin/analytics/export?format=${fmt}&report_type=overview`, '_blank')}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Download {fmt.toUpperCase()}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
      <h3 className="font-semibold mb-2">{title}</h3>
      {children}
    </div>
  );
}
