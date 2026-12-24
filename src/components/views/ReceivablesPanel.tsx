import React, { useState } from 'react';
import { AlertTriangle, Loader2, Phone, RotateCcw, Search, Wallet } from 'lucide-react';
import { useReceivablesQuery } from '../../api/payments';
import { toUserMessage } from '../../lib/api-error';
import { formatDate, formatInr } from '../../lib/format';
import { PLAN_STATUS_BADGES, describeDue } from '../../lib/payments';
import { useDebouncedValue } from '../../hooks/use-debounced-value';
import { DropdownFilter, type DropdownFilterOption } from '../common/DropdownFilter';
import { PaginationBar } from '../common/PaginationBar';

interface ReceivablesPanelProps {
  onOpenBooking: (enquiryId: string) => void;
}

const ALL = 'All';
const OVERDUE = 'overdue';
const PAGE_LIMIT = 20;
const headerCellBaseClassName = 'py-3.5 font-semibold whitespace-nowrap text-left';
const headerCellClassName = `${headerCellBaseClassName} px-3`;
const cellBaseClassName = 'py-3.5 whitespace-nowrap align-top text-xs text-slate-700 dark:text-slate-300';
const cellClassName = `${cellBaseClassName} px-3`;

const DUE_OPTIONS: DropdownFilterOption[] = [
  { value: ALL, label: 'All Balances', icon: <Wallet className="w-4 h-4 text-slate-400" /> },
  { value: OVERDUE, label: 'Overdue Only', icon: <AlertTriangle className="w-4 h-4 text-rose-500" /> },
];

export const ReceivablesPanel: React.FC<ReceivablesPanelProps> = ({ onOpenBooking }) => {
  const [search, setSearch] = useState('');
  const [dueFilter, setDueFilter] = useState(ALL);
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim());
  const overdueOnly = dueFilter === OVERDUE;

  const receivablesQuery = useReceivablesQuery({
    q: debouncedSearch || undefined,
    overdue: overdueOnly || undefined,
    page,
    limit: PAGE_LIMIT,
  });
  const receivables = receivablesQuery.data;

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleDueFilterChange = (value: string) => {
    setDueFilter(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setDueFilter(ALL);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-[4px] border space-y-3 bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search reference, customer or phone..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-[4px] border outline-none bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <DropdownFilter
              label="Due"
              value={dueFilter}
              options={DUE_OPTIONS}
              onChange={handleDueFilterChange}
              icon={<AlertTriangle className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
            />
            {(overdueOnly || search) && (
              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-800 transition-colors"
                title="Reset all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-[4px] border overflow-hidden shadow-xs bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800">
        <div className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-50 border-slate-200 dark:bg-slate-900/90 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-200">Balance Due Bookings</span>
            <span className="text-xs text-slate-400 font-medium">• {receivables?.meta.total ?? 0} Records</span>
          </div>

          {receivables && (
            <div className="flex flex-wrap items-center gap-3 text-slate-500 dark:text-slate-400">
              <span>
                Outstanding{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatInr(receivables.meta.summary.outstandingPaise)}
                </span>
              </span>
              <span>
                Overdue{' '}
                <span className="font-semibold text-rose-600 dark:text-rose-400">
                  {formatInr(receivables.meta.summary.overduePaise)}
                </span>
              </span>
            </div>
          )}
        </div>

        {receivablesQuery.isLoading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
          </div>
        ) : receivablesQuery.isError ? (
          <div className="p-6 text-xs text-rose-600 dark:text-rose-400">{toUserMessage(receivablesQuery.error)}</div>
        ) : !receivables?.data.length ? (
          <div className="py-12 text-center">
            <Wallet className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
            <p className="font-semibold text-base text-slate-600 dark:text-slate-300">No bookings with a balance due</p>
            <p className="text-xs text-slate-400 mt-1">Try adjusting your search terms or filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b text-[11px] font-semibold uppercase tracking-wider border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                  <th className={`${headerCellBaseClassName} pl-4 pr-3`}>Booking</th>
                  <th className={headerCellClassName}>Customer</th>
                  <th className={headerCellClassName}>Travel</th>
                  <th className={headerCellClassName}>Vendor</th>
                  <th className={headerCellClassName}>Price</th>
                  <th className={headerCellClassName}>Received</th>
                  <th className={headerCellClassName}>Balance</th>
                  <th className={`${headerCellBaseClassName} pl-3 pr-4`}>Next Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium">
                {receivables.data.map((item) => {
                  const nextDueBadge = item.nextDue ? PLAN_STATUS_BADGES[item.nextDue.status] : null;
                  return (
                    <tr key={item.enquiryId} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40 transition-colors">
                      <td className={`${cellBaseClassName} pl-4 pr-3`}>
                        <button
                          type="button"
                          onClick={() => onOpenBooking(item.enquiryId)}
                          className="font-mono font-semibold text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:underline cursor-pointer"
                          title="Open booking"
                        >
                          #{item.reference}
                        </button>
                        {item.overdue && (
                          <span className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="w-3 h-3" />
                            Overdue {formatInr(item.overduePaise)}
                          </span>
                        )}
                      </td>
                      <td className={cellClassName}>
                        <div className="font-semibold text-slate-900 dark:text-white text-xs sm:text-sm">
                          {item.customerName}
                        </div>
                        <a
                          href={`tel:${item.phoneCountryCode}${item.phone}`}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 mt-0.5 font-normal"
                        >
                          <Phone className="w-3 h-3" />
                          {item.phoneCountryCode} {item.phone}
                        </a>
                      </td>
                      <td className={cellClassName}>
                        {item.travelDate ? formatDate(item.travelDate) : '—'}
                        <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-normal capitalize">
                          {item.status.replace(/_/g, ' ')}
                        </div>
                      </td>
                      <td className={cellClassName}>{item.vendorName ?? '—'}</td>
                      <td className={cellClassName}>
                        {item.finalPricePaise === null ? 'Price pending' : formatInr(item.finalPricePaise)}
                      </td>
                      <td className={`${cellClassName} font-semibold text-emerald-600 dark:text-emerald-400`}>
                        {formatInr(item.receivedPaise)}
                      </td>
                      <td className={`${cellClassName} font-semibold text-xs sm:text-sm text-slate-900 dark:text-white`}>
                        {item.balancePaise === null ? '—' : formatInr(item.balancePaise)}
                      </td>
                      <td className={`${cellBaseClassName} pl-3 pr-4`}>
                        {item.nextDue && nextDueBadge ? (
                          <div className="space-y-0.5">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {item.nextDue.label} · {formatInr(item.nextDue.amountPaise)}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                              {describeDue(item.nextDue.dueOn, item.nextDue.dueDate)}
                              <span className={`inline-block px-2 py-0.5 rounded-[4px] font-semibold ${nextDueBadge.className}`}>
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
          </div>
        )}

        {receivables && (
          <PaginationBar
            page={receivables.meta.page}
            totalPages={receivables.meta.totalPages}
            total={receivables.meta.total}
            isLoading={receivablesQuery.isFetching}
            onPageChange={setPage}
            pageSize={PAGE_LIMIT}
            itemLabel="bookings"
          />
        )}
      </div>
    </div>
  );
};
