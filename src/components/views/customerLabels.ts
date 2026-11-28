import type { CustomerBookingSummary, LoyaltyEntryType, LoyaltyTier } from '../../api/customers'

export const LOYALTY_TIER_LABELS: Record<LoyaltyTier, string> = {
  silver_explorer: 'Silver Explorer',
  gold_explorer: 'Gold Explorer',
  platinum_elite: 'Platinum Elite',
}

export const LOYALTY_ENTRY_LABELS: Record<LoyaltyEntryType, string> = {
  reserve: 'Reserved for booking',
  release: 'Released back',
  commit: 'Committed on confirmation',
  earn: 'Earned from trip',
  adjust: 'Admin adjustment',
  expire: 'Expired',
}

export const BOOKING_STATUS_LABELS: Record<CustomerBookingSummary['status'], string> = {
  new: 'New',
  pending: 'Pending',
  in_progress: 'In Progress',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
}
