import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '../lib/http'
import { queryKeys } from '../lib/query-keys'
import { expectResponse, isOneOf, isRecord } from '../lib/response-guards'

export type EnquiryStatus =
  | 'new'
  | 'pending'
  | 'in_progress'
  | 'confirmed'
  | 'completed'
  | 'cancelled'

export type EnquirySource =
  | 'package_booking'
  | 'callback_request'
  | 'hero_search'
  | 'admin'
  | 'chatbot'

export type EnquiryPaymentStatus =
  | 'unpaid'
  | 'partially_paid'
  | 'paid'
  | 'refunded'

export type TripDurationPreference = '3_4_days' | '5_6_days' | '7_8_days' | '8_10_days'

export type TripTravelMode = 'flights' | 'train'

export type TripItineraryStyle = 'relaxed' | 'easy' | 'balanced' | 'packed'

export type TravellerGroupKey = 'adults' | 'children' | 'infants' | 'seniors'

export type VendorLeadStatus = 'unassigned' | 'sent_to_vendor' | 'accepted' | 'declined'

const VENDOR_LEAD_STATUSES: ReadonlyArray<VendorLeadStatus> = ['unassigned', 'sent_to_vendor', 'accepted', 'declined']

export const isVendorLeadStatus = (value: unknown): value is VendorLeadStatus => isOneOf(VENDOR_LEAD_STATUSES, value)

export type VendorOfferStatus = 'open' | 'declined' | 'accepted' | 'closed' | 'cancelled' | 'removed'

export interface AdminVendorOffer {
  vendorId: string
  vendorName: string
  status: VendorOfferStatus
  note: string | null
  sentAt: string
  respondedAt: string | null
}

export interface AdminEnquiryListItem {
  id: string
  reference: string
  source: EnquirySource
  packageId: string | null
  packageTitle: string | null
  destinationId: string | null
  destinationName: string | null
  customerUserId: string | null
  customerName: string
  customerEmail: string | null
  phoneCountryCode: string
  phone: string
  travelDate: string | null
  travellers: number
  adults: number | null
  children: number | null
  infants: number | null
  seniors: number | null
  durationPreference: TripDurationPreference | null
  travelMode: TripTravelMode | null
  itineraryStyle: TripItineraryStyle | null
  returnDate: string | null
  originCity: string | null
  budgetPaise: number | null
  status: EnquiryStatus
  paymentStatus: EnquiryPaymentStatus
  unitPricePaise: number | null
  estimatePaise: number | null
  couponDiscountPaise: number
  loyaltyDiscountPaise: number
  baseCostPaise: number | null
  markupPercent: number | null
  taxPercent: number | null
  discountPaise: number
  finalPricePaise: number | null
  vendorPayoutPaise: number | null
  agencyMarginPaise: number | null
  amountPaidPaise: number
  hotelCategory: string | null
  mealPlan: string | null
  pickupPoint: string | null
  assignedVendorId: string | null
  assignedVendorName: string | null
  vendorLeadStatus: VendorLeadStatus
  openOfferCount: number
  offer: LeadOffer | null
  confirmedAt: string | null
  completedAt: string | null
  cancelledAt: string | null
  createdAt: string
  updatedAt: string
}

export interface LeadOffer {
  id: string | null
  title: string
  badgeLabel: string | null
}

export interface AdminEnquiryDetail extends AdminEnquiryListItem {
  message: string | null
  pagePath: string | null
  adminNotes: string | null
  cancelReason: string | null
  inclusionsSnapshot: string[] | null
  allowedTransitions: EnquiryStatus[]
  vendorOffers: AdminVendorOffer[]
  couponRedemption: {
    code: string
    discountPaise: number
    status: string
  } | null
  statusHistory: Array<{
    id: string
    fromStatus: EnquiryStatus | null
    toStatus: EnquiryStatus
    actorType: string
    actorUserId: string | null
    note: string | null
    createdAt: string
  }>
}

export interface ListAdminEnquiriesParams {
  q?: string
  status?: string
  source?: string
  destinationId?: string
  vendorId?: string
  from?: string
  to?: string
  page?: number
  limit?: number
}

export interface AdminEnquiriesListResponse {
  data: AdminEnquiryListItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  facets: {
    byStatus: Record<string, number>
    total: number
  }
}

export interface AdminEnquiryDetailResponse {
  data: AdminEnquiryDetail
}

export interface VendorBroadcastResult {
  vendorLeadStatus: VendorLeadStatus
  sentCount: number
}

export interface EnquiryQueryOptions {
  poll?: boolean
}

export interface UpdateEnquiryStatusInput {
  id: string
  status: EnquiryStatus
  note?: string | null
  cancelReason?: string | null
}

export interface UpdateEnquiryPricingInput {
  id: string
  baseCostPaise: number
  markupPercent: number
  taxPercent: number
  discountPaise?: number
}

export interface UpdateEnquiryTripDetailsInput {
  id: string
  hotelCategory?: string | null
  mealPlan?: string | null
  pickupPoint?: string | null
  travelDate?: string | null
  travellers?: number
  adults?: number | null
  children?: number | null
  infants?: number | null
  seniors?: number | null
  durationPreference?: TripDurationPreference | null
  travelMode?: TripTravelMode | null
  itineraryStyle?: TripItineraryStyle | null
  returnDate?: string | null
  originCity?: string | null
  budgetPaise?: number | null
  adminNotes?: string | null
}

