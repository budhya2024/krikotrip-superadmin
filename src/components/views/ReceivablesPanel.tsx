import React, { useState } from 'react';
import { AlertTriangle, Loader2, Phone, Search } from 'lucide-react';
import { useReceivablesQuery } from '../../api/payments';
import { toUserMessage } from '../../lib/api-error';
import { formatDate, formatInr } from '../../lib/format';
import { PLAN_STATUS_BADGES, describeDue } from '../../lib/payments';
import { useDebouncedValue } from '../../hooks/use-debounced-value';
import { PaginationBar } from '../common/PaginationBar';

interface ReceivablesPanelProps {
  onOpenBooking: (enquiryId: string) => void;
}

const PAGE_LIMIT = 20;
const headerCellClassName = 'py-3 px-3 font-semibold whitespace-nowrap text-left';
const cellClassName = 'py-3 px-3 whitespace-nowrap align-top';

export const ReceivablesPanel: React.FC<ReceivablesPanelProps> = ({ onOpenBooking }) => {
  const [search, setSearch] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim());

  const receivablesQuery = useReceivablesQuery({
    q: debouncedSearch || undefined,
    overdue: overdueOnly || undefined,
    page,
    limit: PAGE_LIMIT,
  });
  const receivables = receivablesQuery.data;

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search reference, customer or phone"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          />
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            className="w-4 h-4 accent-rose-600"
            checked={overdueOnly}
            onChange={(e) => {
              setOverdueOnly(e.target.checked);
              setPage(1);
            }}
          />
          Overdue only
        </label>
      </div>

      {receivables && (
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-[4px] border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 block">Outstanding</span>
            <span className="text-lg font-bold text-slate-900 dark:text-white">
              {formatInr(receivables.meta.summary.outstandingPaise)}
            </span>
          </div>
          <div className="p-3 rounded-[4px] border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 block">Overdue</span>
            <span className="text-lg font-bold text-rose-600 dark:text-rose-400">
              {formatInr(receivables.meta.summary.overduePaise)}
            </span>
          </div>
        </div>
      )}

      <div className="rounded-[4px] border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 overflow-x-auto">
        {receivablesQuery.isLoading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
          </div>
        ) : receivablesQuery.isError ? (
          <div className="p-6 text-xs text-rose-600 dark:text-rose-400">{toUserMessage(receivablesQuery.error)}</div>
        ) : !receivables?.data.length ? (
          <div className="p-12 text-center text-xs text-slate-400">No bookings with a balance due.</div>
        ) : (
          <table className="min-w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-[11px] uppercase tracking-wider">
              <tr>
                <th className={headerCellClassName}>Booking</th>
                <th className={headerCellClassName}>Customer</th>
                <th className={headerCellClassName}>Travel</th>
                <th className={headerCellClassName}>Vendor</th>
                <th className={headerCellClassName}>Price</th>
                <th className={headerCellClassName}>Received</th>
                <th className={headerCellClassName}>Balance</th>
                <th className={headerCellClassName}>Next due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {receivables.data.map((item) => {
                const nextDueBadge = item.nextDue ? PLAN_STATUS_BADGES[item.nextDue.status] : null;
                return (
                  <tr key={item.enquiryId} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40">
                    <td className={cellClassName}>
                      <button
                        type="button"
                        onClick={() => onOpenBooking(item.enquiryId)}
                        className="font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        #{item.reference}
                      </button>
                      {item.overdue && (
                        <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                          <AlertTriangle className="w-3 h-3" />
                          Overdue {formatInr(item.overduePaise)}
                        </span>
                      )}
                    </td>
                    <td className={cellClassName}>
                      <div className="font-semibold text-slate-900 dark:text-white">{item.customerName}</div>
                      <a
                        href={`tel:${item.phoneCountryCode}${item.phone}`}
                        className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                      >
                        <Phone className="w-3 h-3" />
                        {item.phoneCountryCode} {item.phone}
                      </a>
                    </td>
                    <td className={cellClassName}>
                      {item.travelDate ? formatDate(item.travelDate) : '—'}
                      <div className="text-[10px] text-slate-400 capitalize">{item.status.replace(/_/g, ' ')}</div>
                    </td>
                    <td className={cellClassName}>{item.vendorName ?? '—'}</td>
                    <td className={cellClassName}>
                      {item.finalPricePaise === null ? 'Price pending' : formatInr(item.finalPricePaise)}
                    </td>
                    <td className={`${cellClassName} text-emerald-600 dark:text-emerald-400`}>
                      {formatInr(item.receivedPaise)}
                    </td>
                    <td className={`${cellClassName} font-bold text-slate-900 dark:text-white`}>
                      {item.balancePaise === null ? '—' : formatInr(item.balancePaise)}
                    </td>
                    <td className={cellClassName}>
                      {item.nextDue && nextDueBadge ? (
                        <div className="space-y-0.5">
                          <div className="font-semibold">
                            {item.nextDue.label} · {formatInr(item.nextDue.amountPaise)}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                            {describeDue(item.nextDue.dueOn, item.nextDue.dueDate)}
                            <span className={`px-1.5 py-0.5 rounded-[4px] font-semibold ${nextDueBadge.className}`}>
                              {nextDueBadge.label}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">{item.hasPlan ? '—' : 'No plan'}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {receivables && (
        <PaginationBar
          page={receivables.meta.page}
          totalPages={receivables.meta.totalPages}
          total={receivables.meta.total}
          isLoading={receivablesQuery.isFetching}
          onPageChange={setPage}
        />
      )}
    </div>
  );
};
