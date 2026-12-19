import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { http } from '../lib/http'
import { queryKeys } from '../lib/query-keys'
import type { EnquiryPaymentStatus } from './enquiries'

export type PaymentKind = 'payment' | 'refund'
export type PaymentMethod = 'cash' | 'upi' | 'bank_transfer' | 'card' | 'cheque' | 'other'
export type PaymentParty = 'agency' | 'vendor'
export type PaymentEntryStatus = 'confirmed' | 'pending' | 'rejected' | 'void'
export type PaymentDueOn = 'date' | 'trip_start' | 'trip_end'
export type PlanItemStatus = 'paid' | 'partly_paid' | 'overdue' | 'due' | 'upcoming'
export type HandoverStatus = 'confirmed' | 'void'

export interface PaymentEntry {
  id: string
  enquiryId: string
  receiptNumber: string
  kind: PaymentKind
  amountPaise: number
  method: PaymentMethod
  receivedAt: string
  party: PaymentParty
  vendorId: string | null
  vendorName: string | null
  handledByName: string
  reference: string | null
  note: string | null
  status: PaymentEntryStatus
  statusReason: string | null
  reviewedAt: string | null
  recordedByName: string | null
  recordedByRole: 'admin' | 'vendor_member'
  createdAt: string
  editableUntil: string
  canEdit: boolean
}

export interface PaymentSummary {
  finalPricePaise: number | null
  receivedPaise: number
  paymentsPaise: number
  refundsPaise: number
  pendingPaise: number
  balancePaise: number | null
  paymentStatus: EnquiryPaymentStatus
  planOutOfBalance: boolean
}

export interface PaymentPlanItem {
  id: string
  label: string
  amountPaise: number
  dueOn: PaymentDueOn
  dueDate: string | null
  collector: PaymentParty
  paidPaise: number
  status: PlanItemStatus
}

export interface EnquiryPayments {
  enquiryId: string
  reference: string
  enquiryStatus: string
  summary: PaymentSummary
  plan: PaymentPlanItem[]
  entries: PaymentEntry[]
  vendorCollectionAllowed: boolean
  assignedVendor: { id: string; businessName: string } | null
}

export interface RecordPaymentInput {
  kind: PaymentKind
  amountPaise: number
  method: PaymentMethod
  receivedAt: string
  party: PaymentParty
  handledByName?: string | null
  reference?: string | null
  note?: string | null
}

export interface UpdatePaymentInput {
  amountPaise?: number
  method?: PaymentMethod
  receivedAt?: string
  handledByName?: string
  reference?: string | null
  note?: string | null
}

export interface PaymentPlanItemInput {
  label: string
  amountPaise: number
  dueOn: PaymentDueOn
  dueDate: string | null
  collector: PaymentParty
}

export interface PageMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface LedgerEntry extends PaymentEntry {
  enquiryReference: string
  customerName: string
}

export interface LedgerFilters {
  kind?: PaymentKind
  method?: PaymentMethod
  party?: PaymentParty
  vendorId?: string
  status?: PaymentEntryStatus
  from?: string
  to?: string
  q?: string
}

export interface LedgerParams extends LedgerFilters {
  page?: number
  limit?: number
}

export interface LedgerResponse {
  data: LedgerEntry[]
  meta: PageMeta & {
    summary: { receivedPaise: number; refundedPaise: number; pendingPaise: number }
  }
}

export interface ReceivableNextDue {
  label: string
  amountPaise: number
  dueOn: PaymentDueOn
  dueDate: string | null
  collector: PaymentParty
  status: PlanItemStatus
}

export interface ReceivableItem {
  enquiryId: string
  reference: string
  customerName: string
  phoneCountryCode: string
  phone: string
  status: string
  travelDate: string | null
  returnDate: string | null
  vendorName: string | null
  finalPricePaise: number | null
  receivedPaise: number
  balancePaise: number | null
  paymentStatus: EnquiryPaymentStatus
  hasPlan: boolean
  nextDue: ReceivableNextDue | null
  overdue: boolean
  overduePaise: number
}

export interface ReceivablesParams {
  overdue?: boolean
  q?: string
  page?: number
  limit?: number
}

export interface ReceivablesResponse {
  data: ReceivableItem[]
  meta: PageMeta & { summary: { outstandingPaise: number; overduePaise: number } }
}

export interface VendorHandover {
  id: string
  vendorId: string
  enquiryId: string | null
  amountPaise: number
  method: PaymentMethod
  handedOverAt: string
  receivedByName: string
  reference: string | null
  note: string | null
  status: HandoverStatus
  statusReason: string | null
  createdAt: string
  editableUntil: string
  canEdit: boolean
}

export interface VendorSettlementBooking {
  enquiryId: string
  reference: string
  customerName: string
  status: string
  travelDate: string | null
  sharePaise: number
  collectedPaise: number
  handedOverPaise: number
  cashKeptPaise: number
  payoutsPaidPaise: number
  suggestedPayoutPaise: number
}

