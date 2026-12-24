import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Filter,
  Loader2,
  ReceiptText,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import {
  useLedgerQuery,
  type LedgerEntry,
  type LedgerFilters,
  type PaymentEntryStatus,
} from '../../api/payments';
import { toUserMessage } from '../../lib/api-error';
import { formatDateTime, formatInr } from '../../lib/format';
import {
  ENTRY_STATUS_BADGES,
  PAYMENT_ENTRY_STATUSES,
  PAYMENT_KIND_LABELS,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_PARTY_LABELS,
} from '../../lib/payments';
import { useDebouncedValue } from '../../hooks/use-debounced-value';
import { DropdownFilter, type DropdownFilterOption } from '../common/DropdownFilter';
import { PaginationBar } from '../common/PaginationBar';
import { PaymentEntryActions } from './PaymentEntryActions';

interface PaymentsLedgerPanelProps {
  fixedStatus?: PaymentEntryStatus;
  onOpenBooking: (enquiryId: string) => void;
}

const ALL = 'All';
const PAGE_LIMIT = 20;
const headerCellBaseClassName = 'py-3.5 font-semibold whitespace-nowrap text-left';
const headerCellClassName = `${headerCellBaseClassName} px-3`;
const cellBaseClassName = 'py-3.5 align-top text-xs text-slate-700 dark:text-slate-300';
const cellClassName = `${cellBaseClassName} px-3 whitespace-nowrap`;
const inputClassName =
  'py-2 text-xs sm:text-sm rounded-[4px] border outline-none bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:focus:border-blue-500';

const ENTRY_STATUS_ICONS: Record<PaymentEntryStatus, React.ReactNode> = {
  confirmed: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
  pending: <Clock className="w-4 h-4 text-amber-500" />,
  rejected: <XCircle className="w-4 h-4 text-rose-500" />,
  void: <Ban className="w-4 h-4 text-slate-400" />,
};

const optionsFrom = <T extends string>(
  allLabel: string,
  values: readonly T[],
  labelOf: (value: T) => string,
): DropdownFilterOption[] => [
  { value: ALL, label: allLabel },
  ...values.map((value) => ({ value, label: labelOf(value) })),
];

const KIND_OPTIONS = optionsFrom('All Types', ['payment', 'refund'], (kind) => PAYMENT_KIND_LABELS[kind]);
const METHOD_OPTIONS = optionsFrom('All Methods', PAYMENT_METHODS, (method) => PAYMENT_METHOD_LABELS[method]);
const PARTY_OPTIONS = optionsFrom('Agency & Vendor', ['agency', 'vendor'], (party) => PAYMENT_PARTY_LABELS[party]);
const STATUS_OPTIONS: DropdownFilterOption[] = [
  { value: ALL, label: 'All Statuses', icon: <Filter className="w-4 h-4 text-slate-400" /> },
  ...PAYMENT_ENTRY_STATUSES.map((status) => ({
    value: status,
    label: ENTRY_STATUS_BADGES[status].label,
    icon: ENTRY_STATUS_ICONS[status],
  })),
];

const pick = <T extends string>(values: readonly T[], value: string): T | undefined =>
  values.find((candidate) => candidate === value);

const collectedBy = (entry: LedgerEntry): string =>
  entry.party === 'vendor' && entry.vendorName && entry.vendorName !== entry.handledByName
    ? `${entry.handledByName} (${entry.vendorName})`
    : entry.handledByName;

