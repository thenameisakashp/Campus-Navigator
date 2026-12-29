export interface AuditLog {
  id: number;
  user_id: number | null;
  campus_id: number | null;
  action: string;
  entity_type: string;
  entity_id: number | null;
  description: string;
  old_values: any | null;
  new_values: any | null;
  status: string;
  ip_address: string | null;
  user_agent: string | null;
  request_method: string | null;
  request_path: string | null;
  created_at: string | null;
}

export interface AuditLogListResponse {
  audit_logs: AuditLog[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

export interface AuditLogFilters {
  page?: number;
  per_page?: number;
  search?: string;
  action?: string;
  entity_type?: string;
  status?: string;
  user_id?: number;
  campus_id?: number;
  entity_id?: number;
  start_date?: string;
  end_date?: string;
}

export interface AuditStats {
  total: number;
  status_counts: Record<string, number>;
  action_counts: Record<string, number>;
  entity_type_counts: Record<string, number>;
  recent_count_7d: number;
}

export interface AuditLogDetailResponse {
  audit_log: AuditLog;
}

export type AuditLogAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'AUTH_LOGIN' | 'AUTH_LOGIN_FAILED' | 'AUTH_LOGOUT' | 'AUTH_TOKEN_REFRESH' | 'USER_REGISTER' | 'USER_UPDATE' | 'USER_TOGGLE_STATUS' | 'USER_DELETE' | 'CAMPUS_CREATE' | 'CAMPUS_UPDATE' | 'CAMPUS_TOGGLE_STATUS' | 'CAMPUS_DELETE' | 'CAMPUS_ADMIN_ASSIGN' | 'CAMPUS_ADMIN_REMOVE' | 'BUILDING_CREATE' | 'BUILDING_UPDATE' | 'BUILDING_DELETE' | 'FLOOR_CREATE' | 'FLOOR_UPDATE' | 'FLOOR_DELETE' | 'ROOM_CREATE' | 'ROOM_UPDATE' | 'ROOM_DELETE' | 'DEPARTMENT_CREATE' | 'DEPARTMENT_UPDATE' | 'DEPARTMENT_DELETE' | 'FACILITY_CREATE' | 'FACILITY_UPDATE' | 'FACILITY_DELETE' | 'FACILITY_VERIFY' | 'BUILDING_VERIFY';

export const AUDIT_ACTION_LABELS: Record<string, string> = {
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
  CAMPUS_ADMIN_ASSIGN: 'Campus Admin Assign',
  CAMPUS_ADMIN_REMOVE: 'Campus Admin Remove',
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

export const AUDIT_STATUS_LABELS: Record<string, string> = {
  SUCCESS: 'Success',
  FAILURE: 'Failure',
  PENDING: 'Pending',
};

export const ENTITY_TYPE_LABELS: Record<string, string> = {
  USER: 'User',
  CAMPUS: 'Campus',
  BUILDING: 'Building',
  FLOOR: 'Floor',
  ROOM: 'Room',
  DEPARTMENT: 'Department',
  FACILITY: 'Facility',
  SYSTEM: 'System',
};

export const ACTION_ICONS: Record<string, string> = {
  CREATE: 'Plus',
  UPDATE: 'Edit3',
  DELETE: 'Trash2',
  LOGIN: 'LogIn',
  LOGOUT: 'LogOut',
  AUTH_LOGIN: 'LogIn',
  AUTH_LOGIN_FAILED: 'AlertCircle',
  AUTH_LOGOUT: 'LogOut',
  AUTH_TOKEN_REFRESH: 'RefreshCw',
  USER_REGISTER: 'UserPlus',
  USER_UPDATE: 'User',
  USER_TOGGLE_STATUS: 'ToggleRight',
  USER_DELETE: 'UserMinus',
  CAMPUS_CREATE: 'Building2',
  CAMPUS_UPDATE: 'Building2',
  CAMPUS_TOGGLE_STATUS: 'ToggleRight',
  CAMPUS_DELETE: 'Building2',
  CAMPUS_ADMIN_ASSIGN: 'UserCheck',
  CAMPUS_ADMIN_REMOVE: 'UserMinus',
  BUILDING_CREATE: 'Building2',
  BUILDING_UPDATE: 'Building2',
  BUILDING_DELETE: 'Building2',
  FLOOR_CREATE: 'Layout',
  FLOOR_UPDATE: 'Layout',
  FLOOR_DELETE: 'Layout',
  ROOM_CREATE: 'Door',
  ROOM_UPDATE: 'Door',
  ROOM_DELETE: 'Door',
  DEPARTMENT_CREATE: 'Building',
  DEPARTMENT_UPDATE: 'Building',
  DEPARTMENT_DELETE: 'Building',
  FACILITY_CREATE: 'Activity',
  FACILITY_UPDATE: 'Activity',
  FACILITY_DELETE: 'Activity',
  FACILITY_VERIFY: 'CheckCircle',
  BUILDING_VERIFY: 'ShieldCheck',
};

export const ACTION_COLORS: Record<string, string> = {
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

export const STATUS_COLORS: Record<string, string> = {
  SUCCESS: 'text-green-400 bg-green-500/10 border-green-500/20',
  FAILURE: 'text-red-400 bg-red-500/10 border-red-500/20',
  PENDING: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
};
