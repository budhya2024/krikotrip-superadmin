import React, { useDeferredValue, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Search, Users } from 'lucide-react'
import { useAdminCustomersQuery, type LoyaltyTier } from '../../api/customers'
import { toUserMessage } from '../../lib/api-error'
import { formatDate } from '../../lib/format'
import { FOCUS_PARAM } from '../../lib/navigation'
import { EmptyState, ErrorState, LoadingState } from '../common/StateViews'
import { CustomerDetailDrawer } from './CustomerDetailDrawer'
import { LOYALTY_TIER_LABELS } from './customerLabels'

const PAGE_SIZE = 20

type TierFilter = 'all' | LoyaltyTier

const TIER_FILTERS: { value: TierFilter; label: string }[] = [
  { value: 'all', label: 'All tiers' },
  { value: 'silver_explorer', label: LOYALTY_TIER_LABELS.silver_explorer },
  { value: 'gold_explorer', label: LOYALTY_TIER_LABELS.gold_explorer },
  { value: 'platinum_elite', label: LOYALTY_TIER_LABELS.platinum_elite },
]

export const CustomersView: React.FC = () => {
  const [search, setSearch] = useState('')
  const [tier, setTier] = useState<TierFilter>('all')
  const [page, setPage] = useState(1)
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedUserId = searchParams.get(FOCUS_PARAM)
  const setSelectedUserId = (userId: string | null) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      if (userId) {
        next.set(FOCUS_PARAM, userId)
      } else {
        next.delete(FOCUS_PARAM)
      }
      return next
    })
  }
  const deferredSearch = useDeferredValue(search.trim())

  const { data, isLoading, isError, error, refetch } = useAdminCustomersQuery({
    q: deferredSearch || undefined,
    tier,
    page,
    limit: PAGE_SIZE,
  })

  const customers = data?.data ?? []
  const total = data?.meta.total ?? 0
  const totalPages = Math.max(1, data?.meta.totalPages ?? 1)

  const renderBody = () => {
    if (isLoading) return <LoadingState message="Loading customers..." />
    if (isError) return <ErrorState message={toUserMessage(error)} onRetry={() => void refetch()} />
    if (customers.length === 0) {
      return (
        <EmptyState
          title="No customers found"
          description={
            deferredSearch || tier !== 'all'
              ? 'Try a different search or tier.'
              : 'Customers appear here once they sign in on the website.'
          }
          icon={<Users className="w-6 h-6" aria-hidden="true" />}
        />
      )
    }
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <th scope="col" className="px-4 py-3 font-semibold">Customer</th>
              <th scope="col" className="px-4 py-3 font-semibold">Phone</th>
              <th scope="col" className="px-4 py-3 font-semibold">Tier</th>
              <th scope="col" className="px-4 py-3 font-semibold text-right">Points</th>
              <th scope="col" className="px-4 py-3 font-semibold text-right">Bookings</th>
              <th scope="col" className="px-4 py-3 font-semibold">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {customers.map((customer) => (
              <tr
                key={customer.id}
                onClick={() => setSelectedUserId(customer.id)}
                className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setSelectedUserId(customer.id)}
                    className="text-left cursor-pointer"
                  >
                    <span className="block font-medium text-slate-900 dark:text-white">{customer.name}</span>
                    <span className="block text-xs text-slate-500 break-all">{customer.email ?? 'No email'}</span>
                  </button>
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{customer.phone ?? '—'}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{LOYALTY_TIER_LABELS[customer.tier]}</td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-white">
                  {customer.pointsBalance.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">{customer.totalBookings}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{formatDate(customer.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Customers</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Profiles, bookings and loyalty points of signed-in customers.</p>
        </div>
        <select
          aria-label="Filter by tier"
          value={tier}
          onChange={(event) => {
            setTier(event.target.value as TierFilter)
            setPage(1)
          }}
          className="px-2.5 py-2 text-xs font-semibold rounded-[4px] border outline-none cursor-pointer bg-white border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200"
        >
          {TIER_FILTERS.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-[4px] border bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800">
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search customers"
              placeholder="Search by name, email or phone..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-[4px] border outline-none bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {total} customer{total === 1 ? '' : 's'}
          </span>
        </div>

        {renderBody()}

        {customers.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                aria-label="Previous page"
                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page >= totalPages}
                aria-label="Next page"
                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedUserId && <CustomerDetailDrawer userId={selectedUserId} onClose={() => setSelectedUserId(null)} />}
    </div>
  )
}
