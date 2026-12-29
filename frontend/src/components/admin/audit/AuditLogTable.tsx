import React from 'react';
import {
  ChevronRight,
  LogIn,
  LogOut,
  User,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  UserPlus,
  UserMinus,
  ToggleRight,
  Building2,
  Activity,
  Layout,
} from 'lucide-react';
import type { AuditLog } from '../../../types/audit';
import { Button } from '../../common/Button';
import { GlassCard } from '../../common/GlassCard';

interface AuditLogTableProps {
  logs: AuditLog[];
  loading: boolean;
  onView: (id: number) => void;
  pageSize: number;
  total: number;
  currentPage: number;
  onPageChange: (page: number) => void;
}

const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Create',
  UPDATE: 'Update',
  DELETE: 'Delete',
  LOGIN: 'Login',
  LOGOUT: 'Logout',
  AUTH_LOGIN: 'Auth Login',
  AUTH_LOGIN_FAILED: 'Auth Login Failed',
  AUTH_LOGOUT: 'Auth Logout',
  AUTH_TOKEN_REFRESH: 'Token Refresh',
  USER_REGISTER: 'User Register',
  USER_UPDATE: 'User Update',
  USER_TOGGLE_STATUS: 'User Toggle Status',
  USER_DELETE: 'User Delete',
  CAMPUS_CREATE: 'Campus Create',
  CAMPUS_UPDATE: 'Campus Update',
  CAMPUS_TOGGLE_STATUS: 'Campus Toggle Status',
  CAMPUS_DELETE: 'Campus Delete',
  CAMPUS_ADMIN_ASSIGN: 'Admin Assign',
  CAMPUS_ADMIN_REMOVE: 'Admin Remove',
  BUILDING_CREATE: 'Building Create',
  BUILDING_UPDATE: 'Building Update',
  BUILDING_DELETE: 'Building Delete',
  FLOOR_CREATE: 'Floor Create',
  FLOOR_UPDATE: 'Floor Update',
  FLOOR_DELETE: 'Floor Delete',
  ROOM_CREATE: 'Room Create',
  ROOM_UPDATE: 'Room Update',
  ROOM_DELETE: 'Room Delete',
  DEPARTMENT_CREATE: 'Department Create',
  DEPARTMENT_UPDATE: 'Department Update',
  DEPARTMENT_DELETE: 'Department Delete',
  FACILITY_CREATE: 'Facility Create',
  FACILITY_UPDATE: 'Facility Update',
  FACILITY_DELETE: 'Facility Delete',
  FACILITY_VERIFY: 'Facility Verify',
  BUILDING_VERIFY: 'Building Verify',
};

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'text-green-400',
  UPDATE: 'text-blue-400',
  DELETE: 'text-red-400',
  LOGIN: 'text-cyan-400',
  LOGOUT: 'text-gray-400',
  AUTH_LOGIN: 'text-cyan-400',
  AUTH_LOGIN_FAILED: 'text-red-400',
  AUTH_LOGOUT: 'text-gray-400',
  AUTH_TOKEN_REFRESH: 'text-purple-400',
  USER_REGISTER: 'text-blue-400',
  USER_UPDATE: 'text-blue-400',
  USER_TOGGLE_STATUS: 'text-amber-400',
  USER_DELETE: 'text-red-400',
  CAMPUS_CREATE: 'text-purple-400',
  CAMPUS_UPDATE: 'text-purple-400',
  CAMPUS_TOGGLE_STATUS: 'text-amber-400',
  CAMPUS_DELETE: 'text-red-400',
  CAMPUS_ADMIN_ASSIGN: 'text-green-400',
  CAMPUS_ADMIN_REMOVE: 'text-red-400',
  BUILDING_CREATE: 'text-purple-400',
  BUILDING_UPDATE: 'text-purple-400',
  BUILDING_DELETE: 'text-red-400',
  FLOOR_CREATE: 'text-indigo-400',
  FLOOR_UPDATE: 'text-indigo-400',
  FLOOR_DELETE: 'text-red-400',
  ROOM_CREATE: 'text-pink-400',
  ROOM_UPDATE: 'text-pink-400',
  ROOM_DELETE: 'text-red-400',
  DEPARTMENT_CREATE: 'text-indigo-400',
  DEPARTMENT_UPDATE: 'text-indigo-400',
  DEPARTMENT_DELETE: 'text-red-400',
  FACILITY_CREATE: 'text-green-400',
  FACILITY_UPDATE: 'text-green-400',
  FACILITY_DELETE: 'text-red-400',
  FACILITY_VERIFY: 'text-green-400',
  BUILDING_VERIFY: 'text-green-400',
};

