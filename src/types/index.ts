export type ThemeMode = 'light' | 'dark';

export type NavigationKey =
  | 'dashboard'
  | 'home-page'
  | 'manage-tours'
  | 'booking-enquiries'
  | 'payments'
  | 'vendors'
  | 'reviews'
  | 'blog'
  | 'gallery'
  | 'contact'
  | 'chatbot'
  | 'settings';

export interface NavSubItem {
  id: string;
  label: string;
  badge?: string | number;
}

export interface NavItem {
  id: NavigationKey;
  label: string;
  iconName: string;
  badge?: number;
  badgeVariant?: 'primary' | 'warning' | 'success';
  subItems?: NavSubItem[];
}

export interface ItineraryDay {
  dayNumber: number;
  title: string;
  description: string;
  transport?: string;
  activities?: string;
  meals?: string;
  accommodation?: string;
  photos?: GalleryImage[];
}

export interface GalleryImage {
  id: string;
  url: string;
}

export interface TourFaq {
  id: string;
  question: string;
  answer: string;
}

export interface BookingEnquiry {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  tourName: string;
  destination: string;
  travelDate: string;
  passengers: number;
  budget: string;
  status: 'Pending' | 'New' | 'In Progress' | 'Confirmed' | 'Cancelled';
  createdAt: string;
  notes?: string;

  assignedVendorId?: string;
  assignedVendorName?: string;
  vendorLeadStatus: 'Unassigned' | 'Sent to Vendor' | 'Accepted' | 'Declined';

  baseCost: number;
  markupPercent: number;
  taxPercent: number;
  discountAmount: number;
  finalQuotedPrice: number;
  vendorPayout: number;
  agencyMargin: number;
}

export interface BlogPost {
  id: string;
  title: string;
  slug?: string;
  author: string;
  authorAvatar?: string;
  category: string;
  destination?: string;
  publishedDate: string;
  views: number;
  readTime?: string;
  status: 'Published' | 'Draft' | 'Scheduled';
  coverImage: string;
  coverImageAlt?: string;
  excerpt: string;
  content?: string;
  tags?: string[];

  seoTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  focusKeywords?: string[];
}

export interface ContactMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  phone: string;
  subject: string;
  message: string;
  status: 'Unread' | 'Replied' | 'Archived';
  receivedAt: string;
}

export interface DiscountOffer {
  id: string;
  title: string;
  photoUrl: string;
  linkUrl: string;
  discountBadge?: string;
  validTill?: string;
  isActive: boolean;
}

export interface TrendingVideo {
  id: string;
  title: string;
  videoUrl: string;
  thumbnailUrl: string;
  destination: string;
  duration?: string;
  viewsCount?: string;
  isActive: boolean;
  order: number;
}

export interface TravelTheme {
  id: string;
  name: string;
  photoUrl: string;
  linkUrl?: string;
  tourCount?: number;
  isActive: boolean;
}

export interface HomePageFaq {
  id: string;
  question: string;
  answer: string;
  category: 'General' | 'Booking & Payments' | 'Cancellation & Refund' | 'Permits & Travel Guidelines';
  displayOrder: number;
  isActive: boolean;
}

export interface ManagedCategory {
  id: string
  name: string
  slug: string
  displayOrder: number
}

export interface ManagedCategoryInput {
  name: string
  displayOrder: number
}
