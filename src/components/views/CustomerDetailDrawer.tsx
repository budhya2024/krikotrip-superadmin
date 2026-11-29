import React, { useState } from 'react'
import { Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAdjustLoyaltyMutation, useAdminCustomerQuery } from '../../api/customers'
import { toUserMessage } from '../../lib/api-error'
import { formatDate, formatInr } from '../../lib/format'
import { ErrorState, LoadingState } from '../common/StateViews'
import { BOOKING_STATUS_LABELS, LOYALTY_ENTRY_LABELS, LOYALTY_TIER_LABELS } from './customerLabels'

interface CustomerDetailDrawerProps {
  userId: string
  onClose: () => void
}

const statClass = 'rounded-[4px] border border-slate-200 dark:border-slate-800 p-3'

export const CustomerDetailDrawer: React.FC<CustomerDetailDrawerProps> = ({ userId, onClose }) => {
  const { data: customer, isLoading, isError, error, refetch } = useAdminCustomerQuery(userId)
  const adjustMutation = useAdjustLoyaltyMutation()
  const [points, setPoints] = useState('')
  const [note, setNote] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const handleAdjust = (event: React.FormEvent) => {
    event.preventDefault()
    setFormError(null)
    const parsedPoints = Number(points)
    if (!Number.isInteger(parsedPoints) || parsedPoints === 0) {
      setFormError('Enter a whole, non-zero number of points (use a minus sign to deduct)')
      return
    }
    if (!note.trim()) {
      setFormError('Add a reason for this adjustment')
      return
    }
    adjustMutation.mutate(
      { userId, points: parsedPoints, note: note.trim() },
      {
        onSuccess: () => {
          toast.success('Loyalty points updated')
          setPoints('')
          setNote('')
        },
        onError: (adjustError: unknown) => setFormError(toUserMessage(adjustError)),
      },
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Customer details"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-xl h-full overflow-y-auto bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-5 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{customer?.name ?? 'Customer'}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{customer?.email ?? 'No email on file'}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer details"
            className="p-1.5 rounded-[4px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isLoading && <LoadingState message="Loading customer..." />}
        {isError && <ErrorState message={toUserMessage(error)} onRetry={() => void refetch()} />}

        {customer && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className={statClass}>
                <p className="text-[11px] text-slate-500">Balance</p>
                <p className="text-lg font-bold text-slate-900 dark:text-white" data-testid="customer-balance">
                  {customer.pointsBalance.toLocaleString('en-IN')}
                </p>
              </div>
              <div className={statClass}>
                <p className="text-[11px] text-slate-500">Lifetime</p>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{customer.pointsLifetime.toLocaleString('en-IN')}</p>
              </div>
              <div className={statClass}>
                <p className="text-[11px] text-slate-500">Tier</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{LOYALTY_TIER_LABELS[customer.tier]}</p>
              </div>
              <div className={statClass}>
                <p className="text-[11px] text-slate-500">Bookings</p>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{customer.totalBookings}</p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <dt className="text-slate-500">Phone</dt>
              <dd className="text-slate-900 dark:text-slate-200">{customer.phone ?? '—'}</dd>
              <dt className="text-slate-500">Location</dt>
              <dd className="text-slate-900 dark:text-slate-200">{customer.location ?? '—'}</dd>
              <dt className="text-slate-500">Marketing emails</dt>
              <dd className="text-slate-900 dark:text-slate-200">{customer.marketingOptIn ? 'Opted in' : 'Not opted in'}</dd>
              <dt className="text-slate-500">Joined</dt>
              <dd className="text-slate-900 dark:text-slate-200">{formatDate(customer.createdAt)}</dd>
            </dl>

            <form onSubmit={handleAdjust} className="rounded-[4px] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Adjust loyalty points</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Use this to correct a balance. Deductions also lower lifetime points, so the tier may drop.
              </p>
              {formError && (
                <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {formError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="loyalty-points" className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                    Points (+/−)
                  </label>
                  <input
                    id="loyalty-points"
                    type="number"
                    step="1"
                    value={points}
                    onChange={(event) => setPoints(event.target.value)}
                    placeholder="e.g. 500 or -200"
                    className="w-full p-2 text-sm rounded-[4px] border outline-none bg-white border-slate-200 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="loyalty-note" className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                    Reason
                  </label>
                  <input
                    id="loyalty-note"
                    type="text"
                    maxLength={500}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="e.g. Goodwill credit for delayed pickup"
                    className="w-full p-2 text-sm rounded-[4px] border outline-none bg-white border-slate-200 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={adjustMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-[4px] disabled:opacity-50 cursor-pointer"
                >
                  {adjustMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Apply Adjustment</span>
                </button>
              </div>
            </form>

            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Recent bookings</h3>
              {customer.recentBookings.length === 0 ? (
                <p className="text-xs text-slate-500">No bookings yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {customer.recentBookings.map((booking) => (
                    <li key={booking.id} className="py-2 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono font-semibold text-blue-600 dark:text-blue-400">{booking.reference}</p>
                        <p className="text-slate-500 truncate">{booking.packageTitle ?? 'Callback request'}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {formatInr(booking.finalPricePaise ?? booking.estimatePaise ?? 0)}
                        </p>
                        <p className="text-slate-500">{BOOKING_STATUS_LABELS[booking.status]}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Loyalty ledger</h3>
              {customer.recentTransactions.length === 0 ? (
                <p className="text-xs text-slate-500">No loyalty activity yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs" data-testid="customer-ledger">
                  {customer.recentTransactions.map((entry) => (
                    <li key={entry.id} className="py-2 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">{LOYALTY_ENTRY_LABELS[entry.entryType]}</p>
                        {entry.note && <p className="text-slate-500 truncate">{entry.note}</p>}
                        {entry.enquiryReference && <p className="font-mono text-slate-400">{entry.enquiryReference}</p>}
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`font-bold ${entry.points >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {entry.points > 0 ? `+${entry.points}` : entry.points}
                        </p>
                        <p className="text-slate-500">Bal {entry.balanceAfter}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </aside>
    </div>
  )
}