export const PaymentsLedgerPanel: React.FC<PaymentsLedgerPanelProps> = ({ fixedStatus, onOpenBooking }) => {
  const [kind, setKind] = useState(ALL);
  const [method, setMethod] = useState(ALL);
  const [party, setParty] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim());

  const filters: LedgerFilters = {
    kind: pick(['payment', 'refund'], kind),
    method: pick(PAYMENT_METHODS, method),
    party: pick(['agency', 'vendor'], party),
    status: fixedStatus ?? pick(PAYMENT_ENTRY_STATUSES, status),
    from: from || undefined,
    to: to || undefined,
    q: debouncedSearch || undefined,
  };
  const ledgerQuery = useLedgerQuery({ ...filters, page, limit: PAGE_LIMIT });
  const ledger = ledgerQuery.data;
  const isPendingQueue = fixedStatus === 'pending';
  const hasActiveFilters =
    [kind, method, party, status].some((value) => value !== ALL) || Boolean(from || to || search);

  const withPageReset =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const resetFilters = () => {
    setKind(ALL);
    setMethod(ALL);
    setParty(ALL);
    setStatus(ALL);
    setFrom('');
    setTo('');
    setSearch('');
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
              onChange={(e) => withPageReset(setSearch)(e.target.value)}
              placeholder="Search receipt, reference or customer..."
              className={`w-full pl-9 pr-3 ${inputClassName}`}
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!fixedStatus && (
              <DropdownFilter
                label="Type"
                value={kind}
                options={KIND_OPTIONS}
                onChange={withPageReset(setKind)}
                icon={<ArrowLeftRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
              />
            )}
            <DropdownFilter
              label="Method"
              value={method}
              options={METHOD_OPTIONS}
              onChange={withPageReset(setMethod)}
              icon={<CreditCard className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
            />
            <DropdownFilter
              label="Collected by"
              value={party}
              options={PARTY_OPTIONS}
              onChange={withPageReset(setParty)}
              icon={<Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
            />
            {!fixedStatus && (
              <DropdownFilter
                label="Status"
                value={status}
                options={STATUS_OPTIONS}
                onChange={withPageReset(setStatus)}
                icon={<Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
              />
            )}
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              From
              <input
                type="date"
                value={from}
                onChange={(e) => withPageReset(setFrom)(e.target.value)}
                className={`px-2.5 ${inputClassName}`}
              />
            </label>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              To
              <input
                type="date"
                value={to}
                onChange={(e) => withPageReset(setTo)(e.target.value)}
                className={`px-2.5 ${inputClassName}`}
              />
            </label>
            {hasActiveFilters && (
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
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {isPendingQueue ? 'Payments Awaiting Confirmation' : 'Payments Ledger'}
            </span>
            <span className="text-xs text-slate-400 font-medium">• {ledger?.meta.total ?? 0} Records</span>
          </div>

          {ledger && (
            <div className="flex flex-wrap items-center gap-3 text-slate-500 dark:text-slate-400">
              {!isPendingQueue && (
                <>
                  <span>
                    Received{' '}
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatInr(ledger.meta.summary.receivedPaise)}
                    </span>
                  </span>
                  <span>
                    Refunded{' '}
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      {formatInr(ledger.meta.summary.refundedPaise)}
                    </span>
                  </span>
                </>
              )}
              <span>
                Awaiting confirmation{' '}
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  {formatInr(ledger.meta.summary.pendingPaise)}
                </span>
              </span>
            </div>
          )}
        </div>

        {ledgerQuery.isLoading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
          </div>
        ) : ledgerQuery.isError ? (
          <div className="p-6 text-xs text-rose-600 dark:text-rose-400">{toUserMessage(ledgerQuery.error)}</div>
        ) : !ledger?.data.length ? (
          <div className="py-12 text-center">
            <ReceiptText className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
            <p className="font-semibold text-base text-slate-600 dark:text-slate-300">
              {isPendingQueue ? 'Nothing is awaiting confirmation' : 'No payment entries found'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {isPendingQueue
                ? 'Payments recorded by vendors will appear here for review'
                : 'Try adjusting your search terms or filters'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b text-[11px] font-semibold uppercase tracking-wider border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                  <th className={`${headerCellBaseClassName} pl-4 pr-3`}>Date / Receipt</th>
                  <th className={headerCellClassName}>Booking</th>
                  <th className={headerCellClassName}>Amount</th>
                  <th className={headerCellClassName}>Method</th>
                  <th className={headerCellClassName}>Collected by</th>
                  <th className={headerCellClassName}>Reference</th>
                  <th className={headerCellClassName}>Recorded by</th>
                  <th className={headerCellClassName}>Status</th>
                  <th className={`${headerCellBaseClassName} pl-3 pr-4`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium">
                {ledger.data.map((entry) => {
                  const badge = ENTRY_STATUS_BADGES[entry.status];
                  const isStruck = entry.status === 'void' || entry.status === 'rejected';
                  return (
                    <tr
                      key={entry.id}
                      className={
                        isStruck ? 'opacity-60' : 'hover:bg-blue-50/30 dark:hover:bg-slate-800/40 transition-colors'
                      }
                    >
                      <td className={`${cellBaseClassName} pl-4 pr-3 whitespace-nowrap`}>
                        <div>{formatDateTime(entry.receivedAt)}</div>
                        <div className="font-mono text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-normal">
                          {entry.receiptNumber}
                        </div>
                      </td>
                      <td className={cellClassName}>
                        <button
                          type="button"
                          onClick={() => onOpenBooking(entry.enquiryId)}
                          className="font-mono font-semibold text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:underline cursor-pointer"
                          title="Open booking"
                        >
                          #{entry.enquiryReference}
                        </button>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-normal">
                          {entry.customerName}
                        </div>
                      </td>
                      <td className={cellClassName}>
                        <div
                          className={`font-semibold text-xs sm:text-sm ${isStruck ? 'line-through' : ''} ${
                            entry.kind === 'refund'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {entry.kind === 'refund' ? '−' : ''}
                          {formatInr(entry.amountPaise)}
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-normal">
                          {PAYMENT_KIND_LABELS[entry.kind]}
                        </div>
                      </td>
                      <td className={cellClassName}>{PAYMENT_METHOD_LABELS[entry.method]}</td>
                      <td className={cellClassName}>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {PAYMENT_PARTY_LABELS[entry.party]}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-normal">
                          {collectedBy(entry)}
                        </div>
                      </td>
                      <td className={`${cellClassName} font-mono`}>{entry.reference ?? '—'}</td>
                      <td className={cellClassName}>{entry.recordedByName ?? '—'}</td>
                      <td className={`${cellBaseClassName} px-3 min-w-28`}>
                        <span className={`inline-block px-2 py-0.5 rounded-[4px] text-xs font-semibold ${badge.className}`}>
                          {badge.label}
                        </span>
                        {entry.statusReason && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-normal">
                            {entry.statusReason}
                          </div>
                        )}
                      </td>
                      <td className={`${cellBaseClassName} pl-3 pr-4 whitespace-nowrap`}>
                        <PaymentEntryActions entry={entry} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {ledger && (
          <PaginationBar
            page={ledger.meta.page}
            totalPages={ledger.meta.totalPages}
            total={ledger.meta.total}
            isLoading={ledgerQuery.isFetching}
            onPageChange={setPage}
            pageSize={PAGE_LIMIT}
            itemLabel="payments"
          />
        )}
      </div>
    </div>
  );
};
