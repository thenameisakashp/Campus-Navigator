import React from 'react';
import {
  Activity,
  Clock,
  ShieldAlert,
  Database,
  LogIn,
  LogOut,
  User,
} from 'lucide-react';
import type { AuditStats as AuditStatsType } from '../../../types/audit';

interface AuditStatsProps {
  stats: AuditStatsType;
}

const STAT_CARDS: Array<{
  label: string;
  value: (s: AuditStatsType) => number;
  sub: (s: AuditStatsType) => string;
  icon: React.ElementType;
  color: string;
}> = [
  {
    label: 'Total Events',
    value: (s) => s.total,
    sub: (s) => `${s.recent_count_7d} in last 7 days`,
    icon: Activity,
    color: 'text-cyan-400',
  },
  {
    label: 'Successful',
    value: (s) => s.status_counts.SUCCESS || 0,
    sub: (s) => `${Math.round(((s.status_counts.SUCCESS || 0) / Math.max(s.total, 1)) * 100)}%`,
    icon: ShieldAlert,
    color: 'text-green-400',
  },
  {
    label: 'Failures',
    value: (s) => s.status_counts.FAILURE || 0,
    sub: (s) => `${Math.round(((s.status_counts.FAILURE || 0) / Math.max(s.total, 1)) * 100)}%`,
    icon: ShieldAlert,
    color: 'text-red-400',
  },
  {
    label: 'Logins',
    value: (s) =>
      (s.action_counts.LOGIN || 0) + (s.action_counts.AUTH_LOGIN || 0),
    sub: (s) =>
      (s.action_counts.AUTH_LOGIN_FAILED || 0) > 0
        ? `${s.action_counts.AUTH_LOGIN_FAILED || 0} failed`
        : 'Auth events',
    icon: LogIn,
    color: 'text-blue-400',
  },
  {
    label: 'Logouts',
    value: (s) =>
      (s.action_counts.LOGOUT || 0) + (s.action_counts.AUTH_LOGOUT || 0),
    sub: (s) => 'Session endings',
    icon: LogOut,
    color: 'text-gray-400',
  },
  {
    label: 'Users',
    value: (s) =>
      (s.action_counts.USER_REGISTER || 0) +
      (s.action_counts.USER_UPDATE || 0) +
      (s.action_counts.USER_DELETE || 0),
    sub: (s) => 'User management',
    icon: User,
    color: 'text-indigo-400',
  },
];

export const AuditStats: React.FC<AuditStatsProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
      {STAT_CARDS.map((card) => (
        <div
          key={card.label}
          className="bg-navy-950 border border-white/10 rounded-2xl p-5"
        >
          <div className="flex justify-between items-start mb-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.color} ${card.color}400/10 border border-white/5`}>
              <card.icon className="w-5 h-5" />
            </div>
            <div className="text-right">
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                {card.label}
              </div>
              <div className="text-2xl font-bold text-white">{card.value(stats)}</div>
            </div>
          </div>
          <div className="flex items-center space-x-1">
            <span className="text-xs font-medium text-gray-500">{card.sub(stats)}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default AuditStats;
