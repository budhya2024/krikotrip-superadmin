import type { AdminEnquiryListItem, VendorOfferStatus } from '../api/enquiries'
import type { BadgeStyle } from './payments'

export type VendorLeadSummary = Pick<
  AdminEnquiryListItem,
  'vendorLeadStatus' | 'assignedVendorName' | 'openOfferCount'
>

type VendorDispatchState = 'owned' | 'open' | 'waiting'

const BADGE_TONES = {
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  rose: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400',
}

const DISPATCH_TONES: Record<VendorDispatchState, string> = {
  owned: BADGE_TONES.emerald,
  open: BADGE_TONES.blue,
  waiting: BADGE_TONES.slate,
}

export const VENDOR_OFFER_STATUS_BADGES: Record<VendorOfferStatus, BadgeStyle> = {
  open: { label: 'Awaiting reply', className: BADGE_TONES.amber },
  accepted: { label: 'Accepted', className: BADGE_TONES.emerald },
  declined: { label: 'Declined', className: BADGE_TONES.rose },
  closed: { label: 'Closed', className: BADGE_TONES.slate },
  cancelled: { label: 'Cancelled trip', className: BADGE_TONES.rose },
  removed: { label: 'Removed', className: BADGE_TONES.slate },
}

const dispatchState = (lead: VendorLeadSummary): VendorDispatchState => {
  switch (lead.vendorLeadStatus) {
    case 'accepted':
      return 'owned'
    case 'sent_to_vendor':
      return 'open'
    default:
      return 'waiting'
  }
}

const pluralizeVendors = (count: number): string => `${count} destination ${count === 1 ? 'vendor' : 'vendors'}`

export const isOwnedByVendor = (lead: VendorLeadSummary): boolean => dispatchState(lead) === 'owned'

export const vendorLeadBadge = (lead: VendorLeadSummary): BadgeStyle => {
  const state = dispatchState(lead)
  const className = DISPATCH_TONES[state]
  switch (state) {
    case 'owned':
      return { label: 'Accepted', className }
    case 'open':
      return { label: `Open · ${lead.openOfferCount}`, className }
    case 'waiting':
      return { label: 'Waiting', className }
  }
}

export const vendorLeadShortStatus = (lead: VendorLeadSummary): BadgeStyle => {
  const badge = vendorLeadBadge(lead)
  return isOwnedByVendor(lead) && lead.assignedVendorName ? { ...badge, label: lead.assignedVendorName } : badge
}

export const describeVendorLead = (lead: VendorLeadSummary): string => {
  switch (dispatchState(lead)) {
    case 'owned':
      return `Accepted by ${lead.assignedVendorName ?? 'a partner'}`
    case 'open':
      return `Open to ${pluralizeVendors(lead.openOfferCount)}`
    case 'waiting':
      return 'Waiting for a vendor'
  }
}
