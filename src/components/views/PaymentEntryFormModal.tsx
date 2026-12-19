import React, { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  useRecordPaymentMutation,
  useUpdatePaymentMutation,
  type EnquiryPayments,
  type PaymentEntry,
  type PaymentKind,
  type PaymentMethod,
  type PaymentParty,
} from '../../api/payments';
import { toUserMessage } from '../../lib/api-error';
import { formatInr, fromPaise } from '../../lib/format';
import {
  PAYMENT_KIND_LABELS,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  dateTimeLocalToIso,
  parseRupeesToPaise,
  toDateTimeLocalValue,
} from '../../lib/payments';

export type PaymentEntryFormMode =
  | { type: 'create'; kind: PaymentKind }
  | { type: 'edit'; entry: PaymentEntry };

interface PaymentEntryFormModalProps {
  mode: PaymentEntryFormMode;
  payments: EnquiryPayments;
  onClose: () => void;
}

interface EntryDraft {
  amount: string;
  method: PaymentMethod;
  receivedAt: string;
  party: PaymentParty;
  handledByName: string;
  reference: string;
  note: string;
}

const HANDLED_BY_MIN_LENGTH = 2;

const inputClassName =
  'w-full px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white';
const labelClassName = 'block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1';

const initialDraft = (mode: PaymentEntryFormMode): EntryDraft => {
  if (mode.type === 'edit') {
    const { entry } = mode;
    return {
      amount: String(fromPaise(entry.amountPaise)),
      method: entry.method,
      receivedAt: toDateTimeLocalValue(new Date(entry.receivedAt)),
      party: entry.party,
      handledByName: entry.handledByName,
      reference: entry.reference ?? '',
      note: entry.note ?? '',
    };
  }
  return {
    amount: '',
    method: 'upi',
    receivedAt: toDateTimeLocalValue(new Date()),
    party: 'agency',
    handledByName: '',
    reference: '',
    note: '',
  };
};

const toNullable = (value: string): string | null => value.trim() || null;

const amountHint = (kind: PaymentKind, payments: EnquiryPayments): string | null => {
  const { balancePaise, receivedPaise } = payments.summary;
  if (kind === 'refund') return `Up to ${formatInr(receivedPaise)} received`;
  return balancePaise === null ? 'Price pending: any advance is allowed' : `Balance ${formatInr(balancePaise)}`;
};

