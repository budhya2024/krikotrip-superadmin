import React, { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  useRecordHandoverMutation,
  useUpdateHandoverMutation,
  type PaymentMethod,
  type VendorHandover,
  type VendorSettlement,
} from '../../api/payments';
import { toUserMessage } from '../../lib/api-error';
import { formatInr, fromPaise } from '../../lib/format';
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  dateTimeLocalToIso,
  parseRupeesToPaise,
  toDateTimeLocalValue,
} from '../../lib/payments';

interface HandoverFormModalProps {
  vendorId: string;
  vendorName: string;
  settlement: VendorSettlement;
  handover: VendorHandover | null;
  onClose: () => void;
}

interface HandoverDraft {
  enquiryId: string;
  amount: string;
  method: PaymentMethod;
  handedOverAt: string;
  receivedByName: string;
  reference: string;
  note: string;
}

const RECEIVED_BY_MIN_LENGTH = 2;

const inputClassName =
  'w-full px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white';
const labelClassName = 'block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1';

const initialDraft = (handover: VendorHandover | null): HandoverDraft =>
  handover
    ? {
        enquiryId: handover.enquiryId ?? '',
        amount: String(fromPaise(handover.amountPaise)),
        method: handover.method,
        handedOverAt: toDateTimeLocalValue(new Date(handover.handedOverAt)),
        receivedByName: handover.receivedByName,
        reference: handover.reference ?? '',
        note: handover.note ?? '',
      }
    : {
        enquiryId: '',
        amount: '',
        method: 'cash',
        handedOverAt: toDateTimeLocalValue(new Date()),
        receivedByName: '',
        reference: '',
        note: '',
      };

export const HandoverFormModal: React.FC<HandoverFormModalProps> = ({
  vendorId,
  vendorName,
  settlement,
  handover,
  onClose,
}) => {
  const recordMutation = useRecordHandoverMutation();
  const updateMutation = useUpdateHandoverMutation();
  const [draft, setDraft] = useState<HandoverDraft>(() => initialDraft(handover));
  const [error, setError] = useState<string | null>(null);
  const isSubmitting = recordMutation.isPending || updateMutation.isPending;

  const updateDraft = <K extends keyof HandoverDraft>(key: K, value: HandoverDraft[K]) =>
    setDraft((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountPaise = parseRupeesToPaise(draft.amount);
    if (amountPaise === null) {
      setError('Enter an amount greater than zero.');
      return;
    }
    const receivedByName = draft.receivedByName.trim();
    if (receivedByName.length < RECEIVED_BY_MIN_LENGTH) {
      setError('Enter who received the cash (at least 2 characters).');
      return;
    }
    setError(null);
    const input = {
      enquiryId: draft.enquiryId || null,
      amountPaise,
      method: draft.method,
      handedOverAt: dateTimeLocalToIso(draft.handedOverAt),
      receivedByName,
      reference: draft.reference.trim() || null,
      note: draft.note.trim() || null,
    };
    try {
      if (handover) {
        await updateMutation.mutateAsync({ vendorId, handoverId: handover.id, input });
        toast.success('Handover updated');
      } else {
        await recordMutation.mutateAsync({ vendorId, input });
        toast.success(`Handover of ${formatInr(amountPaise)} recorded`);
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
            <h3 className="font-semibold text-base text-slate-900 dark:text-white">
              {handover ? 'Edit handover' : 'Record handover'}
            </h3>
            <p className="text-[11px] text-slate-500">
              Cash {vendorName} handed to the agency. Cash held now: {formatInr(settlement.summary.cashHeldPaise)}.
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
          <div className="sm:col-span-2">
            <label className={labelClassName}>Booking (optional)</label>
            <select
              value={draft.enquiryId}
              onChange={(e) => updateDraft('enquiryId', e.target.value)}
              className={inputClassName}
            >
              <option value="">Not tied to one booking</option>
              {settlement.bookings.map((booking) => (
                <option key={booking.enquiryId} value={booking.enquiryId}>
                  #{booking.reference} · {booking.customerName} · cash kept {formatInr(booking.cashKeptPaise)}
                </option>
              ))}
            </select>
          </div>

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
            <label className={labelClassName}>Handed over at *</label>
            <input
              type="datetime-local"
              required
              max={toDateTimeLocalValue(new Date())}
              value={draft.handedOverAt}
              onChange={(e) => updateDraft('handedOverAt', e.target.value)}
              className={inputClassName}
            />
          </div>

          <div>
            <label className={labelClassName}>Received by *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={draft.receivedByName}
              onChange={(e) => updateDraft('receivedByName', e.target.value)}
              placeholder="e.g. Office"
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
              className={inputClassName}
            />
          </div>

          <div>
            <label className={labelClassName}>Note</label>
            <input
              type="text"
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
            className="px-4 py-1.5 font-semibold rounded-[4px] bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? 'Saving...' : handover ? 'Save changes' : 'Record handover'}
          </button>
        </div>
      </form>
    </div>
  );
};
