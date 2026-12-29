import React, { useState } from 'react';
import { Search, Filter, Calendar, X } from 'lucide-react';
import type { AuditLogFilters as AuditLogFiltersType } from '../../../types/audit';

interface AuditLogFiltersProps {
  filters: AuditLogFiltersType;
  onChange: (filters: AuditLogFiltersType) => void;
  onReset: () => void;
  loading: boolean;
}

export const AuditLogFilters: React.FC<AuditLogFiltersProps> = ({
  filters,
  onChange,
  onReset,
  loading,
}) => {
  const [localFilters, setLocalFilters] = useState<AuditLogFiltersType>({
    ...filters,
  });

  const hasActiveFilters = Object.values(localFilters).some(
    (v) => v !== undefined && v !== null && v !== ''
  );

  const handleChange = (key: keyof AuditLogFiltersType, value: any) => {
    setLocalFilters((prev) => ({ ...prev, [key]: value }));
    onChange({ ...localFilters, [key]: value });
  };

  const handleReset = () => {
    setLocalFilters({});
    onReset();
  };

  return (
    <div className="bg-navy-950 border border-white/10 rounded-2xl p-5 mb-6">
      <div className="flex flex-col md:flex-row gap-4 items-end">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search action, entity, description..."
            value={localFilters.search || ''}
            onChange={(e) =>
              handleChange('search', e.target.value || undefined)
            }
            className="w-full bg-navy-900 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex gap-3 min-w-[200px]">
          <select
            value={localFilters.status || ''}
            onChange={(e) =>
              handleChange('status', e.target.value || undefined)
            }
            className="bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
          >
            <option value="">All statuses</option>
            <option value="SUCCESS">Success</option>
            <option value="FAILURE">Failure</option>
            <option value="PENDING">Pending</option>
          </select>
          <select
            value={localFilters.action || ''}
            onChange={(e) =>
              handleChange('action', e.target.value || undefined)
            }
            className="bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
          >
            <option value="">All actions</option>
            <option value="CREATE">Create</option>
            <option value="UPDATE">Update</option>
            <option value="DELETE">Delete</option>
            <option value="LOGIN">Login</option>
            <option value="LOGOUT">Logout</option>
          </select>
        </div>

        <div className="flex gap-3 min-w-[200px]">
          <input
            type="date"
            value={localFilters.start_date || ''}
            onChange={(e) =>
              handleChange('start_date', e.target.value || undefined)
            }
            className="bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
          />
          <input
            type="date"
            value={localFilters.end_date || ''}
            onChange={(e) =>
              handleChange('end_date', e.target.value || undefined)
            }
            className="bg-navy-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleReset}
            disabled={!hasActiveFilters || loading}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-50 disabled:pointer-events-none ${
              hasActiveFilters
                ? 'text-white hover:bg-white/10 border border-white/10'
                : 'text-gray-500 border-transparent'
            }`}
          >
            {hasActiveFilters ? <X className="w-4 h-4 mr-1" /> : <Filter className="w-4 h-4 mr-1" />}
            {hasActiveFilters ? 'Reset' : 'Filters'}
          </button>
          <button
            onClick={() => {}}
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-sm font-medium transition-all disabled:opacity-50 disabled:pointer-events-none hover:shadow-blue-500/40 flex items-center"
          >
            <Search className="w-4 h-4 mr-1" /> Apply
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuditLogFilters;
