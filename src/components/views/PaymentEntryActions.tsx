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
  'px-2.5 py-1 rounded-[4px] text-xs font-semibold border flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
const outlineButtonClassName =
  'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';
const dangerOutlineButtonClassName =
  'border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40';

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
          <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
            Editable for {formatCountdown(remainingMs)}
          </span>
          {onEdit && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onEdit(entry)}
              className={`${actionButtonClassName} ${outlineButtonClassName}`}
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
          )}
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setIsDeleteOpen(true)}
            className={`${actionButtonClassName} ${dangerOutlineButtonClassName}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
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
            className={`${actionButtonClassName} bg-emerald-600 border-emerald-600 hover:bg-emerald-700 text-white`}
          >
            <Check className="w-3.5 h-3.5" />
            Confirm
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setReasonAction('reject')}
            className={`${actionButtonClassName} ${dangerOutlineButtonClassName}`}
          >
            <X className="w-3.5 h-3.5" />
            Reject
          </button>
        </>
      )}

      {isVoidable && !isAwaitingReview && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => setReasonAction('void')}
          className={`${actionButtonClassName} ${outlineButtonClassName}`}
          title="Void this entry so it no longer counts"
        >
          <Ban className="w-3.5 h-3.5" />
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
