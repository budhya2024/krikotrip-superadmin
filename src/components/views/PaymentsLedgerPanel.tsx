import React, { useState } from 'react';
import { Download, Loader2, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  downloadLedgerCsv,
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

const ALL = 'all';
const PAGE_LIMIT = 20;
const headerCellClassName = 'py-3 px-3 font-semibold whitespace-nowrap text-left';
const cellClassName = 'py-3 px-3 whitespace-nowrap align-top';
const dateInputClassName =
  'px-2.5 py-1.5 text-xs rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white';

const optionsFrom = <T extends string>(
  allLabel: string,
  values: readonly T[],
  labelOf: (value: T) => string,
): DropdownFilterOption[] => [
  { value: ALL, label: allLabel },
  ...values.map((value) => ({ value, label: labelOf(value) })),
];

const KIND_OPTIONS = optionsFrom('All types', ['payment', 'refund'], (kind) => PAYMENT_KIND_LABELS[kind]);
const METHOD_OPTIONS = optionsFrom('All methods', PAYMENT_METHODS, (method) => PAYMENT_METHOD_LABELS[method]);
const PARTY_OPTIONS = optionsFrom('Agency & vendor', ['agency', 'vendor'], (party) => PAYMENT_PARTY_LABELS[party]);
const STATUS_OPTIONS = optionsFrom('All statuses', PAYMENT_ENTRY_STATUSES, (status) => ENTRY_STATUS_BADGES[status].label);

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
  const [isExporting, setIsExporting] = useState(false);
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

  const withPageReset =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await downloadLedgerCsv(filters);
      toast.success('Ledger CSV downloaded');
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => withPageReset(setSearch)(e.target.value)}
            placeholder="Search receipt, reference or customer"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          />
        </div>
        {!fixedStatus && (
          <DropdownFilter label="Type" value={kind} options={KIND_OPTIONS} onChange={withPageReset(setKind)} />
        )}
        <DropdownFilter label="Method" value={method} options={METHOD_OPTIONS} onChange={withPageReset(setMethod)} />
        <DropdownFilter label="Collected by" value={party} options={PARTY_OPTIONS} onChange={withPageReset(setParty)} />
        {!fixedStatus && (
          <DropdownFilter label="Status" value={status} options={STATUS_OPTIONS} onChange={withPageReset(setStatus)} />
        )}
        <label className="flex items-center gap-1 text-[11px] text-slate-500">
          From
          <input
            type="date"
            value={from}
            onChange={(e) => withPageReset(setFrom)(e.target.value)}
            className={dateInputClassName}
          />
        </label>
        <label className="flex items-center gap-1 text-[11px] text-slate-500">
          To
          <input type="date" value={to} onChange={(e) => withPageReset(setTo)(e.target.value)} className={dateInputClassName} />
        </label>
        {!fixedStatus && (
          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="ml-auto px-3 py-2 text-xs font-semibold rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Export CSV
          </button>
        )}
      </div>

      {ledger && !fixedStatus && (
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-[4px] border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 block">Received</span>
            <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {formatInr(ledger.meta.summary.receivedPaise)}
            </span>
          </div>
          <div className="p-3 rounded-[4px] border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 block">Refunded</span>
            <span className="text-lg font-bold text-rose-600 dark:text-rose-400">
              {formatInr(ledger.meta.summary.refundedPaise)}
            </span>
          </div>
          <div className="p-3 rounded-[4px] border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 block">Awaiting confirmation</span>
            <span className="text-lg font-bold text-amber-600 dark:text-amber-400">
              {formatInr(ledger.meta.summary.pendingPaise)}
            </span>
          </div>
        </div>
      )}

      <div className="rounded-[4px] border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 overflow-x-auto">
        {ledgerQuery.isLoading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
          </div>
        ) : ledgerQuery.isError ? (
          <div className="p-6 text-xs text-rose-600 dark:text-rose-400">{toUserMessage(ledgerQuery.error)}</div>
        ) : !ledger?.data.length ? (
          <div className="p-12 text-center text-xs text-slate-400">
            {fixedStatus === 'pending' ? 'Nothing is awaiting confirmation.' : 'No entries match these filters.'}
          </div>
        ) : (
          <table className="min-w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-[11px] uppercase tracking-wider">
              <tr>
                <th className={headerCellClassName}>Date / Receipt</th>
                <th className={headerCellClassName}>Booking</th>
                <th className={headerCellClassName}>Amount</th>
                <th className={headerCellClassName}>Method</th>
                <th className={headerCellClassName}>Collected by</th>
                <th className={headerCellClassName}>Reference</th>
                <th className={headerCellClassName}>Recorded by</th>
                <th className={headerCellClassName}>Status</th>
                <th className={headerCellClassName}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {ledger.data.map((entry) => {
                const badge = ENTRY_STATUS_BADGES[entry.status];
                const isStruck = entry.status === 'void' || entry.status === 'rejected';
                return (
                  <tr key={entry.id} className={isStruck ? 'opacity-60' : 'hover:bg-blue-50/30 dark:hover:bg-slate-800/40'}>
                    <td className={cellClassName}>
                      <div>{formatDateTime(entry.receivedAt)}</div>
                      <div className="font-mono text-[10px] text-slate-400">{entry.receiptNumber}</div>
                    </td>
                    <td className={cellClassName}>
                      <button
                        type="button"
                        onClick={() => onOpenBooking(entry.enquiryId)}
                        className="font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        #{entry.enquiryReference}
                      </button>
                      <div className="text-[11px] text-slate-500">{entry.customerName}</div>
                    </td>
                    <td className={cellClassName}>
                      <div
                        className={`font-bold ${isStruck ? 'line-through' : ''} ${
                          entry.kind === 'refund' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {entry.kind === 'refund' ? '−' : ''}
                        {formatInr(entry.amountPaise)}
                      </div>
                      <div className="text-[10px] text-slate-400">{PAYMENT_KIND_LABELS[entry.kind]}</div>
                    </td>
                    <td className={cellClassName}>{PAYMENT_METHOD_LABELS[entry.method]}</td>
                    <td className={cellClassName}>
                      <div className="font-semibold">{PAYMENT_PARTY_LABELS[entry.party]}</div>
                      <div className="text-[10px] text-slate-500">{collectedBy(entry)}</div>
                    </td>
                    <td className={`${cellClassName} font-mono text-[10px]`}>{entry.reference ?? '—'}</td>
                    <td className={cellClassName}>{entry.recordedByName ?? '—'}</td>
                    <td className={`${cellClassName} whitespace-normal min-w-28`}>
                      <span className={`px-2 py-0.5 rounded-[4px] text-[10px] font-semibold ${badge.className}`}>
                        {badge.label}
                      </span>
                      {entry.statusReason && <div className="text-[10px] text-slate-500 mt-0.5">{entry.statusReason}</div>}
                    </td>
                    <td className={cellClassName}>
                      <PaymentEntryActions entry={entry} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {ledger && (
        <PaginationBar
          page={ledger.meta.page}
          totalPages={ledger.meta.totalPages}
          total={ledger.meta.total}
          isLoading={ledgerQuery.isFetching}
          onPageChange={setPage}
        />
      )}
    </div>
  );
};
