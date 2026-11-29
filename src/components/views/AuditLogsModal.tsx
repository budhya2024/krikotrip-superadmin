import React, { useState } from 'react';
import {
  X,
  ShieldAlert,
  Filter,
  Layers,
  ChevronLeft,
  ChevronRight,
  Code,
  Calendar,
  Activity,
} from 'lucide-react';
import { useTheme } from '../../context/use-theme';
import { useAdminAuditLogsQuery, type AdminAuditLog } from '../../api/audit';
import { DropdownFilter } from '../common/DropdownFilter';

const ACTOR_TYPE_LABELS: Record<AdminAuditLog['actorType'], string> = {
  super_admin: 'Super Admin',
  customer: 'Customer',
  vendor_member: 'Vendor Member',
  system: 'System',
};

const ACTOR_TYPE_OPTIONS = [
  { value: '', label: 'All Actors' },
  { value: 'super_admin', label: ACTOR_TYPE_LABELS.super_admin },
  { value: 'customer', label: ACTOR_TYPE_LABELS.customer },
  { value: 'vendor_member', label: ACTOR_TYPE_LABELS.vendor_member },
  { value: 'system', label: ACTOR_TYPE_LABELS.system },
] as const;

type ActorTypeFilter = (typeof ACTOR_TYPE_OPTIONS)[number]['value'];

const humanizeIdentifier = (value: string): string =>
  value
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

interface AuditLogsModalProps {
  onClose: () => void;
}

export const AuditLogsModal: React.FC<AuditLogsModalProps> = ({ onClose }) => {
  const { theme } = useTheme();
  const [page, setPage] = useState<number>(1);
  const [entityTypeFilter, setEntityTypeFilter] = useState<string>('');
  const [actorTypeFilter, setActorTypeFilter] = useState<ActorTypeFilter>('');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const { data, isLoading } = useAdminAuditLogsQuery({
    page,
    limit: 15,
    entityType: entityTypeFilter || undefined,
    actorType: actorTypeFilter || undefined,
  });

  const totalPages = data?.totalPages ?? 1;
  const entityTypeOptions = [
    { value: '', label: 'All Entities' },
    ...(data?.entityTypes ?? []).map((entityType) => ({
      value: entityType,
      label: humanizeIdentifier(entityType),
    })),
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className={`w-full max-w-5xl rounded-[4px] border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
          theme === 'dark'
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[4px] bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                System Audit Logs
              </h2>
              <p className="text-xs text-slate-500">
                Immutable activity trail of administrative and operational actions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close audit logs"
            className="p-1.5 rounded-[4px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
          <DropdownFilter
            label="Entity"
            value={entityTypeFilter}
            options={entityTypeOptions}
            onChange={(value) => {
              setEntityTypeFilter(value);
              setPage(1);
            }}
            icon={<Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
          />

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={actorTypeFilter}
              onChange={(e) => {
                const selected = ACTOR_TYPE_OPTIONS.find(
                  (option) => option.value === e.target.value,
                );
                if (!selected) return;
                setActorTypeFilter(selected.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {ACTOR_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="py-16 text-center text-sm text-slate-400">
              Loading audit records...
            </div>
          ) : !data || data.items.length === 0 ? (
            <div className="py-16 text-center">
              <Activity className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No audit log entries found
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Records will appear here as actions occur in the system.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.items.map((log) => {
                const isExpanded = expandedLogId === log.id;
                return (
                  <div
                    key={log.id}
                    className={`p-3.5 rounded-[4px] border text-xs transition-colors ${
                      theme === 'dark'
                        ? 'bg-slate-800/40 border-slate-800 hover:bg-slate-800/70'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-[4px] font-semibold text-[11px] ${
                            log.actorType === 'super_admin'
                              ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                              : log.actorType === 'system'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                              : log.actorType === 'vendor_member'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {ACTOR_TYPE_LABELS[log.actorType]}
                        </span>

                        <span className="font-semibold text-slate-900 dark:text-white">
                          {log.action}
                        </span>

                        <span className="text-slate-400 font-mono text-[11px]">
                          <span title={log.entityId}>
                            [{log.entityType}:{log.entityId.slice(0, 8)}]
                          </span>
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-slate-500 text-[11px]">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {new Date(log.createdAt).toLocaleString('en-IN', {
                            timeZone: 'Asia/Kolkata',
                          })}
                        </span>
                        {log.changes && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedLogId(isExpanded ? null : log.id)
                            }
                            className="flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            <Code className="w-3.5 h-3.5" />
                            <span>{isExpanded ? 'Hide' : 'Changes'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && log.changes && (
                      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/80">
                        <pre className="p-2.5 rounded-[4px] bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-mono text-[11px] overflow-x-auto max-h-48">
                          {JSON.stringify(log.changes, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/50 dark:bg-slate-900/50 text-xs">
          <span className="text-slate-500 font-medium">
            Showing Page {page} of {totalPages} ({data?.total ?? 0} Total Records)
          </span>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1 rounded-[4px] border border-slate-200 dark:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1 rounded-[4px] border border-slate-200 dark:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
