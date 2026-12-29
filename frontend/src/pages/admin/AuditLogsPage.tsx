import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Filter,
  Download,
  RefreshCw,
  ChevronLeft,
  Plus,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Button } from '../../components/common/Button';
import { GlassCard } from '../../components/common/GlassCard';
import { AuditStats } from '../../components/admin/audit/AuditStats';
import { AuditLogFilters } from '../../components/admin/audit/AuditLogFilters';
import { AuditLogTable } from '../../components/admin/audit/AuditLogTable';
import { AuditLogDetails } from '../../components/admin/audit/AuditLogDetails';
import { auditService } from '../../services/auditService';
import type { AuditLogFilters as AuditLogFiltersType, AuditLog } from '../../types/audit';

const PAGE_SIZE = 10;

export const AuditLogsPage: React.FC = () => {
  const navigate = useNavigate();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<any>({
    total: 0,
    status_counts: {},
    action_counts: {},
    entity_type_counts: {},
    recent_count_7d: 0,
  });
  const [filters, setFilters] = useState<AuditLogFiltersType>({
    page: 1,
    per_page: PAGE_SIZE,
  });
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [exporting, setExporting] = useState<'csv' | 'xlsx' | 'pdf' | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await auditService.getAuditLogs(filters);
      setLogs(res.audit_logs || []);
      setTotal(res.total || 0);
      setCurrentPage(res.page || 1);
    } catch (err: any) {
      toast.error(err.response?.data?.msg || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await auditService.getAuditStats(filters);
      setStats(res);
    } catch (err) {
      /* ignore stats failure, not critical */
    } finally {
      setStatsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }
    loadLogs();
    loadStats();
  }, [navigate, loadLogs, loadStats]);

  useEffect(() => {
    const id = setTimeout(() => {
      loadLogs();
      loadStats();
    }, 300);
    return () => clearTimeout(id);
  }, [filters.search, filters.action, filters.status, filters.start_date, filters.end_date, loadLogs, loadStats]);

  const handlePageChange = (page: number) => {
    setFilters({ ...filters, page });
    setCurrentPage(page);
  };

  const handleFiltersChange = (next: AuditLogFiltersType) => {
    setFilters({ ...next, page: 1 });
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilters({ page: 1, per_page: PAGE_SIZE });
    setCurrentPage(1);
  };

  const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
    setExporting(format);
    try {
      const blob = await auditService.exportAuditLogs(format, filters);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs.${format === 'xlsx' ? 'xlsx' : format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Audit logs exported as ${format.toUpperCase()}`);
    } catch (err: any) {
      toast.error(err.response?.data?.msg || 'Export failed');
    } finally {
      setExporting(null);
    }
  };

  const handleView = (id: number) => {
    const log = logs.find((l) => l.id === id);
    if (log) {
      setSelectedLog(log);
      setDetailsOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-navy-900 text-white p-4 md:p-6">
      <GlassCard className="mb-6 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">Audit Logs</h1>
            <p className="text-gray-400 text-sm">
              Administrative activity monitoring and event history
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button
              outline
              size="sm"
              onClick={() => handleExport('csv')}
              disabled={exporting === 'csv'}
            >
              <Download className="w-4 h-4 mr-1" /> CSV
            </Button>
            <Button
              outline
              size="sm"
              onClick={() => handleExport('xlsx')}
              disabled={exporting === 'xlsx'}
            >
              <Download className="w-4 h-4 mr-1" /> Excel
            </Button>
            <Button
              outline
              size="sm"
              onClick={() => handleExport('pdf')}
              disabled={exporting === 'pdf'}
            >
              <Download className="w-4 h-4 mr-1" /> PDF
            </Button>
            <Button outline size="sm" onClick={loadLogs}>
              <RefreshCw className="w-4 h-4 mr-1" /> Refresh
            </Button>
          </div>
        </div>
      </GlassCard>

      <AuditLogFilters
        filters={filters}
        onChange={handleFiltersChange}
        onReset={handleResetFilters}
        loading={loading}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Stats column */}
        <div className="lg:col-span-4">
          <AuditStats stats={stats} />
          <GlassCard className="mt-6 p-5">
            <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider mb-4">About</h3>
            <p className="text-sm text-gray-400 mb-3">
              Audit logs record all administrative actions across the platform,
              including user management, campus changes, and building updates.
              Logs are append-only and cannot be modified or deleted.
            </p>
            <div className="flex gap-2">
              <Button
                outline
                size="sm"
                onClick={() => navigate('/admin/dashboard')}
                className="flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Back to dashboard
              </Button>
            </div>
          </GlassCard>
        </div>

        {/* Table column */}
        <div className="lg:col-span-8">
          <GlassCard className="p-0">
            <AuditLogTable
              logs={logs}
              loading={loading}
              onView={handleView}
              pageSize={PAGE_SIZE}
              total={total}
              currentPage={currentPage}
              onPageChange={handlePageChange}
            />
          </GlassCard>
        </div>
      </div>

      <AuditLogDetails
        open={detailsOpen}
        log={selectedLog}
        onClose={() => {
          setDetailsOpen(false);
          setSelectedLog(null);
        }}
      />
    </div>
  );
};

export default AuditLogsPage;
