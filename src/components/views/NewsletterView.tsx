import React, { useDeferredValue, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Loader2, Mail, Search } from 'lucide-react'
import { toast } from 'sonner'
import {
  useExportNewsletterCsvMutation,
  useNewsletterSubscribersQuery,
  type NewsletterStatusFilter,
  type NewsletterSubscriberStatus,
} from '../../api/newsletter'
import { toUserMessage } from '../../lib/api-error'
import { formatDate } from '../../lib/format'
import { EmptyState, ErrorState, LoadingState } from '../common/StateViews'

const PAGE_SIZE = 20

const STATUS_FILTERS: { value: NewsletterStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'subscribed', label: 'Subscribed' },
  { value: 'unsubscribed', label: 'Unsubscribed' },
]

const STATUS_BADGE_CLASSES: Record<NewsletterSubscriberStatus, string> = {
  subscribed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300',
  unsubscribed: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}

const formatSource = (source: string | null): string =>
  source ? source.replace(/_/g, ' ') : 'Unknown'

export const NewsletterView: React.FC = () => {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<NewsletterStatusFilter>('all')
  const [page, setPage] = useState(1)
  const deferredSearch = useDeferredValue(search.trim())

  const { data, isLoading, isError, error, refetch, isFetching } = useNewsletterSubscribersQuery({
    q: deferredSearch,
    status,
    page,
    limit: PAGE_SIZE,
  })
  const exportMutation = useExportNewsletterCsvMutation()

  const subscribers = data?.data ?? []
  const total = data?.meta.total ?? 0
  const totalPages = Math.max(1, data?.meta.totalPages ?? 1)

  const handleStatusChange = (next: NewsletterStatusFilter) => {
    setStatus(next)
    setPage(1)
  }

  const handleSearchChange = (value: string) => {
    setSearch(value)
    setPage(1)
  }

  const handleExport = () => {
    exportMutation.mutate(status, {
      onSuccess: () => toast.success('Subscriber list downloaded'),
    })
  }

  const renderBody = () => {
    if (isLoading) {
      return <LoadingState message="Loading subscribers..." />
    }
    if (isError) {
      return <ErrorState message={toUserMessage(error)} onRetry={() => void refetch()} />
    }
    if (subscribers.length === 0) {
      return (
        <EmptyState
          title="No subscribers found"
          description={
            deferredSearch || status !== 'all'
              ? 'Try a different search or status filter.'
              : 'People who subscribe from the website newsletter form will appear here.'
          }
          icon={<Mail className="w-6 h-6" aria-hidden="true" />}
        />
      )
    }
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <th scope="col" className="px-4 py-3 font-semibold">Email</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Source</th>
              <th scope="col" className="px-4 py-3 font-semibold">Subscribed</th>
              <th scope="col" className="px-4 py-3 font-semibold">Unsubscribed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {subscribers.map((subscriber) => (
              <tr key={subscriber.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="px-4 py-3 font-medium text-slate-900 dark:text-white break-all">
                  {subscriber.email}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-0.5 text-xs font-semibold rounded capitalize ${STATUS_BADGE_CLASSES[subscriber.status]}`}
                  >
                    {subscriber.status}
                  </span>
                </td>
                <td className="px-4 py-3 capitalize text-slate-600 dark:text-slate-300">
                  {formatSource(subscriber.source)}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  {formatDate(subscriber.subscribedAt)}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  {subscriber.unsubscribedAt ? formatDate(subscriber.unsubscribedAt) : '—'}
                </td>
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
        <div className="flex items-center gap-2" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => handleStatusChange(filter.value)}
              aria-pressed={status === filter.value}
              className={`px-3 py-1.5 text-xs font-semibold rounded-[4px] transition-colors cursor-pointer ${
                status === filter.value
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={exportMutation.isPending}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[4px] text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition cursor-pointer"
        >
          {exportMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="w-4 h-4" aria-hidden="true" />
          )}
          Export CSV
        </button>
      </div>

      <div className="rounded-[4px] border bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800">
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
            <label htmlFor="newsletter-search" className="sr-only">
              Search subscribers by email
            </label>
            <input
              id="newsletter-search"
              type="search"
              placeholder="Search by email..."
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-[4px] border outline-none bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:focus:border-blue-500"
            />
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
            {isFetching && !isLoading ? 'Updating…' : `${total} subscriber${total === 1 ? '' : 's'}`}
          </span>
        </div>

        {renderBody()}

        {subscribers.length > 0 && (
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
    </div>
  )
}
