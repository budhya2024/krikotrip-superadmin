import React, { useState } from 'react';
import { AlertTriangle, IndianRupee, ListChecks, Loader2, Minus, Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  useEnquiryPaymentsQuery,
  useUpdatePaymentSettingsMutation,
  type EnquiryPayments,
  type PaymentEntry,
} from '../../api/payments';
import { toUserMessage } from '../../lib/api-error';
import { formatDateTime, formatInr } from '../../lib/format';
import {
  ENTRY_STATUS_BADGES,
  PAYMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_PARTY_LABELS,
  PLAN_STATUS_BADGES,
  bookingPaymentStatusBadge,
  describeDue,
} from '../../lib/payments';
import { PaymentEntryActions } from './PaymentEntryActions';
import { PaymentEntryFormModal, type PaymentEntryFormMode } from './PaymentEntryFormModal';
import { PaymentPlanEditorModal } from './PaymentPlanEditorModal';

interface BookingPaymentsSectionProps {
  enquiryId: string;
}

const tableWrapperClassName =
  'overflow-x-auto rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800';
const tableHeadRowClassName =
  'border-b text-[11px] font-semibold uppercase tracking-wider border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400';
const headerCellClassName = 'py-2.5 px-3 font-semibold whitespace-nowrap text-left';
const cellClassName = 'py-2.5 px-3 whitespace-nowrap align-top text-slate-700 dark:text-slate-300';
const pillClassName = 'inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-semibold';
const subheadingClassName = 'text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400';
const textActionClassName =
  'text-xs font-semibold hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed';