export async function fetchAdminEnquiries(
  params?: ListAdminEnquiriesParams,
): Promise<AdminEnquiriesListResponse> {
  const query = new URLSearchParams()
  if (params?.q) query.set('q', params.q)
  if (params?.status && params.status !== 'all') query.set('status', params.status)
  if (params?.source && params.source !== 'all') query.set('source', params.source)
  if (params?.destinationId) query.set('destinationId', params.destinationId)
  if (params?.vendorId) query.set('vendorId', params.vendorId)
  if (params?.from) query.set('from', params.from)
  if (params?.to) query.set('to', params.to)
  if (params?.page) query.set('page', String(params.page))
  if (params?.limit) query.set('limit', String(params.limit))

  const qs = query.toString()
  const url = `/admin/enquiries${qs ? `?${qs}` : ''}`
  return http.get(url) as unknown as Promise<AdminEnquiriesListResponse>
}

export async function fetchAdminEnquiryById(id: string): Promise<AdminEnquiryDetail> {
  const res = (await http.get(`/admin/enquiries/${id}`)) as unknown as AdminEnquiryDetailResponse
  return res.data
}

export async function updateAdminEnquiryStatus(
  input: UpdateEnquiryStatusInput,
): Promise<AdminEnquiryDetail> {
  const res = (await http.patch(`/admin/enquiries/${input.id}/status`, {
    status: input.status,
    note: input.note,
    cancelReason: input.cancelReason,
  })) as unknown as AdminEnquiryDetailResponse
  return res.data
}

export async function updateAdminEnquiryPricing(
  input: UpdateEnquiryPricingInput,
): Promise<AdminEnquiryDetail> {
  const res = (await http.put(`/admin/enquiries/${input.id}/pricing`, {
    baseCostPaise: input.baseCostPaise,
    markupPercent: input.markupPercent,
    taxPercent: input.taxPercent,
    discountPaise: input.discountPaise ?? 0,
  })) as unknown as AdminEnquiryDetailResponse
  return res.data
}

export async function updateAdminEnquiryTripDetails(
  input: UpdateEnquiryTripDetailsInput,
): Promise<AdminEnquiryDetail> {
  const { id, ...tripDetails } = input
  const res = (await http.patch(`/admin/enquiries/${id}/trip-details`, tripDetails)) as unknown as AdminEnquiryDetailResponse
  return res.data
}

export async function deleteAdminEnquiry(id: string): Promise<void> {
  await http.delete(`/admin/enquiries/${id}`)
}

const isVendorBroadcastResult = (value: unknown): value is VendorBroadcastResult =>
  isRecord(value) && typeof value.sentCount === 'number' && isVendorLeadStatus(value.vendorLeadStatus)

export async function broadcastEnquiryToVendors(id: string): Promise<VendorBroadcastResult> {
  const res = await http.post(`/admin/enquiries/${id}/vendor-broadcast`)
  return expectResponse(res.data, isVendorBroadcastResult)
}

const ENQUIRY_REFRESH_MS = 10_000

interface PollingOptions {
  refetchInterval: number | false
  refetchIntervalInBackground: boolean
}

const pollingOptions = ({ poll = false }: EnquiryQueryOptions): PollingOptions => ({
  refetchInterval: poll ? ENQUIRY_REFRESH_MS : false,
  refetchIntervalInBackground: false,
})

export function useAdminEnquiriesQuery(params?: ListAdminEnquiriesParams, options: EnquiryQueryOptions = {}) {
  return useQuery({
    queryKey: queryKeys.enquiries.list(params as Record<string, unknown> | undefined),
    queryFn: () => fetchAdminEnquiries(params),
    ...pollingOptions(options),
  })
}

export function useAdminEnquiryQuery(id?: string | null, options: EnquiryQueryOptions = {}) {
  return useQuery({
    queryKey: id ? queryKeys.enquiries.detail(id) : ['enquiries', 'detail', 'none'],
    queryFn: () => (id ? fetchAdminEnquiryById(id) : Promise.reject(new Error('No ID provided'))),
    enabled: Boolean(id),
    ...pollingOptions(options),
  })
}

export function useBroadcastEnquiryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: broadcastEnquiryToVendors,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.enquiries.all })
    },
  })
}

export function useUpdateEnquiryStatusMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateAdminEnquiryStatus,
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.enquiries.all })
      queryClient.setQueryData(queryKeys.enquiries.detail(updated.id), updated)
      queryClient.invalidateQueries({ queryKey: queryKeys.payments.enquiry(updated.id) })
    },
  })
}

export function useUpdateEnquiryPricingMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateAdminEnquiryPricing,
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.enquiries.all })
      queryClient.setQueryData(queryKeys.enquiries.detail(updated.id), updated)
      queryClient.invalidateQueries({ queryKey: queryKeys.payments.enquiry(updated.id) })
    },
  })
}

export function useUpdateEnquiryTripDetailsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateAdminEnquiryTripDetails,
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.enquiries.all })
      queryClient.setQueryData(queryKeys.enquiries.detail(updated.id), updated)
    },
  })
}

export function useDeleteEnquiryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteAdminEnquiry,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.enquiries.all })
    },
  })
}
