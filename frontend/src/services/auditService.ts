import { api } from '../api/client';
import type {
  AuditLog,
  AuditLogListResponse,
  AuditLogFilters,
  AuditStats,
} from '../types/audit';

/**
 * Audit logging service for Phase 6.7 - Audit Logging & Administrative Activity Monitoring.
 *
 * Base URL is configured via api/client.ts (VITE_API_BASE_URL, default /api).
 * Endpoints match the backend audit blueprint registered at /api/admin/audit-logs/...
 *
 * All endpoints require Admin or Super Admin role.
 */

export const auditService = {
  // ---------- Audit Log List ----------
  getAuditLogs: (filters?: AuditLogFilters): Promise<AuditLogListResponse> =>
    api.get('/admin/audit-logs/', { params: filters }).then((r) => r.data),

  // ---------- Single Audit Log ----------
  getAuditLog: (logId: number): Promise<AuditLog> =>
    api.get(`/admin/audit-logs/${logId}`).then((r) => r.data),

  // ---------- Audit Statistics ----------
  getAuditStats: (filters?: AuditLogFilters): Promise<AuditStats> =>
    api.get('/admin/audit-logs/stats', { params: filters }).then((r) => r.data),

  // ---------- Export Audit Logs ----------
  exportAuditLogs: (format: 'csv' | 'xlsx' | 'pdf' = 'csv', filters?: AuditLogFilters): Promise<Blob> =>
    api
      .get('/admin/audit-logs/export', {
        params: { format, ...filters },
        responseType: 'blob',
      })
      .then((r) => r.data as Blob),
};

export type {
  AuditLog,
  AuditLogListResponse,
  AuditLogFilters,
  AuditStats,
};
