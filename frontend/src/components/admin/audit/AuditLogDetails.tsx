import React from 'react';
import { X, Copy, ExternalLink, Globe, MapPin, User, Activity } from 'lucide-react';
import type { AuditLog } from '../../../types/audit';
import { Button } from '../../common/Button';
import { GlassCard } from '../../common/GlassCard';

interface AuditLogDetailsProps {
  open: boolean;
  log: AuditLog | null;
  onClose: () => void;
}

const JSON_ICONS: Record<string, React.ElementType> = {
  Activity,
  User,
  Globe,
  MapPin,
};

function formatDate(value: string | null): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

function renderValue(value: any): React.ReactNode {
  if (value === null || value === undefined) return <span className="text-gray-500">null</span>;
  if (typeof value === 'object') {
    return (
      <code className="text-gray-200 break-all">{JSON.stringify(value, null, 2)}</code>
    );
  }
  return <span className="text-white break-all">{String(value)}</span>;
}

export const AuditLogDetails: React.FC<AuditLogDetailsProps> = ({
  open,
  log,
  onClose,
}) => {
  if (!open || !log) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <GlassCard
        className="w-full max-w-3xl p-6 relative mx-4"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Close details"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-3 mb-6">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center ${log.status === 'SUCCESS' ? 'bg-green-500/10 border border-green-500/20 text-green-400' : log.status === 'FAILURE' ? 'bg-red-500/10 border border-red-500/20 text-red-400' : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'}`}
          >
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white mb-1">
              {log.action.replace(/_/g, ' ')}
            </h2>
            <p className="text-gray-400 text-sm">
              {log.entity_type} · Request #{log.id}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <GlassCard className="p-4 border-b-0">
            <h3 className="text-xs font-bold text-gray-400 uppercase mb-3">Event</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400 text-sm">Status</span>
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                    log.status === 'SUCCESS'
                      ? 'text-green-400 bg-green-500/10 border-green-500/20'
                      : log.status === 'FAILURE'
                        ? 'text-red-400 bg-red-500/10 border-red-500/20'
                        : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                  }`}
                >
                  {log.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 text-sm">Action type</span>
                <span className="text-sm text-white">{log.action}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 text-sm">Entity type</span>
                <span className="text-sm text-white">{log.entity_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 text-sm">Entity ID</span>
                <span className="text-sm text-gray-300">
                  {log.entity_id ? `#${log.entity_id}` : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 text-sm">HTTP Method</span>
                <span className="text-sm text-gray-300">{log.request_method || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 text-sm">Occurred at</span>
                <span className="text-sm text-gray-300 font-mono">{formatDate(log.created_at)}</span>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-4 border-b-0">
            <h3 className="text-xs font-bold text-gray-400 uppercase mb-3">Actor</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400 text-sm">User</span>
                <span className="text-sm text-gray-300">
                  {log.user_id ? `User #${log.user_id}` : 'System'}
                  {log.user_id ? (
                    <User className="w-3 h-3 text-gray-500 ml-1" />
                  ) : null}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 text-sm">Campus</span>
                <span className="text-sm text-gray-300">
                  {log.campus_id ? `Campus #${log.campus_id}` : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 text-sm">IP address</span>
                <span className="text-sm text-gray-300 font-mono">
                  {log.ip_address || '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 text-sm">Request path</span>
                <span className="text-sm text-gray-300 font-mono truncate">
                  {log.request_path || '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 text-sm">User agent</span>
                <span className="text-xs text-gray-400 truncate max-w-[200px]">
                  {log.user_agent || '—'}
                </span>
              </div>
            </div>
          </GlassCard>
        </div>

        {(log.old_values || log.new_values) && (
          <GlassCard className="mb-6 p-4 border-b-0">
            <h3 className="text-xs font-bold text-gray-400 uppercase mb-3">Value changes</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {log.old_values ? (
                <div>
                  <h4 className="text-xs font-medium text-red-400 mb-2">Previous values</h4>
                  <pre className="bg-red-500/5 p-3 rounded-lg text-xs text-red-200 overflow-x-auto border border-red-500/10">
                    {JSON.stringify(log.old_values, null, 2)}
                  </pre>
                </div>
              ) : null}
              {log.new_values ? (
                <div>
                  <h4 className="text-xs font-medium text-green-400 mb-2">New values</h4>
                  <pre className="bg-green-500/5 p-3 rounded-lg text-xs text-green-200 overflow-x-auto border border-green-500/10">
                    {JSON.stringify(log.new_values, null, 2)}
                  </pre>
                </div>
              ) : null}
            </div>
          </GlassCard>
        )}

        <div className="flex gap-3 justify-end pt-4 border-t border-white/10">
          <Button outline size="sm" onClick={onClose}>
            Close
          </Button>
          {log.request_path && (
            <Button size="sm" asChild>
              <a
                href={log.request_path}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 px-4 py-2 text-sm border border-white/10 text-white hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
              >
                <ExternalLink className="w-4 h-4 mr-1" />
                Open path
              </a>
            </Button>
          )}
          <Button
            size="sm"
            outline
            onClick={() => {
              navigator.clipboard.writeText(JSON.stringify(log, null, 2));
            }}
          >
            <Copy className="w-4 h-4 mr-1" /> Copy JSON
          </Button>
        </div>
      </GlassCard>
    </div>
  );
};

export default AuditLogDetails;