export interface VendorSettlement {
  summary: {
    completedSharePaise: number
    upcomingSharePaise: number
    payoutsPaidPaise: number
    collectedPaise: number
    refundedByVendorPaise: number
    handedOverPaise: number
    cashHeldPaise: number
    owedToVendorPaise: number
  }
  bookings: VendorSettlementBooking[]
  handovers: VendorHandover[]
}

export interface HandoverInput {
  enquiryId: string | null
  amountPaise: number
  method: PaymentMethod
  handedOverAt: string
  receivedByName: string
  reference: string | null
  note: string | null
}

const toQueryParams = (params: object): Record<string, string> =>
  Object.fromEntries(
    Object.entries(params)
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => [key, String(value)]),
  )

export async function fetchEnquiryPayments(enquiryId: string): Promise<EnquiryPayments> {
  const res = (await http.get(`/admin/enquiries/${enquiryId}/payments`)) as { data: EnquiryPayments }
  return res.data
}

export async function recordEnquiryPayment(enquiryId: string, input: RecordPaymentInput): Promise<EnquiryPayments> {
  const res = (await http.post(`/admin/enquiries/${enquiryId}/payments`, input)) as { data: EnquiryPayments }
  return res.data
}

export async function replacePaymentPlan(enquiryId: string, items: PaymentPlanItemInput[]): Promise<EnquiryPayments> {
  const res = (await http.put(`/admin/enquiries/${enquiryId}/payment-plan`, { items })) as {
    data: EnquiryPayments
  }
  return res.data
}

export async function updatePaymentSettings(
  enquiryId: string,
  vendorCollectionAllowed: boolean,
): Promise<EnquiryPayments> {
  const res = (await http.patch(`/admin/enquiries/${enquiryId}/payment-settings`, {
    vendorCollectionAllowed,
  })) as { data: EnquiryPayments }
  return res.data
}

export async function updatePaymentEntry(entryId: string, input: UpdatePaymentInput): Promise<EnquiryPayments> {
  const res = (await http.patch(`/admin/payments/${entryId}`, input)) as { data: EnquiryPayments }
  return res.data
}

export async function deletePaymentEntry(entryId: string): Promise<EnquiryPayments> {
  const res = (await http.delete(`/admin/payments/${entryId}`)) as { data: EnquiryPayments }
  return res.data
}

export async function confirmPaymentEntry(entryId: string): Promise<EnquiryPayments> {
  const res = (await http.post(`/admin/payments/${entryId}/confirm`)) as { data: EnquiryPayments }
  return res.data
}

export async function rejectPaymentEntry(entryId: string, reason: string): Promise<EnquiryPayments> {
  const res = (await http.post(`/admin/payments/${entryId}/reject`, { reason })) as { data: EnquiryPayments }
  return res.data
}

export async function voidPaymentEntry(entryId: string, reason: string): Promise<EnquiryPayments> {
  const res = (await http.post(`/admin/payments/${entryId}/void`, { reason })) as { data: EnquiryPayments }
  return res.data
}

export async function fetchLedger(params: LedgerParams): Promise<LedgerResponse> {
  return (await http.get('/admin/payments', { params: toQueryParams(params) })) as unknown as LedgerResponse
}

export async function fetchReceivables(params: ReceivablesParams): Promise<ReceivablesResponse> {
  return (await http.get('/admin/payments/receivables', { params: toQueryParams(params) })) as unknown as ReceivablesResponse
}

