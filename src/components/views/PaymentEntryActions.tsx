import React, { useState } from 'react';
import { Ban, Check, Pencil, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  useConfirmPaymentMutation,
  useDeletePaymentMutation,
  useRejectPaymentMutation,
  useVoidPaymentMutation,
  type PaymentEntry,
} from '../../api/payments';
import { toUserMessage } from '../../lib/api-error';
import { formatInr } from '../../lib/format';
import { formatCountdown } from '../../lib/payments';
import { useRemainingTime } from '../../hooks/use-remaining-time';
import { DeleteConfirmModal } from '../common/DeleteConfirmModal';
import { ReasonPromptModal } from '../common/ReasonPromptModal';

interface PaymentEntryActionsProps {
  entry: PaymentEntry;
  onEdit?: (entry: PaymentEntry) => void;
}

type ReasonAction = 'reject' | 'void';

const actionButtonClassName =
  'px-2 py-1 rounded-[4px] text-[11px] font-semibold flex items-center gap-1 disabled:opacity-50 cursor-pointer';

export const PaymentEntryActions: React.FC<PaymentEntryActionsProps> = ({ entry, onEdit }) => {
  const remainingMs = useRemainingTime(entry.editableUntil, entry.canEdit);
  const confirmMutation = useConfirmPaymentMutation();
  const rejectMutation = useRejectPaymentMutation();
  const voidMutation = useVoidPaymentMutation();
  const deleteMutation = useDeletePaymentMutation();
  const [reasonAction, setReasonAction] = useState<ReasonAction | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const isEditable = entry.canEdit && remainingMs > 0;
  const isAwaitingReview = entry.status === 'pending';
  const isVoidable = entry.status === 'confirmed' && !isEditable;
  const isBusy =
    confirmMutation.isPending || rejectMutation.isPending || voidMutation.isPending || deleteMutation.isPending;
  const amountLabel = formatInr(entry.amountPaise);

  const runAction = async (action: () => Promise<unknown>, successMessage: string) => {
    try {
      await action();
      toast.success(successMessage);
      return true;
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
      return false;
    }
  };

  const handleReason = async (reason: string) => {
    const succeeded =
      reasonAction === 'reject'
        ? await runAction(
            () => rejectMutation.mutateAsync({ entryId: entry.id, reason }),
            `${entry.receiptNumber} rejected`,
          )
        : await runAction(
            () => voidMutation.mutateAsync({ entryId: entry.id, reason }),
            `${entry.receiptNumber} voided`,
          );
    if (succeeded) setReasonAction(null);
  };

  if (!isEditable && !isAwaitingReview && !isVoidable) return null;

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {isEditable && (
        <>
          <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
            Editable for {formatCountdown(remainingMs)}
          </span>
          {onEdit && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onEdit(entry)}
              className={`${actionButtonClassName} border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200`}
            >
              <Pencil className="w-3 h-3" />
              Edit
            </button>
          )}
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setIsDeleteOpen(true)}
            className={`${actionButtonClassName} border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400`}
          >
            <Trash2 className="w-3 h-3" />
            Delete
          </button>
        </>
      )}

      {isAwaitingReview && (
        <>
          <button
            type="button"
            disabled={isBusy}
            onClick={() =>
              runAction(() => confirmMutation.mutateAsync(entry.id), `${entry.receiptNumber} confirmed`)
            }
            className={`${actionButtonClassName} bg-emerald-600 hover:bg-emerald-700 text-white`}
          >
            <Check className="w-3 h-3" />
            Confirm
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setReasonAction('reject')}
            className={`${actionButtonClassName} bg-rose-600 hover:bg-rose-700 text-white`}
          >
            <X className="w-3 h-3" />
            Reject
          </button>
        </>
      )}

      {isVoidable && !isAwaitingReview && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => setReasonAction('void')}
          className={`${actionButtonClassName} border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300`}
          title="Void this entry so it no longer counts"
        >
          <Ban className="w-3 h-3" />
          Void
        </button>
      )}

      {reasonAction && (
        <ReasonPromptModal
          title={reasonAction === 'reject' ? `Reject ${amountLabel} collection` : `Void ${entry.receiptNumber}`}
          description={
            reasonAction === 'reject'
              ? 'The vendor sees this reason. The amount will not count toward the booking.'
              : 'The entry stays visible, struck through, and stops counting toward any total.'
          }
          confirmLabel={reasonAction === 'reject' ? 'Reject' : 'Void entry'}
          isSubmitting={isBusy}
          onClose={() => setReasonAction(null)}
          onConfirm={handleReason}
        />
      )}

      <DeleteConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={() =>
          runAction(() => deleteMutation.mutateAsync(entry.id), `${entry.receiptNumber} deleted`)
        }
        title="Delete entry"
        itemName={`${entry.receiptNumber} (${amountLabel})`}
        itemType="Entry"
        warningMessage="The entry is removed from the ledger and the booking totals are recalculated."
      />
    </div>
  );
};
