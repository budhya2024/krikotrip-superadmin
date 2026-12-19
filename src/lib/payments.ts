import type { EnquiryPaymentStatus } from '../api/enquiries'
import type {
  PaymentDueOn,
  PaymentEntryStatus,
  PaymentKind,
  PaymentMethod,
  PaymentParty,
  PlanItemStatus,
} from '../api/payments'
import { formatDate, toPaise } from './format'

export interface BadgeStyle {
  label: string
  className: string
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  upi: 'UPI',
  bank_transfer: 'Bank transfer',
  card: 'Card',
  cheque: 'Cheque',
  other: 'Other',
}

export const PAYMENT_METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]

export const PAYMENT_KIND_LABELS: Record<PaymentKind, string> = {
  payment: 'Payment',
  refund: 'Refund',
}

export const PAYMENT_PARTY_LABELS: Record<PaymentParty, string> = {
  agency: 'Agency',
  vendor: 'Vendor',
}

export const ENTRY_STATUS_BADGES: Record<PaymentEntryStatus, BadgeStyle> = {
  confirmed: {
    label: 'Confirmed',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  },
  pending: {
    label: 'Awaiting confirmation',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  },
  void: {
    label: 'Void',
    className: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400',
  },
}

export const PAYMENT_ENTRY_STATUSES = Object.keys(ENTRY_STATUS_BADGES) as PaymentEntryStatus[]

export const PLAN_STATUS_BADGES: Record<PlanItemStatus, BadgeStyle> = {
  paid: {
    label: 'Paid',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  },
  partly_paid: {
    label: 'Partly paid',
    className: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  },
  overdue: {
    label: 'Overdue',
    className: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  },
  due: {
    label: 'Due',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  },
  upcoming: {
    label: 'Upcoming',
    className: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
}

export const bookingPaymentStatusBadge = (
  status: EnquiryPaymentStatus,
  hasFinalPrice: boolean,
): BadgeStyle => {
  switch (status) {
    case 'paid':
      return PLAN_STATUS_BADGES.paid
    case 'partially_paid':
      return {
        label: hasFinalPrice ? 'Partly paid' : 'Advance received',
        className: PLAN_STATUS_BADGES.partly_paid.className,
      }
    case 'refunded':
      return { label: 'Refunded', className: ENTRY_STATUS_BADGES.void.className }
    case 'unpaid':
      return { label: 'Unpaid', className: PLAN_STATUS_BADGES.upcoming.className }
  }
}

export const DUE_ON_LABELS: Record<PaymentDueOn, string> = {
  date: 'On a date',
  trip_start: 'At trip start',
  trip_end: 'At trip end',
}

export const describeDue = (dueOn: PaymentDueOn, dueDate: string | null): string =>
  dueOn === 'date' && dueDate ? formatDate(dueDate) : DUE_ON_LABELS[dueOn]

const padTwo = (value: number): string => String(value).padStart(2, '0')

export const toDateTimeLocalValue = (date: Date): string =>
  `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}T${padTwo(date.getHours())}:${padTwo(date.getMinutes())}`

export const dateTimeLocalToIso = (value: string): string => new Date(value).toISOString()

export const formatCountdown = (remainingMs: number): string => {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000))
  return `${Math.floor(totalSeconds / 60)}:${padTwo(totalSeconds % 60)}`
}

export const parseRupeesToPaise = (value: string): number | null => {
  const rupees = Number(value)
  if (!value.trim() || !Number.isFinite(rupees) || rupees <= 0) return null
  return toPaise(rupees)
}
