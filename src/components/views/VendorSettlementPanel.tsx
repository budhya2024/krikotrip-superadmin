import React, { useState } from 'react';
import { Ban, HandCoins, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  useDeleteHandoverMutation,
  useVendorSettlementQuery,
  useVoidHandoverMutation,
  type VendorHandover,
  type VendorSettlement,
} from '../../api/payments';
import { toUserMessage } from '../../lib/api-error';
import { formatDate, formatDateTime, formatInr } from '../../lib/format';
import { ENTRY_STATUS_BADGES, PAYMENT_METHOD_LABELS, formatCountdown } from '../../lib/payments';
import { useRemainingTime } from '../../hooks/use-remaining-time';
import { DeleteConfirmModal } from '../common/DeleteConfirmModal';
import { ReasonPromptModal } from '../common/ReasonPromptModal';
import { HandoverFormModal } from './HandoverFormModal';

interface VendorSettlementPanelProps {
  vendorId: string;
  vendorName: string;
}

interface HandoverRowProps {
  vendorId: string;
  handover: VendorHandover;
  bookingReference: string | null;
  onEdit: (handover: VendorHandover) => void;
}

const headerCellClassName = 'py-2 px-2 font-semibold whitespace-nowrap text-left';
const cellClassName = 'py-2 px-2 whitespace-nowrap align-top';
const actionButtonClassName =
  'px-2 py-1 rounded-[4px] text-[11px] font-semibold flex items-center gap-1 disabled:opacity-50 cursor-pointer';

const netBalanceLabel = (owedToVendorPaise: number): { label: string; className: string } => {
  if (owedToVendorPaise > 0) {
    return { label: 'Agency owes vendor', className: 'text-blue-600 dark:text-blue-400' };
  }
  if (owedToVendorPaise < 0) {
    return { label: 'Vendor owes agency', className: 'text-rose-600 dark:text-rose-400' };
  }
  return { label: 'Settled', className: 'text-emerald-600 dark:text-emerald-400' };
};

const SettlementSummary: React.FC<{ settlement: VendorSettlement }> = ({ settlement }) => {
  const { summary } = settlement;
  const net = netBalanceLabel(summary.owedToVendorPaise);
  const figures = [
    { label: 'Completed share', value: summary.completedSharePaise },
    { label: 'Upcoming share', value: summary.upcomingSharePaise },
    { label: 'Collected from customers', value: summary.collectedPaise },
    { label: 'Refunded by vendor', value: summary.refundedByVendorPaise },
    { label: 'Handed over', value: summary.handedOverPaise },
    { label: 'Cash held', value: summary.cashHeldPaise },
    { label: 'Payouts paid', value: summary.payoutsPaidPaise },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {figures.map((figure) => (
        <div
          key={figure.label}
          className="p-2.5 rounded-[4px] border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
        >
          <span className="text-[10px] text-slate-500 block">{figure.label}</span>
          <span className="text-sm font-bold text-slate-900 dark:text-white">{formatInr(figure.value)}</span>
        </div>
      ))}
      <div className="p-2.5 rounded-[4px] border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
        <span className="text-[10px] text-slate-500 block">Net balance · {net.label}</span>
        <span className={`text-sm font-bold ${net.className}`}>{formatInr(Math.abs(summary.owedToVendorPaise))}</span>
      </div>
    </div>
  );
};

const HandoverRow: React.FC<HandoverRowProps> = ({ vendorId, handover, bookingReference, onEdit }) => {
  const remainingMs = useRemainingTime(handover.editableUntil, handover.canEdit);
  const deleteMutation = useDeleteHandoverMutation();
  const voidMutation = useVoidHandoverMutation();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isVoidOpen, setIsVoidOpen] = useState(false);

  const isEditable = handover.canEdit && remainingMs > 0;
  const isVoid = handover.status === 'void';
  const isBusy = deleteMutation.isPending || voidMutation.isPending;
  const badge = ENTRY_STATUS_BADGES[handover.status];

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync({ vendorId, handoverId: handover.id });
      toast.success('Handover deleted');
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  const handleVoid = async (reason: string) => {
    try {
      await voidMutation.mutateAsync({ vendorId, handoverId: handover.id, reason });
      toast.success('Handover voided');
      setIsVoidOpen(false);
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  return (
    <tr className={isVoid ? 'opacity-60' : undefined}>
      <td className={cellClassName}>{formatDateTime(handover.handedOverAt)}</td>
      <td className={`${cellClassName} font-bold ${isVoid ? 'line-through' : ''}`}>{formatInr(handover.amountPaise)}</td>
      <td className={cellClassName}>{PAYMENT_METHOD_LABELS[handover.method]}</td>
      <td className={cellClassName}>{handover.receivedByName}</td>
      <td className={`${cellClassName} font-mono text-[10px]`}>{bookingReference ? `#${bookingReference}` : '—'}</td>
      <td className={`${cellClassName} font-mono text-[10px]`}>{handover.reference ?? '—'}</td>
      <td className={`${cellClassName} whitespace-normal min-w-24`}>
        <span className={`px-2 py-0.5 rounded-[4px] text-[10px] font-semibold ${badge.className}`}>{badge.label}</span>
        {handover.statusReason && <div className="text-[10px] text-slate-500 mt-0.5">{handover.statusReason}</div>}
      </td>
      <td className={cellClassName}>
        <div className="flex items-center gap-1.5">
          {isEditable && (
            <>
              <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                Editable for {formatCountdown(remainingMs)}
              </span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onEdit(handover)}
                className={`${actionButtonClassName} border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200`}
              >
                <Pencil className="w-3 h-3" />
                Edit
              </button>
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
          {!isEditable && !isVoid && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setIsVoidOpen(true)}
              className={`${actionButtonClassName} border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300`}
            >
              <Ban className="w-3 h-3" />
              Void
            </button>
          )}
        </div>
        {isVoidOpen && (
          <ReasonPromptModal
            title="Void handover"
            description="The handover stays visible and stops counting toward the vendor's cash held."
            confirmLabel="Void handover"
            isSubmitting={voidMutation.isPending}
            onClose={() => setIsVoidOpen(false)}
            onConfirm={handleVoid}
          />
        )}
        <DeleteConfirmModal
          isOpen={isDeleteOpen}
          onClose={() => setIsDeleteOpen(false)}
          onConfirm={handleDelete}
          title="Delete handover"
          itemName={`${formatInr(handover.amountPaise)} handed over`}
          itemType="Handover"
          warningMessage="The handover is removed and the vendor's cash held is recalculated."
        />
      </td>
    </tr>
  );
};