export const PaymentEntryFormModal: React.FC<PaymentEntryFormModalProps> = ({ mode, payments, onClose }) => {
  const recordMutation = useRecordPaymentMutation();
  const updateMutation = useUpdatePaymentMutation();
  const [draft, setDraft] = useState<EntryDraft>(() => initialDraft(mode));
  const [error, setError] = useState<string | null>(null);

  const kind = mode.type === 'edit' ? mode.entry.kind : mode.kind;
  const isSubmitting = recordMutation.isPending || updateMutation.isPending;
  const assignedVendor = payments.assignedVendor;
  const title =
    mode.type === 'edit'
      ? `Edit ${mode.entry.receiptNumber}`
      : kind === 'refund'
        ? 'Record refund'
        : 'Record payment';

  const updateDraft = <K extends keyof EntryDraft>(key: K, value: EntryDraft[K]) =>
    setDraft((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountPaise = parseRupeesToPaise(draft.amount);
    if (amountPaise === null) {
      setError('Enter an amount greater than zero.');
      return;
    }
    const handledByName = draft.handledByName.trim();
    if (handledByName && handledByName.length < HANDLED_BY_MIN_LENGTH) {
      setError('Handled by needs at least 2 characters.');
      return;
    }
    setError(null);
    const shared = {
      amountPaise,
      method: draft.method,
      receivedAt: dateTimeLocalToIso(draft.receivedAt),
      reference: toNullable(draft.reference),
      note: toNullable(draft.note),
    };
    try {
      if (mode.type === 'edit') {
        await updateMutation.mutateAsync({
          entryId: mode.entry.id,
          input: handledByName ? { ...shared, handledByName } : shared,
        });
        toast.success(`${mode.entry.receiptNumber} updated`);
      } else {
        await recordMutation.mutateAsync({
          enquiryId: payments.enquiryId,
          input: { ...shared, kind, party: draft.party, handledByName: handledByName || null },
        });
        toast.success(`${PAYMENT_KIND_LABELS[kind]} of ${formatInr(amountPaise)} recorded`);
      }
      onClose();
    } catch (submitError: unknown) {
      setError(toUserMessage(submitError));
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-[4px] border p-5 shadow-2xl space-y-4 text-xs bg-white border-slate-200 text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-100"
      >
        <div className="flex items-start justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-semibold text-base text-slate-900 dark:text-white">{title}</h3>
            <p className="text-[11px] text-slate-500">
              Booking #{payments.reference}. Entries can be changed for 10 minutes after recording.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[4px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-2 rounded-[4px] bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClassName}>Amount (₹) *</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              autoFocus
              value={draft.amount}
              onChange={(e) => updateDraft('amount', e.target.value)}
              className={inputClassName}
            />
            <span className="text-[10px] text-slate-400">{amountHint(kind, payments)}</span>
          </div>

          <div>
            <label className={labelClassName}>Method *</label>
            <select
              value={draft.method}
              onChange={(e) =>
                updateDraft('method', PAYMENT_METHODS.find((method) => method === e.target.value) ?? 'other')
              }
              className={inputClassName}
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {PAYMENT_METHOD_LABELS[method]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClassName}>{kind === 'refund' ? 'Paid out at' : 'Received at'} *</label>
            <input
              type="datetime-local"
              required
              max={toDateTimeLocalValue(new Date())}
              value={draft.receivedAt}
              onChange={(e) => updateDraft('receivedAt', e.target.value)}
              className={inputClassName}
            />
          </div>

          <div>
            <label className={labelClassName}>{kind === 'refund' ? 'Paid by' : 'Collected by'}</label>
            <select
              value={draft.party}
              disabled={mode.type === 'edit' || !assignedVendor}
              onChange={(e) => updateDraft('party', e.target.value === 'vendor' ? 'vendor' : 'agency')}
              className={`${inputClassName} disabled:opacity-60`}
            >
              <option value="agency">Agency (KrikoTrip)</option>
              {(assignedVendor || draft.party === 'vendor') && (
                <option value="vendor">Vendor{assignedVendor ? ` (${assignedVendor.businessName})` : ''}</option>
              )}
            </select>
          </div>

          <div>
            <label className={labelClassName}>Handled by</label>
            <input
              type="text"
              maxLength={120}
              value={draft.handledByName}
              onChange={(e) => updateDraft('handledByName', e.target.value)}
              placeholder={draft.party === 'vendor' ? 'e.g. Ramesh (driver)' : 'Defaults to your name'}
              className={inputClassName}
            />
          </div>

          <div>
            <label className={labelClassName}>Reference</label>
            <input
              type="text"
              maxLength={120}
              value={draft.reference}
              onChange={(e) => updateDraft('reference', e.target.value)}
              placeholder="UPI ID, UTR or cheque number"
              className={inputClassName}
            />
          </div>

          <div className="sm:col-span-2">
            <label className={labelClassName}>Note</label>
            <textarea
              rows={2}
              maxLength={500}
              value={draft.note}
              onChange={(e) => updateDraft('note', e.target.value)}
              className={inputClassName}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 font-semibold rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className={`px-4 py-1.5 font-semibold rounded-[4px] text-white disabled:opacity-50 cursor-pointer ${
              kind === 'refund' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {isSubmitting ? 'Saving...' : mode.type === 'edit' ? 'Save changes' : title}
          </button>
        </div>
      </form>
    </div>
  );
};