export async function downloadLedgerCsv(filters: LedgerFilters): Promise<void> {
  const response = await http.get<Blob>('/admin/payments/export.csv', {
    params: toQueryParams(filters),
    responseType: 'blob',
  })
  const downloadUrl = URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = downloadUrl
  link.download = `krikotrip-payments-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(downloadUrl)
}

export async function fetchVendorSettlement(vendorId: string): Promise<VendorSettlement> {
  const res = (await http.get(`/admin/vendors/${vendorId}/settlement`)) as { data: VendorSettlement }
  return res.data
}

export async function recordVendorHandover(vendorId: string, input: HandoverInput): Promise<VendorSettlement> {
  const res = (await http.post(`/admin/vendors/${vendorId}/handovers`, input)) as { data: VendorSettlement }
  return res.data
}

export async function updateVendorHandover(
  vendorId: string,
  handoverId: string,
  input: HandoverInput,
): Promise<VendorSettlement> {
  const res = (await http.patch(`/admin/vendors/${vendorId}/handovers/${handoverId}`, input)) as {
    data: VendorSettlement
  }
  return res.data
}

export async function deleteVendorHandover(vendorId: string, handoverId: string): Promise<VendorSettlement> {
  const res = (await http.delete(`/admin/vendors/${vendorId}/handovers/${handoverId}`)) as {
    data: VendorSettlement
  }
  return res.data
}

export async function voidVendorHandover(vendorId: string, handoverId: string, reason: string): Promise<VendorSettlement> {
  const res = (await http.post(`/admin/vendors/${vendorId}/handovers/${handoverId}/void`, { reason })) as {
    data: VendorSettlement
  }
  return res.data
}

const applyEnquiryPayments = (queryClient: QueryClient, payments: EnquiryPayments) => {
  queryClient.setQueryData(queryKeys.payments.enquiry(payments.enquiryId), payments)
  queryClient.invalidateQueries({ queryKey: queryKeys.payments.lists })
  queryClient.invalidateQueries({ queryKey: queryKeys.payments.settlements })
  queryClient.invalidateQueries({ queryKey: queryKeys.enquiries.all })
  queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all })
}

const applyVendorSettlement = (queryClient: QueryClient, vendorId: string, settlement: VendorSettlement) => {
  queryClient.setQueryData(queryKeys.payments.settlement(vendorId), settlement)
}

export function useEnquiryPaymentsQuery(enquiryId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.payments.enquiry(enquiryId ?? ''),
    queryFn: () => fetchEnquiryPayments(enquiryId ?? ''),
    enabled: Boolean(enquiryId),
  })
}

function useEnquiryPaymentsMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<EnquiryPayments>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (payments) => applyEnquiryPayments(queryClient, payments),
  })
}

export const useRecordPaymentMutation = () =>
  useEnquiryPaymentsMutation(({ enquiryId, input }: { enquiryId: string; input: RecordPaymentInput }) =>
    recordEnquiryPayment(enquiryId, input),
  )

export const useReplacePaymentPlanMutation = () =>
  useEnquiryPaymentsMutation(({ enquiryId, items }: { enquiryId: string; items: PaymentPlanItemInput[] }) =>
    replacePaymentPlan(enquiryId, items),
  )

export const useUpdatePaymentSettingsMutation = () =>
  useEnquiryPaymentsMutation(
    ({ enquiryId, vendorCollectionAllowed }: { enquiryId: string; vendorCollectionAllowed: boolean }) =>
      updatePaymentSettings(enquiryId, vendorCollectionAllowed),
  )

export const useUpdatePaymentMutation = () =>
  useEnquiryPaymentsMutation(({ entryId, input }: { entryId: string; input: UpdatePaymentInput }) =>
    updatePaymentEntry(entryId, input),
  )

export const useDeletePaymentMutation = () => useEnquiryPaymentsMutation(deletePaymentEntry)

export const useConfirmPaymentMutation = () => useEnquiryPaymentsMutation(confirmPaymentEntry)

export const useRejectPaymentMutation = () =>
  useEnquiryPaymentsMutation(({ entryId, reason }: { entryId: string; reason: string }) =>
    rejectPaymentEntry(entryId, reason),
  )

export const useVoidPaymentMutation = () =>
  useEnquiryPaymentsMutation(({ entryId, reason }: { entryId: string; reason: string }) =>
    voidPaymentEntry(entryId, reason),
  )

export function useLedgerQuery(params: LedgerParams) {
  return useQuery({
    queryKey: queryKeys.payments.ledger(params),
    queryFn: () => fetchLedger(params),
  })
}

export function useReceivablesQuery(params: ReceivablesParams) {
  return useQuery({
    queryKey: queryKeys.payments.receivables(params),
    queryFn: () => fetchReceivables(params),
  })
}

export function useVendorSettlementQuery(vendorId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.payments.settlement(vendorId ?? ''),
    queryFn: () => fetchVendorSettlement(vendorId ?? ''),
    enabled: Boolean(vendorId),
  })
}

function useVendorSettlementMutation<TVariables extends { vendorId: string }>(
  mutationFn: (variables: TVariables) => Promise<VendorSettlement>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (settlement, variables) => applyVendorSettlement(queryClient, variables.vendorId, settlement),
  })
}

export const useRecordHandoverMutation = () =>
  useVendorSettlementMutation(({ vendorId, input }: { vendorId: string; input: HandoverInput }) =>
    recordVendorHandover(vendorId, input),
  )

export const useUpdateHandoverMutation = () =>
  useVendorSettlementMutation(
    ({ vendorId, handoverId, input }: { vendorId: string; handoverId: string; input: HandoverInput }) =>
      updateVendorHandover(vendorId, handoverId, input),
  )

export const useDeleteHandoverMutation = () =>
  useVendorSettlementMutation(({ vendorId, handoverId }: { vendorId: string; handoverId: string }) =>
    deleteVendorHandover(vendorId, handoverId),
  )

export const useVoidHandoverMutation = () =>
  useVendorSettlementMutation(
    ({ vendorId, handoverId, reason }: { vendorId: string; handoverId: string; reason: string }) =>
      voidVendorHandover(vendorId, handoverId, reason),
  )
