import type { VendorCategory, VendorPortalRole, VendorStatus } from '../api/vendors';

export const isPortalReady = (vendor: { status: VendorStatus; portalAccess: boolean }): boolean =>
  vendor.status === 'active' && vendor.portalAccess;

export const PORTAL_ROLE_LABELS: Record<VendorPortalRole, string> = {
  vendor_admin: 'Vendor admin',
  vendor_manager: 'Vendor manager',
  staff: 'Staff',
};

export const PORTAL_ROLE_DESCRIPTIONS: Record<VendorPortalRole, string> = {
  vendor_admin: 'Can do everything, including the business profile and adding or removing team members.',
  vendor_manager: 'Handles leads, bookings and customer payments. Cannot manage the team.',
  staff: 'Can view leads and bookings only.',
};

export const PORTAL_ROLES = Object.keys(PORTAL_ROLE_LABELS) as VendorPortalRole[];

export const VENDOR_CATEGORY_LABELS: Record<VendorCategory, string> = {
  tour_operator: 'Tour Operator',
  resort_hotel: 'Resort & Hotel',
  transport_fleet: 'Transport & Fleet',
  adventure_guide: 'Adventure Guide',
};