export const VendorSettlementPanel: React.FC<VendorSettlementPanelProps> = ({ vendorId, vendorName }) => {
  const settlementQuery = useVendorSettlementQuery(vendorId);
  const [handoverForm, setHandoverForm] = useState<{ handover: VendorHandover | null } | null>(null);
  const settlement = settlementQuery.data;

  if (settlementQuery.isLoading) {
    return (
      <div className="py-8 flex justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
      </div>
    );
  }

  if (settlementQuery.isError || !settlement) {
    return (
      <div className="p-2 rounded-[4px] bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs">
        {toUserMessage(settlementQuery.error)}
      </div>
    );
  }

  const referenceByEnquiryId = new Map(settlement.bookings.map((booking) => [booking.enquiryId, booking.reference]));

  return (
    <div className="space-y-4 text-xs">
      <SettlementSummary settlement={settlement} />

      <div className="space-y-2">
        <span className="font-semibold text-slate-700 dark:text-slate-300 block">Bookings</span>
        {settlement.bookings.length > 0 ? (
          <div className="overflow-x-auto rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className={headerCellClassName}>Booking</th>
                  <th className={headerCellClassName}>Travel</th>
                  <th className={headerCellClassName}>Share</th>
                  <th className={headerCellClassName}>Collected</th>
                  <th className={headerCellClassName}>Handed over</th>
                  <th className={headerCellClassName}>Cash kept</th>
                  <th className={headerCellClassName}>Paid out</th>
                  <th className={headerCellClassName}>Suggested payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {settlement.bookings.map((booking) => (
                  <tr key={booking.enquiryId}>
                    <td className={cellClassName}>
                      <div className="font-mono font-bold text-blue-600 dark:text-blue-400">#{booking.reference}</div>
                      <div className="text-[10px] text-slate-500">
                        {booking.customerName} · <span className="capitalize">{booking.status.replace(/_/g, ' ')}</span>
                      </div>
                    </td>
                    <td className={cellClassName}>{booking.travelDate ? formatDate(booking.travelDate) : '—'}</td>
                    <td className={cellClassName}>{formatInr(booking.sharePaise)}</td>
                    <td className={cellClassName}>{formatInr(booking.collectedPaise)}</td>
                    <td className={cellClassName}>{formatInr(booking.handedOverPaise)}</td>
                    <td className={cellClassName}>{formatInr(booking.cashKeptPaise)}</td>
                    <td className={cellClassName}>{formatInr(booking.payoutsPaidPaise)}</td>
                    <td className={`${cellClassName} font-semibold`}>{formatInr(booking.suggestedPayoutPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[11px] text-slate-400">No bookings with a vendor share yet.</p>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <HandCoins className="w-3.5 h-3.5" />
            Cash handovers
          </span>
          <button
            type="button"
            onClick={() => setHandoverForm({ handover: null })}
            className="px-2.5 py-1 rounded-[4px] bg-blue-600 text-white font-semibold hover:bg-blue-700 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Record handover
          </button>
        </div>
        {settlement.handovers.length > 0 ? (
          <div className="overflow-x-auto rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className={headerCellClassName}>Date</th>
                  <th className={headerCellClassName}>Amount</th>
                  <th className={headerCellClassName}>Method</th>
                  <th className={headerCellClassName}>Received by</th>
                  <th className={headerCellClassName}>Booking</th>
                  <th className={headerCellClassName}>Reference</th>
                  <th className={headerCellClassName}>Status</th>
                  <th className={headerCellClassName}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {settlement.handovers.map((handover) => (
                  <HandoverRow
                    key={handover.id}
                    vendorId={vendorId}
                    handover={handover}
                    bookingReference={
                      handover.enquiryId ? (referenceByEnquiryId.get(handover.enquiryId) ?? null) : null
                    }
                    onEdit={(editable) => setHandoverForm({ handover: editable })}
                  />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[11px] text-slate-400">No cash handed over yet.</p>
        )}
      </div>

      {handoverForm && (
        <HandoverFormModal
          vendorId={vendorId}
          vendorName={vendorName}
          settlement={settlement}
          handover={handoverForm.handover}
          onClose={() => setHandoverForm(null)}
        />
      )}
    </div>
  );
};