const ACTION_ICONS: Record<string, React.ElementType> = {
  CREATE: PlusIcon,
  UPDATE: EditIcon,
  DELETE: TrashIcon,
  LOGIN: LogIn,
  LOGOUT: LogOut,
  AUTH_LOGIN: LogIn,
  AUTH_LOGIN_FAILED: AlertCircle,
  AUTH_LOGOUT: LogOut,
  AUTH_TOKEN_REFRESH: RefreshCw,
  USER_REGISTER: UserPlus,
  USER_UPDATE: User,
  USER_TOGGLE_STATUS: ToggleRight,
  USER_DELETE: UserMinus,
  CAMPUS_CREATE: Building2,
  CAMPUS_UPDATE: Building2,
  CAMPUS_TOGGLE_STATUS: ToggleRight,
  CAMPUS_DELETE: Building2,
  CAMPUS_ADMIN_ASSIGN: ShieldCheck,
  CAMPUS_ADMIN_REMOVE: UserMinus,
  BUILDING_CREATE: Building2,
  BUILDING_UPDATE: Building2,
  BUILDING_DELETE: Building2,
  FLOOR_CREATE: Layout,
  FLOOR_UPDATE: Layout,
  FLOOR_DELETE: Layout,
  ROOM_CREATE: Building2,
  ROOM_UPDATE: Building2,
  ROOM_DELETE: Building2,
  DEPARTMENT_CREATE: Building2,
  DEPARTMENT_UPDATE: Building2,
  DEPARTMENT_DELETE: Building2,
  FACILITY_CREATE: Activity,
  FACILITY_UPDATE: Activity,
  FACILITY_DELETE: Activity,
  FACILITY_VERIFY: ShieldCheck,
  BUILDING_VERIFY: ShieldCheck,
};

const STATUS_COLORS: Record<string, string> = {
  SUCCESS: 'text-green-400 bg-green-500/10 border-green-500/20',
  FAILURE: 'text-red-400 bg-red-500/10 border-red-500/20',
  PENDING: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
};

// Fallback icon components (lucide may not export all by name)
function PlusIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
function EditIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
function TrashIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

export const AuditLogTable: React.FC<AuditLogTableProps> = ({
  logs,
  loading,
  onView,
  pageSize,
  total,
  currentPage,
  onPageChange,
}) => {
  if (loading) {
    return (
      <GlassCard>
        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
          <RefreshCw className="w-8 h-8 animate-spin text-cyan-400 mb-3" />
          <p className="text-sm">Loading audit logs...</p>
        </div>
      </GlassCard>
    );
  }

  if (logs.length === 0) {
    return (
      <GlassCard>
        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
          <Activity className="w-8 h-8 text-gray-500 mb-3 opacity-50" />
          <p className="text-sm">No audit logs found.</p>
        </div>
      </GlassCard>
    );
  }

  const totalPages = Math.ceil(total / pageSize);

  return (
    <GlassCard>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-gray-400 uppercase">
              <th className="pb-3 px-4 font-medium">Time</th>
              <th className="pb-3 px-4 font-medium">Action</th>
              <th className="pb-3 px-4 font-medium">Entity</th>
              <th className="pb-3 px-4 font-medium">User</th>
              <th className="pb-3 px-4 font-medium">Status</th>
              <th className="pb-3 px-4 font-medium text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {logs.map((log) => (
              <tr
                key={log.id}
                className="text-sm hover:bg-white/5 transition-colors group"
              >
                <td className="py-3 px-4 text-gray-300">
                  {new Date(log.created_at || '').toLocaleString()}
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${ACTION_COLORS[log.action] || 'text-gray-400'} ${ACTION_COLORS[log.action] ? ACTION_COLORS[log.action] + '10' : ''} border border-white/5`}>
                      {(() => {
                        const Icon = ACTION_ICONS[log.action] ?? User;
                        return <Icon className="w-4 h-4" />;
                      })()}
                    </div>
                    <span className="text-white font-medium">{ACTION_LABELS[log.action] || log.action}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{log.entity_type}</p>
                </td>
                <td className="py-3 px-4 text-gray-300">
                  {log.entity_id ? (
                    <span className="text-xs font-mono text-gray-400">#{log.entity_id}</span>
                  ) : (
                    <span className="text-xs text-gray-500">—</span>
                  )}
                </td>
                <td className="py-3 px-4 text-gray-300">
                  {log.user_id ? (
                    <div className="flex items-center gap-2">
                      <User className="w-3 h-3 text-gray-500" />
                      <span>User #{log.user_id}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-500">System</span>
                  )}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full border ${STATUS_COLORS[log.status] || 'text-gray-400'}`}
                  >
                    {log.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  <Button
                    size="sm"
                    outline
                    onClick={() => onView(log.id)}
                    className="text-cyan-400 border-cyan-500/20 hover:bg-cyan-500/10"
                  >
                    View <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {total > 0 && (
        <div className="mt-4 flex items-center justify-between px-4">
          <div className="text-xs text-gray-400">
            Showing {(currentPage - 1) * pageSize + 1} to{' '}
            {Math.min(currentPage * pageSize, total)} of {total} entries
          </div>
          <div className="flex gap-1">
            <Button
              size="sm"
              outline
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
            >
              Prev
            </Button>
            <Button
              size="sm"
              outline
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(currentPage + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </GlassCard>
  );
};

export default AuditLogTable;
