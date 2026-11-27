import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { http } from '../lib/http'
import { queryKeys } from '../lib/query-keys'

export type NewsletterSubscriberStatus = 'subscribed' | 'unsubscribed'
export type NewsletterStatusFilter = NewsletterSubscriberStatus | 'all'

export interface NewsletterSubscriberItem {
  id: string
  email: string
  status: NewsletterSubscriberStatus
  source: string | null
  subscribedAt: string
  unsubscribedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface NewsletterSubscribersParams {
  q: string
  status: NewsletterStatusFilter
  page: number
  limit: number
}

export interface NewsletterSubscriberListResult {
  data: NewsletterSubscriberItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

const buildSubscriberQuery = (params: Partial<NewsletterSubscribersParams>): string => {
  const query = new URLSearchParams()
  if (params.q) query.set('q', params.q)
  if (params.status && params.status !== 'all') query.set('status', params.status)
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  const qs = query.toString()
  return qs ? `?${qs}` : ''
}

export async function fetchNewsletterSubscribers(
  params: NewsletterSubscribersParams,
): Promise<NewsletterSubscriberListResult> {
  return (await http.get(
    `/admin/newsletter-subscribers${buildSubscriberQuery(params)}`,
  )) as NewsletterSubscriberListResult
}

export function useNewsletterSubscribersQuery(params: NewsletterSubscribersParams) {
  return useQuery({
    queryKey: queryKeys.newsletter.list({ ...params }),
    queryFn: () => fetchNewsletterSubscribers(params),
    placeholderData: keepPreviousData,
  })
}

const triggerFileDownload = (content: Blob, fileName: string) => {
  const url = URL.createObjectURL(content)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export async function downloadNewsletterSubscribersCsv(status: NewsletterStatusFilter): Promise<void> {
  const response = await http.get<Blob>(
    `/admin/newsletter-subscribers/export.csv${buildSubscriberQuery({ status })}`,
    { responseType: 'blob' },
  )
  const stamp = new Date().toISOString().slice(0, 10)
  triggerFileDownload(response.data, `newsletter-subscribers-${stamp}.csv`)
}

export function useExportNewsletterCsvMutation() {
  return useMutation({
    mutationFn: downloadNewsletterSubscribersCsv,
  })
}