const PaymentSummaryBar: React.FC<{ payments: EnquiryPayments }> = ({ payments }) => {
  const { summary } = payments;
  const statusBadge = bookingPaymentStatusBadge(summary.paymentStatus, summary.finalPricePaise !== null);
  const progressPercent =
    summary.finalPricePaise && summary.finalPricePaise > 0
      ? Math.min(100, Math.round((summary.receivedPaise / summary.finalPricePaise) * 100))
      : 0;

  const figures = [
    {
      label: 'Final Price',
      value: summary.finalPricePaise === null ? 'Price pending' : formatInr(summary.finalPricePaise),
      className: 'text-slate-800 dark:text-slate-200',
    },
    { label: 'Received', value: formatInr(summary.receivedPaise), className: 'text-emerald-600 dark:text-emerald-400' },
    {
      label: 'Awaiting Confirmation',
      value: formatInr(summary.pendingPaise),
      className: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: 'Balance',
      value: summary.balancePaise === null ? '—' : formatInr(summary.balancePaise),
      className: 'text-rose-600 dark:text-rose-400',
    },
  ];

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {figures.map((figure) => (
          <div
            key={figure.label}
            className="p-2 rounded-[4px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          >
            <span className="text-slate-400 block text-[10px]">{figure.label}</span>
            <span className={`font-semibold ${figure.className}`}>{figure.value}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 rounded-[4px] bg-slate-200 dark:bg-slate-700 overflow-hidden">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${progressPercent}%` }} />
        </div>
        <span className="text-[11px] font-semibold text-slate-500">{progressPercent}%</span>
        <span className={`${pillClassName} ${statusBadge.className}`}>{statusBadge.label}</span>
      </div>
    </div>
  );
};

const collectedByLabel = (entry: PaymentEntry): string =>
  entry.party === 'vendor'
    ? `${entry.handledByName}${entry.vendorName && entry.vendorName !== entry.handledByName ? ` (${entry.vendorName})` : ''}`
    : entry.handledByName;

export const BookingPaymentsSection: React.FC<BookingPaymentsSectionProps> = ({ enquiryId }) => {
  const paymentsQuery = useEnquiryPaymentsQuery(enquiryId);
  const settingsMutation = useUpdatePaymentSettingsMutation();
  const [formMode, setFormMode] = useState<PaymentEntryFormMode | null>(null);
  const [isPlanEditorOpen, setIsPlanEditorOpen] = useState(false);

  const payments = paymentsQuery.data;

  const handleToggleVendorCollection = async () => {
    if (!payments) return;
    try {
      const next = !payments.vendorCollectionAllowed;
      await settingsMutation.mutateAsync({ enquiryId, vendorCollectionAllowed: next });
      toast.success(next ? 'Vendor may now collect payments' : 'Vendor collection turned off');
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  return (
    <div className="p-4 rounded-[4px] border space-y-3 text-xs bg-slate-50/70 border-slate-200 dark:bg-slate-800/40 dark:border-slate-700/80">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <IndianRupee className="w-4 h-4 text-emerald-600" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Payments</h4>
        </div>
        {payments && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFormMode({ type: 'create', kind: 'payment' })}
              className={`${textActionClassName} text-blue-600 dark:text-blue-400`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Payment</span>
            </button>
            <button
              type="button"
              onClick={() => setFormMode({ type: 'create', kind: 'refund' })}
              className={`${textActionClassName} text-rose-600 dark:text-rose-400`}
            >
              <Minus className="w-3.5 h-3.5" />
              <span>Record Refund</span>
            </button>
          </div>
        )}
      </div>

      {paymentsQuery.isLoading && (
        <div className="py-6 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
        </div>
      )}

      {paymentsQuery.isError && (
        <div className="p-3 rounded-[4px] bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300">
          {toUserMessage(paymentsQuery.error)}
        </div>
      )}

      {payments && (
        <>
          <PaymentSummaryBar payments={payments} />

          <label
            className={`flex items-center justify-between gap-3 p-3 rounded-[4px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 ${
              payments.assignedVendor ? 'cursor-pointer' : 'opacity-60'
            }`}
          >
            <span>
              <span className="font-semibold text-sm text-slate-900 dark:text-white block">Vendor may collect payments</span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                {payments.assignedVendor
                  ? `${payments.assignedVendor.businessName} can record collections, which you confirm.`
                  : 'Assign a vendor to this booking first.'}
              </span>
            </span>
            <input
              type="checkbox"
              className="w-4 h-4 accent-blue-600"
              checked={payments.vendorCollectionAllowed}
              disabled={!payments.assignedVendor || settingsMutation.isPending}
              onChange={handleToggleVendorCollection}
            />
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={`${subheadingClassName} flex items-center gap-1.5`}>
                <ListChecks className="w-3.5 h-3.5 text-blue-600" />
                Payment Plan
              </span>
              <button
                type="button"
                disabled={payments.summary.finalPricePaise === null}
                onClick={() => setIsPlanEditorOpen(true)}
                title={payments.summary.finalPricePaise === null ? 'Set the final price first' : undefined}
                className={`${textActionClassName} text-blue-600 dark:text-blue-400`}
              >
                {payments.plan.length ? 'Edit Plan' : 'Add Plan'}
              </button>
            </div>

            {payments.summary.planOutOfBalance && (
              <div className="p-3 rounded-[4px] bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                Plan needs update: its parts no longer add up to the final price.
              </div>
            )}

            {payments.plan.length > 0 ? (
              <div className={tableWrapperClassName}>
                <table className="min-w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className={tableHeadRowClassName}>
                      <th className={headerCellClassName}>Part</th>
                      <th className={headerCellClassName}>Due</th>
                      <th className={headerCellClassName}>Amount</th>
                      <th className={headerCellClassName}>Paid</th>
                      <th className={headerCellClassName}>Collector</th>
                      <th className={headerCellClassName}>Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80 font-medium">
                    {payments.plan.map((item) => {
                      const badge = PLAN_STATUS_BADGES[item.status];
                      return (
                        <tr key={item.id}>
                          <td className={`${cellClassName} font-semibold text-slate-900 dark:text-white`}>{item.label}</td>
                          <td className={cellClassName}>{describeDue(item.dueOn, item.dueDate)}</td>
                          <td className={cellClassName}>{formatInr(item.amountPaise)}</td>
                          <td className={cellClassName}>{formatInr(item.paidPaise)}</td>
                          <td className={cellClassName}>{PAYMENT_PARTY_LABELS[item.collector]}</td>
                          <td className={cellClassName}>
                            <span className={`${pillClassName} ${badge.className}`}>{badge.label}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No plan. Payments are tracked the same way; add a plan when the booking is paid in parts.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <span className={`${subheadingClassName} block`}>Ledger</span>
            {payments.entries.length > 0 ? (
              <div className={tableWrapperClassName}>
                <table className="min-w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className={tableHeadRowClassName}>
                      <th className={headerCellClassName}>Date / Receipt</th>
                      <th className={headerCellClassName}>Amount</th>
                      <th className={headerCellClassName}>Method</th>
                      <th className={headerCellClassName}>Collected By</th>
                      <th className={headerCellClassName}>Reference</th>
                      <th className={headerCellClassName}>Recorded By</th>
                      <th className={headerCellClassName}>Status</th>
                      <th className={headerCellClassName}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80 font-medium">
                    {payments.entries.map((entry) => {
                      const badge = ENTRY_STATUS_BADGES[entry.status];
                      const isStruck = entry.status === 'void' || entry.status === 'rejected';
                      return (
                        <tr key={entry.id} className={isStruck ? 'opacity-60' : undefined}>
                          <td className={cellClassName}>
                            <div className="text-slate-800 dark:text-slate-200">{formatDateTime(entry.receivedAt)}</div>
                            <div className="font-mono text-[11px] text-blue-600 dark:text-blue-400">{entry.receiptNumber}</div>
                          </td>
                          <td className={cellClassName}>
                            <div
                              className={`font-semibold ${isStruck ? 'line-through' : ''} ${
                                entry.kind === 'refund'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {entry.kind === 'refund' ? '−' : ''}
                              {formatInr(entry.amountPaise)}
                            </div>
                            <div className="text-[11px] text-slate-400 font-normal">{PAYMENT_KIND_LABELS[entry.kind]}</div>
                          </td>
                          <td className={cellClassName}>{PAYMENT_METHOD_LABELS[entry.method]}</td>
                          <td className={cellClassName}>
                            <div className="font-semibold text-slate-900 dark:text-white">{PAYMENT_PARTY_LABELS[entry.party]}</div>
                            <div className="text-[11px] text-slate-400 font-normal">{collectedByLabel(entry)}</div>
                          </td>
                          <td className={`${cellClassName} font-mono text-[11px]`}>{entry.reference ?? '—'}</td>
                          <td className={cellClassName}>{entry.recordedByName ?? '—'}</td>
                          <td className={`${cellClassName} whitespace-normal min-w-28`}>
                            <span className={`${pillClassName} ${badge.className}`}>{badge.label}</span>
                            {entry.statusReason && (
                              <div className="text-[11px] text-slate-500 mt-0.5 font-normal">{entry.statusReason}</div>
                            )}
                            {entry.note && (
                              <div className="text-[11px] text-slate-400 mt-0.5 italic font-normal">{entry.note}</div>
                            )}
                          </td>
                          <td className={cellClassName}>
                            <PaymentEntryActions
                              entry={entry}
                              onEdit={(editable) => setFormMode({ type: 'edit', entry: editable })}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-400">No payments or refunds recorded yet.</p>
            )}
          </div>

          {formMode && (
            <PaymentEntryFormModal mode={formMode} payments={payments} onClose={() => setFormMode(null)} />
          )}

          {isPlanEditorOpen && payments.summary.finalPricePaise !== null && (
            <PaymentPlanEditorModal
              payments={payments}
              finalPricePaise={payments.summary.finalPricePaise}
              onClose={() => setIsPlanEditorOpen(false)}
            />
          )}
        </>
      )}
    </div>
  );
};
