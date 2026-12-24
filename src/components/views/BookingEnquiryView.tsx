import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Search,
  Eye,
  Mail,
  Trash2,
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  Calculator,
  MapPin,
  Filter,
  RotateCcw,
  Compass,
  X,
  Phone,
  User,
  Copy,
  Check,
  Calendar,
  DollarSign,
  Tag,
  Loader2,
  AlertCircle,
  ShieldCheck,
  FileText,
  Star,
} from 'lucide-react';
import { toUserMessage } from '../../lib/api-error';
import { FOCUS_PARAM } from '../../lib/navigation';
import { ENQUIRY_STATUSES, getEnquiryStatusBadge } from '../../lib/enquiry-status';
import { getDestinationBadgeStyle } from '../../lib/destinations';
import { formatDateTime, formatInr, fromPaise, toPaise } from '../../lib/format';
import { calculateAdminQuote } from '../../lib/pricing';
import { useDebouncedValue } from '../../hooks/use-debounced-value';
import { useTheme } from '../../context/use-theme';
import { EnquiryStatusBadge } from '../common/EnquiryStatusBadge';
import { DropdownFilter, type DropdownFilterOption } from '../common/DropdownFilter';
import { DeleteConfirmModal } from '../common/DeleteConfirmModal';
import {
  useAdminEnquiriesQuery,
  useAdminEnquiryQuery,
  useUpdateEnquiryStatusMutation,
  useUpdateEnquiryPricingMutation,
  useUpdateEnquiryTripDetailsMutation,
  useDeleteEnquiryMutation,
  type AdminEnquiryListItem,
  type AdminEnquiryDetail,
  type EnquiryStatus,
} from '../../api/enquiries';
import {
  useVendorsQuery,
  useAssignVendorLeadMutation,
  useRecordVendorLeadResponseMutation,
  useRecordVendorTourFeedbackMutation,
} from '../../api/vendors';
import { useDestinationsQuery } from '../../api/destinations';
import { BookingPaymentsSection } from './BookingPaymentsSection';

const PAGE_SIZE = 20;
const PAGE_WINDOW = 2;
const ALL = 'All';
const DEFAULT_MARKUP_PERCENT = 15;
const DEFAULT_TAX_PERCENT = 5;

type StatusFilter = EnquiryStatus | typeof ALL;

const STATUS_FILTER_ORDER: readonly EnquiryStatus[] = [
  'pending',
  'new',
  'in_progress',
  'confirmed',
  'completed',
  'cancelled',
];

const STATUS_FILTER_STYLES: Record<EnquiryStatus, { label: string; icon: React.ReactNode; badgeColor: string }> = {
  pending: {
    label: 'Pending',
    icon: <Clock className="w-4 h-4 text-amber-500" />,
    badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  },
  new: {
    label: 'New Leads',
    icon: <Clock className="w-4 h-4 text-blue-500" />,
    badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  },
  in_progress: {
    label: 'In Progress',
    icon: <Clock className="w-4 h-4 text-amber-500" />,
    badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  },
  confirmed: {
    label: 'Confirmed',
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
    badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  },
  completed: {
    label: 'Completed',
    icon: <ShieldCheck className="w-4 h-4 text-blue-500" />,
    badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  },
  cancelled: {
    label: 'Cancelled',
    icon: <XCircle className="w-4 h-4 text-rose-500" />,
    badgeColor: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  },
};

const textActionClassName =
  'text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed';
const drawerCardClassName = 'p-2 rounded-[4px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700';
const drawerLabelClassName = 'text-slate-400 block text-[11px]';
const drawerInputClassName =
  'w-full p-2 text-xs rounded-[4px] border outline-none font-medium bg-white border-slate-200 text-slate-900 focus:border-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:focus:border-blue-500';
const modalInputClassName =
  'w-full p-2 rounded-[4px] border outline-none font-medium bg-slate-50 border-slate-200 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white';
const modalCancelButtonClassName =
  'px-4 py-2 text-sm font-semibold rounded-[4px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer';
const paginationButtonClassName =
  'px-2.5 py-1 rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:text-slate-400 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:bg-transparent';

const parseNonNegative = (value: string): number => Math.max(0, parseFloat(value) || 0);

const formatOptionalInr = (paise: number | null): string => (paise === null ? '—' : formatInr(paise));

const formatSignedInr = (paise: number): string => (paise < 0 ? formatInr(paise) : `+${formatInr(paise)}`);

const formatOptionalPercent = (percent: number | null): string => (percent === null ? '—' : `${percent}%`);

const packageLabel = (enquiry: AdminEnquiryListItem): string => enquiry.packageTitle ?? 'General Enquiry';

const appliedDiscountPaise = (enquiry: AdminEnquiryListItem): number =>
  Math.max(enquiry.discountPaise, enquiry.couponDiscountPaise + enquiry.loyaltyDiscountPaise);

const guestInitials = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const lifecycleActiveClassName = (status: EnquiryStatus): string => {
  switch (status) {
    case 'confirmed':
      return 'bg-emerald-600 text-white border-emerald-600';
    case 'in_progress':
      return 'bg-amber-600 text-white border-amber-600';
    case 'cancelled':
      return 'bg-rose-600 text-white border-rose-600';
    default:
      return 'bg-blue-600 text-white border-blue-600';
  }
};

interface DrawerSectionProps {
  icon: React.ReactNode;
  title: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

const DrawerSection: React.FC<DrawerSectionProps> = ({ icon, title, action, className = '', children }) => (
  <div
    className={`p-4 rounded-[4px] border space-y-3 bg-slate-50/70 border-slate-200 dark:bg-slate-800/40 dark:border-slate-700/80 ${className}`}
  >
    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
      <div className="flex items-center gap-2">
        {icon}
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">{title}</h4>
      </div>
      {action}
    </div>
    {children}
  </div>
);

interface ModalNumberFieldProps {
  label: string;
  hint: string;
  value: number;
  max?: number;
  onChange: (value: number) => void;
}

const ModalNumberField: React.FC<ModalNumberFieldProps> = ({ label, hint, value, max, onChange }) => (
  <div>
    <label className="block font-semibold mb-1">{label}</label>
    <input
      type="number"
      min="0"
      max={max}
      value={value}
      onChange={(e) => onChange(parseNonNegative(e.target.value))}
      className={modalInputClassName}
    />
    <span className="text-[11px] text-slate-400">{hint}</span>
  </div>
);

interface PricingModalProps {
  enquiry: AdminEnquiryDetail;
  onClose: () => void;
}

const PricingModal: React.FC<PricingModalProps> = ({ enquiry, onClose }) => {
  const updatePricingMutation = useUpdateEnquiryPricingMutation();
  const [baseCost, setBaseCost] = useState(() => fromPaise(enquiry.baseCostPaise ?? 0));
  const [markupPercent, setMarkupPercent] = useState(enquiry.markupPercent ?? DEFAULT_MARKUP_PERCENT);
  const [taxPercent, setTaxPercent] = useState(enquiry.taxPercent ?? DEFAULT_TAX_PERCENT);
  const [discountAmount, setDiscountAmount] = useState(() => fromPaise(appliedDiscountPaise(enquiry)));

  const quote = calculateAdminQuote({
    baseCostPaise: toPaise(baseCost),
    markupPercent,
    taxPercent,
    discountPaise: toPaise(discountAmount),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updatePricingMutation.mutateAsync({
        id: enquiry.id,
        baseCostPaise: quote.baseCostPaise,
        markupPercent,
        taxPercent,
        discountPaise: quote.discountPaise,
      });
      toast.success('Pricing quote saved successfully!');
      onClose();
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
      <div className="w-full max-w-lg rounded-[4px] border p-6 bg-white border-slate-200 text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-white">
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-xs font-semibold text-blue-600 uppercase">Price &amp; Margin Management</span>
            <h3 className="font-semibold text-base text-slate-900 dark:text-white">{packageLabel(enquiry)}</h3>
            <p className="text-xs text-slate-500">Guest: {enquiry.customerName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[4px] text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <ModalNumberField label="Vendor Net Cost (₹)" hint="Paid to vendor" value={baseCost} onChange={setBaseCost} />
            <ModalNumberField
              label="Agency Markup (%)"
              hint="Profit percentage"
              value={markupPercent}
              max={500}
              onChange={setMarkupPercent}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <ModalNumberField
              label="Taxes / GST (%)"
              hint="Government taxes"
              value={taxPercent}
              max={100}
              onChange={setTaxPercent}
            />
            <ModalNumberField
              label="Promo Discount (₹)"
              hint="Direct deduction"
              value={discountAmount}
              onChange={setDiscountAmount}
            />
          </div>

          <div className="p-3.5 rounded-[4px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Base Net Cost:</span>
              <span className="font-semibold">{formatInr(quote.baseCostPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Agency Profit Margin:</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {formatSignedInr(quote.agencyMarginPaise)} ({markupPercent}%)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Taxes ({taxPercent}%):</span>
              <span>+{formatInr(quote.taxPaise)}</span>
            </div>
            {quote.discountPaise > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>Discount:</span>
                <span>-{formatInr(quote.discountPaise)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
              <span className="font-semibold text-slate-900 dark:text-white">Final Quoted Selling Price:</span>
              <span className="text-xl font-bold text-blue-600 dark:text-blue-400">
                {formatInr(quote.finalPricePaise)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={onClose} className={modalCancelButtonClassName}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={updatePricingMutation.isPending}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-[4px] disabled:opacity-50 cursor-pointer"
            >
              {updatePricingMutation.isPending ? 'Saving...' : 'Save & Apply Quotation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface CancelEnquiryModalProps {
  enquiryId: string;
  onClose: () => void;
}

const CancelEnquiryModal: React.FC<CancelEnquiryModalProps> = ({ enquiryId, onClose }) => {
  const updateStatusMutation = useUpdateEnquiryStatusMutation();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cancelReason = reason.trim();
    if (!cancelReason) {
      setError('Cancellation reason is required.');
      return;
    }
    try {
      await updateStatusMutation.mutateAsync({ id: enquiryId, status: 'cancelled', cancelReason });
      toast.success('Enquiry has been cancelled and reservations released.');
      onClose();
    } catch (submitError: unknown) {
      setError(toUserMessage(submitError));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-[4px] border p-6 bg-white border-slate-200 text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-white"
      >
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-semibold text-base">Cancel Booking Enquiry</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Any reserved loyalty points or discounts go back to the guest.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[4px] text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3.5 text-sm">
          {error && (
            <div className="p-3 rounded-[4px] bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Cancellation Reason *</label>
            <textarea
              rows={3}
              required
              autoFocus
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Customer decided on alternate destination, pricing non-alignment, etc."
              className={`${modalInputClassName} text-sm resize-none`}
            />
            <span className="text-xs text-slate-400 mt-1 block">A cancellation reason is required.</span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={onClose} className={modalCancelButtonClassName}>
              Go Back
            </button>
            <button
              type="submit"
              disabled={updateStatusMutation.isPending}
              className="flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-[4px] disabled:opacity-50 cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              <span>{updateStatusMutation.isPending ? 'Processing...' : 'Confirm Cancellation'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export const BookingEnquiryView: React.FC = () => {
  const { theme } = useTheme();

  const vendorsQuery = useVendorsQuery({ limit: 100 });
  const destinationsQuery = useDestinationsQuery();
  const allVendors = vendorsQuery.data?.items ?? [];
  const destinationsList = destinationsQuery.data ?? [];

  const assignVendorMutation = useAssignVendorLeadMutation();
  const recordVendorResponseMutation = useRecordVendorLeadResponseMutation();
  const recordVendorFeedbackMutation = useRecordVendorTourFeedbackMutation();

  const [tourFeedbackRating, setTourFeedbackRating] = useState<number>(5);
  const [tourFeedbackText, setTourFeedbackText] = useState<string>('');
  const [vendorActionError, setVendorActionError] = useState<string | null>(null);
  const [isConfirmingVendorRemoval, setIsConfirmingVendorRemoval] = useState(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>(ALL);
  const [destinationFilter, setDestinationFilter] = useState<string>(ALL);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(searchQuery.trim());

  const { data: enquiriesData, isLoading, isError, refetch } = useAdminEnquiriesQuery({
    q: debouncedSearch || undefined,
    status: statusFilter !== ALL ? statusFilter : undefined,
    destinationId: destinationFilter !== ALL ? destinationFilter : undefined,
    page,
    limit: PAGE_SIZE,
  });

  const enquiriesList = enquiriesData?.data ?? [];
  const meta = enquiriesData?.meta ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
  const facets = enquiriesData?.facets ?? { byStatus: {}, total: 0 };

  const [searchParams, setSearchParams] = useSearchParams();
  const selectedEnquiryId = searchParams.get(FOCUS_PARAM);
  const setSelectedEnquiryId = (enquiryId: string | null) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (enquiryId) {
        next.set(FOCUS_PARAM, enquiryId);
      } else {
        next.delete(FOCUS_PARAM);
      }
      return next;
    });
  };
  const { data: selectedEnquiryDetail, isLoading: isLoadingDetail } = useAdminEnquiryQuery(selectedEnquiryId);

  const [pricingEnquiry, setPricingEnquiry] = useState<AdminEnquiryDetail | null>(null);
  const [deleteTargetEnquiry, setDeleteTargetEnquiry] = useState<AdminEnquiryListItem | null>(null);
  const [cancelEnquiryId, setCancelEnquiryId] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [tripForm, setTripForm] = useState({
    hotelCategory: '',
    mealPlan: '',
    pickupPoint: '',
    travelDate: '',
    travellers: 1,
    assignedVendorId: '',
  });

  const [adminNotesText, setAdminNotesText] = useState('');

  const updateStatusMutation = useUpdateEnquiryStatusMutation();
  const updateTripDetailsMutation = useUpdateEnquiryTripDetailsMutation();
  const deleteMutation = useDeleteEnquiryMutation();

  const [syncedEnquiryDetail, setSyncedEnquiryDetail] = useState<AdminEnquiryDetail | undefined>();
  if (selectedEnquiryDetail && selectedEnquiryDetail !== syncedEnquiryDetail) {
    setSyncedEnquiryDetail(selectedEnquiryDetail);
    setTripForm({
      hotelCategory: selectedEnquiryDetail.hotelCategory || '',
      mealPlan: selectedEnquiryDetail.mealPlan || '',
      pickupPoint: selectedEnquiryDetail.pickupPoint || '',
      travelDate: selectedEnquiryDetail.travelDate || '',
      travellers: selectedEnquiryDetail.travellers || 1,
      assignedVendorId: selectedEnquiryDetail.assignedVendorId || '',
    });
    setAdminNotesText(selectedEnquiryDetail.adminNotes || '');
    setIsConfirmingVendorRemoval(false);
  }

  const handleCopyEmail = async (email: string) => {
    await navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleStatusTransition = async (status: EnquiryStatus) => {
    if (!selectedEnquiryDetail) return;

    if (status === 'cancelled') {
      setCancelEnquiryId(selectedEnquiryDetail.id);
      return;
    }

    try {
      await updateStatusMutation.mutateAsync({ id: selectedEnquiryDetail.id, status });
      toast.success(`Status updated to ${getEnquiryStatusBadge(status).label}!`);
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  const handleSaveTripDetails = async () => {
    if (!selectedEnquiryDetail) return;
    try {
      await updateTripDetailsMutation.mutateAsync({
        id: selectedEnquiryDetail.id,
        hotelCategory: tripForm.hotelCategory || null,
        mealPlan: tripForm.mealPlan || null,
        pickupPoint: tripForm.pickupPoint || null,
        travelDate: tripForm.travelDate || null,
        travellers: tripForm.travellers,
      });
      toast.success('Trip details updated successfully!');
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  const currentVendorId = selectedEnquiryDetail?.assignedVendorId ?? '';
  const vendorSelectionChanged = tripForm.assignedVendorId !== currentVendorId;
  const removesVendor = vendorSelectionChanged && !tripForm.assignedVendorId;
  const currentVendorName = allVendors.find((vendor) => vendor.id === currentVendorId)?.businessName ?? 'the current partner';
  const vendorButtonLabel = removesVendor ? 'Remove Partner' : currentVendorId ? 'Change Partner' : 'Assign Partner';

  const handleAssignVendor = async () => {
    if (!selectedEnquiryDetail || !vendorSelectionChanged) return;
    if (removesVendor && !isConfirmingVendorRemoval) {
      setIsConfirmingVendorRemoval(true);
      return;
    }
    try {
      setVendorActionError(null);
      setIsConfirmingVendorRemoval(false);
      await assignVendorMutation.mutateAsync({
        enquiryId: selectedEnquiryDetail.id,
        input: {
          vendorId: tripForm.assignedVendorId || null,
        },
      });
      toast.success(removesVendor ? 'Vendor partner removed from this lead.' : 'Lead sent to the vendor partner.');
    } catch (error: unknown) {
      setVendorActionError(toUserMessage(error));
    }
  };

  const handleRecordVendorResponse = async (decision: 'accepted' | 'declined') => {
    if (!selectedEnquiryDetail) return;
    try {
      setVendorActionError(null);
      await recordVendorResponseMutation.mutateAsync({
        enquiryId: selectedEnquiryDetail.id,
        input: {
          decision,
          note: `Admin recorded response on behalf of partner (${decision})`,
        },
      });
      toast.success(
        decision === 'accepted'
          ? 'Lead accepted! Booking moved to In Progress.'
          : 'Lead declined by partner vendor.'
      );
    } catch (error: unknown) {
      setVendorActionError(toUserMessage(error));
    }
  };

  const handleSubmitTourFeedback = async () => {
    if (!selectedEnquiryDetail) return;
    try {
      setVendorActionError(null);
      await recordVendorFeedbackMutation.mutateAsync({
        enquiryId: selectedEnquiryDetail.id,
        input: {
          rating: tourFeedbackRating,
          feedback: tourFeedbackText.trim() || null,
        },
      });
      toast.success('Vendor tour feedback recorded successfully!');
      setTourFeedbackText('');
    } catch (error: unknown) {
      setVendorActionError(toUserMessage(error));
    }
  };

  const handleSaveAdminNotes = async () => {
    if (!selectedEnquiryDetail) return;
    try {
      await updateTripDetailsMutation.mutateAsync({
        id: selectedEnquiryDetail.id,
        adminNotes: adminNotesText || null,
      });
      toast.success('Internal admin notes saved!');
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  const handleDeleteEnquiry = async () => {
    if (!deleteTargetEnquiry) return;
    try {
      await deleteMutation.mutateAsync(deleteTargetEnquiry.id);
      if (selectedEnquiryId === deleteTargetEnquiry.id) {
        setSelectedEnquiryId(null);
      }
      toast.success('Enquiry record deleted.');
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  const changeSearch = (value: string) => {
    setSearchQuery(value);
    setPage(1);
  };

  const changeDestinationFilter = (value: string) => {
    setDestinationFilter(value);
    setPage(1);
  };

  const changeStatusFilter = (value: string) => {
    setStatusFilter(ENQUIRY_STATUSES.find((status) => status === value) ?? ALL);
    setPage(1);
  };

  const resetFilters = () => {
    setDestinationFilter(ALL);
    setStatusFilter(ALL);
    setSearchQuery('');
    setPage(1);
  };

  const destinationOptions: DropdownFilterOption[] = [
    {
      value: ALL,
      label: 'All Destinations',
      icon: <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
      badge: facets.total,
    },
    ...destinationsList.map((dest) => ({
      value: dest.id,
      label: dest.name,
      icon: <MapPin className="w-4 h-4 text-blue-500" />,
    })),
  ];

  const statusOptions: DropdownFilterOption[] = [
    {
      value: ALL,
      label: 'All Statuses',
      icon: <Filter className="w-4 h-4 text-slate-400" />,
      badge: facets.total,
    },
    ...STATUS_FILTER_ORDER.map((status) => ({
      value: status,
      ...STATUS_FILTER_STYLES[status],
      badge: facets.byStatus[status] ?? 0,
    })),
  ];

  const selectedDestinationName = destinationsList.find((dest) => dest.id === destinationFilter)?.name ?? destinationFilter;
  const totalPages = Math.max(1, meta.totalPages);
  const firstShown = enquiriesList.length > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const lastShown = enquiriesList.length > 0 ? firstShown + enquiriesList.length - 1 : 0;
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (pageNumber) => Math.abs(pageNumber - page) <= PAGE_WINDOW
  );
  const closeDrawer = () => setSelectedEnquiryId(null);

  return (
    <div className="space-y-5">
      <div
        className={`p-4 rounded-[4px] border space-y-3 ${theme === 'dark'
          ? 'bg-slate-900 border-slate-800'
          : 'bg-white border-slate-200'
          }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search leads, vendors, clients..."
              value={searchQuery}
              onChange={(e) => changeSearch(e.target.value)}
              className={`w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-[4px] border outline-none ${theme === 'dark'
                ? 'bg-slate-800 border-slate-700 text-white focus:border-blue-500'
                : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600'
                }`}
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <DropdownFilter
              label="Destination"
              value={destinationFilter}
              onChange={changeDestinationFilter}
              options={destinationOptions}
              icon={<MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
            />

            <DropdownFilter
              label="Status"
              value={statusFilter}
              onChange={changeStatusFilter}
              options={statusOptions}
              icon={<Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
            />

            {(destinationFilter !== ALL || statusFilter !== ALL || searchQuery) && (
              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-800 transition-colors cursor-pointer"
                title="Reset all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {(destinationFilter !== ALL || statusFilter !== ALL) && (
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 flex-wrap">
            <span className="font-semibold text-slate-400 text-[11px] uppercase tracking-wider">
              Active Filters:
            </span>
            {destinationFilter !== ALL && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-semibold text-xs">
                <MapPin className="w-3.5 h-3.5 text-blue-500" />
                <span>Destination: {selectedDestinationName}</span>
                <button
                  type="button"
                  onClick={() => changeDestinationFilter(ALL)}
                  className="hover:text-rose-500 cursor-pointer ml-0.5"
                  title="Clear destination filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
            {statusFilter !== ALL && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 font-semibold text-xs">
                <Filter className="w-3.5 h-3.5 text-amber-500" />
                <span>Status: {getEnquiryStatusBadge(statusFilter).label}</span>
                <button
                  type="button"
                  onClick={() => changeStatusFilter(ALL)}
                  className="hover:text-rose-500 cursor-pointer ml-0.5"
                  title="Clear status filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      <div
        className={`rounded-[4px] border overflow-hidden shadow-xs ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}
      >
        <div
          className={`px-4 py-3 border-b flex items-center justify-between gap-3 text-xs ${theme === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
        >
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Booking Enquiries Log
            </span>
            <span className="text-xs text-slate-400 font-medium">
              • {meta.total} Records
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-12 text-center space-y-2">
              <Loader2 className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
              <p className="text-xs text-slate-500 font-medium">Loading booking enquiries...</p>
            </div>
          ) : isError ? (
            <div className="p-10 text-center space-y-3">
              <AlertCircle className="w-7 h-7 text-rose-500 mx-auto" />
              <p className="text-xs text-rose-600 font-semibold">Failed to load enquiries from server.</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="px-3 py-1.5 rounded-[4px] bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : enquiriesList.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Compass className="w-8 h-8 text-slate-400 mx-auto" />
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">No Enquiries Found</h4>
              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                No booking requests or enquiries match your active search and filter criteria.
              </p>
            </div>
          ) : (
            <table className="min-w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr
                  className={`border-b text-[11px] font-semibold uppercase tracking-wider ${theme === 'dark'
                    ? 'border-slate-800 bg-slate-800/60 text-slate-400'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                >
                  <th className="py-3.5 pl-4 pr-3 font-semibold whitespace-nowrap text-left w-16">SL. NO.</th>
                  <th className="py-3.5 px-3 font-semibold whitespace-nowrap text-left">BOOKING ID</th>
                  <th className="py-3.5 px-3.5 font-semibold whitespace-nowrap text-left">GUEST DETAILS</th>
                  <th className="py-3.5 px-3.5 font-semibold whitespace-nowrap text-left">SELECTED PACKAGE</th>
                  <th className="py-3.5 px-3 font-semibold whitespace-nowrap text-left">TRAVEL DATE</th>
                  <th className="py-3.5 px-3 font-semibold whitespace-nowrap text-left">GUESTS</th>
                  <th className="py-3.5 px-3 font-semibold whitespace-nowrap text-left">AMOUNT</th>
                  <th className="py-3.5 px-3 font-semibold whitespace-nowrap text-left">STATUS</th>
                  <th className="py-3.5 pl-3 pr-4 font-semibold whitespace-nowrap text-center">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium">
                {enquiriesList.map((enq, index) => (
                  <tr
                    key={enq.id}
                    className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40 transition-colors group"
                  >
                    <td className="py-3.5 pl-4 pr-3 whitespace-nowrap text-xs font-medium text-slate-400 dark:text-slate-500">
                      #{(page - 1) * PAGE_SIZE + index + 1}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedEnquiryId(enq.id)}
                        className="font-mono font-semibold text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:underline cursor-pointer"
                        title="Click to view details"
                      >
                        {enq.reference}
                      </button>
                    </td>

                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <div
                        onClick={() => setSelectedEnquiryId(enq.id)}
                        className="font-semibold text-slate-900 dark:text-white text-xs sm:text-sm cursor-pointer hover:text-blue-600 transition-colors"
                      >
                        {enq.customerName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-normal">
                        {enq.phone ? `${enq.phoneCountryCode} ${enq.phone}` : 'N/A'}
                      </div>
                    </td>

                    <td className="py-3.5 px-3.5 whitespace-nowrap max-w-[280px]">
                      <div
                        onClick={() => setSelectedEnquiryId(enq.id)}
                        className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-sm truncate cursor-pointer hover:text-blue-600 transition-colors"
                        title={packageLabel(enq)}
                      >
                        {packageLabel(enq)}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-normal">
                        {enq.packageTitle ? 'Tour Package' : 'No package selected'}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap text-xs text-slate-700 dark:text-slate-300">
                      {enq.travelDate || 'Flexible'}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap text-xs text-slate-700 dark:text-slate-300">
                      {enq.travellers} Pers.
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white">
                        {formatOptionalInr(enq.finalPricePaise ?? enq.estimatePaise)}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <EnquiryStatusBadge status={enq.status} variant="text" />
                    </td>

                    <td className="py-3.5 pl-3 pr-4 whitespace-nowrap text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedEnquiryId(enq.id)}
                        className="p-1.5 rounded-[4px] text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:bg-blue-50/50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div
          className={`px-4 py-3 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs ${theme === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
        >
          <div className="text-slate-500 text-xs">
            Showing <span className="font-semibold text-slate-800 dark:text-slate-200">{firstShown}</span> to{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{lastShown}</span> of{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{meta.total}</span> enquiries
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((previous) => Math.max(1, previous - 1))}
              className={paginationButtonClassName}
            >
              Previous
            </button>
            {pageNumbers.map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                onClick={() => setPage(pageNumber)}
                className={
                  pageNumber === page
                    ? 'px-2.5 py-1 rounded-[4px] bg-blue-600 text-white text-xs font-semibold shadow-xs cursor-pointer'
                    : paginationButtonClassName
                }
              >
                {pageNumber}
              </button>
            ))}
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((previous) => previous + 1)}
              className={paginationButtonClassName}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {selectedEnquiryId && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            onClick={closeDrawer}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
            <div
              className={`w-screen max-w-md sm:max-w-lg md:max-w-xl flex flex-col border-l shadow-2xl ${theme === 'dark'
                ? 'bg-slate-900 border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
                }`}
            >
              <div
                className={`p-4 sm:p-5 border-b flex items-center justify-between shrink-0 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/90' : 'border-slate-200 bg-slate-50/90'
                  }`}
              >
                <div>
                  <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white mt-1">
                    Booking Enquiry Details
                  </h3>
                  {selectedEnquiryDetail && (
                    <p className="text-xs text-slate-400">
                      Logged on {formatDateTime(selectedEnquiryDetail.createdAt)}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={closeDrawer}
                  className="p-2 rounded-[4px] text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Close right sidebar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isLoadingDetail || !selectedEnquiryDetail ? (
                <div className="flex-1 flex items-center justify-center p-12">
                  <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                </div>
              ) : (
                <>
                  <div className="flex-1 p-5 overflow-y-auto space-y-5">
                    <DrawerSection icon={<User className="w-4 h-4 text-blue-600" />} title="Guest Information">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                          {guestInitials(selectedEnquiryDetail.customerName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                            {selectedEnquiryDetail.customerName}
                          </div>
                          {selectedEnquiryDetail.customerEmail && (
                            <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5 flex-wrap">
                              <span className="flex items-center gap-1">
                                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <a
                                  href={`mailto:${selectedEnquiryDetail.customerEmail}`}
                                  className="text-blue-600 dark:text-blue-400 hover:underline truncate"
                                >
                                  {selectedEnquiryDetail.customerEmail}
                                </a>
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopyEmail(selectedEnquiryDetail.customerEmail ?? '')}
                                className="text-[11px] font-semibold text-slate-400 hover:text-blue-600 flex items-center gap-0.5 cursor-pointer"
                                title="Copy email"
                              >
                                {copiedEmail ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                          )}

                          <div className="flex items-center gap-1 text-xs text-slate-500 mt-1">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <a
                              href={`tel:${selectedEnquiryDetail.phoneCountryCode}${selectedEnquiryDetail.phone}`}
                              className="hover:underline"
                            >
                              {selectedEnquiryDetail.phoneCountryCode} {selectedEnquiryDetail.phone}
                            </a>
                          </div>
                        </div>
                      </div>

                      {selectedEnquiryDetail.message && (
                        <div className="mt-2 p-3 rounded-[4px] bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-xs text-amber-900 dark:text-amber-200 leading-relaxed whitespace-pre-line">
                          <span className="font-semibold block text-[11px] uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-0.5">
                            Guest Special Requests / Notes:
                          </span>
                          &quot;{selectedEnquiryDetail.message}&quot;
                        </div>
                      )}
                    </DrawerSection>

                    <DrawerSection
                      icon={<Compass className="w-4 h-4 text-blue-600" />}
                      title="Requested Package"
                      action={
                        selectedEnquiryDetail.destinationName && (
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-[4px] border ${getDestinationBadgeStyle(
                              selectedEnquiryDetail.destinationName
                            )}`}
                          >
                            {selectedEnquiryDetail.destinationName}
                          </span>
                        )
                      }
                    >
                      <div>
                        <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-snug">
                          {packageLabel(selectedEnquiryDetail)}
                        </h4>
                        <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                          <div className={drawerCardClassName}>
                            <span className={drawerLabelClassName}>Travel Date</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 mt-0.5">
                              <Calendar className="w-3.5 h-3.5 text-blue-500" />
                              {selectedEnquiryDetail.travelDate || 'Flexible'}
                            </span>
                          </div>
                          <div className={drawerCardClassName}>
                            <span className={drawerLabelClassName}>Party Size</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 mt-0.5">
                              <User className="w-3.5 h-3.5 text-blue-500" />
                              {selectedEnquiryDetail.travellers} Pers.
                            </span>
                          </div>
                        </div>
                      </div>
                    </DrawerSection>

                    <DrawerSection
                      icon={<DollarSign className="w-4 h-4 text-emerald-600" />}
                      title="Price & Margin Breakdown"
                      action={
                        <button
                          type="button"
                          onClick={() => setPricingEnquiry(selectedEnquiryDetail)}
                          className={textActionClassName}
                        >
                          <Calculator className="w-3.5 h-3.5" />
                          <span>Adjust Calculator</span>
                        </button>
                      }
                    >
                      <div className="flex items-baseline justify-between p-3 rounded-[4px] bg-blue-50/80 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800">
                        <div>
                          <span className="text-xs text-blue-800 dark:text-blue-300 font-semibold block">
                            Final Quoted Selling Price
                          </span>
                          <span className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                            {formatOptionalInr(selectedEnquiryDetail.finalPricePaise ?? selectedEnquiryDetail.estimatePaise)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold block">
                            Agency Net Margin
                          </span>
                          <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                            {selectedEnquiryDetail.agencyMarginPaise === null
                              ? '—'
                              : formatSignedInr(selectedEnquiryDetail.agencyMarginPaise)}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className={drawerCardClassName}>
                          <span className="text-slate-400 block text-[10px]">Vendor Base Payout</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {formatOptionalInr(selectedEnquiryDetail.baseCostPaise)}
                          </span>
                        </div>
                        <div className={drawerCardClassName}>
                          <span className="text-slate-400 block text-[10px]">Agency Markup</span>
                          <span className="font-semibold text-blue-600 dark:text-blue-400">
                            {formatOptionalPercent(selectedEnquiryDetail.markupPercent)}
                          </span>
                        </div>
                        <div className={drawerCardClassName}>
                          <span className="text-slate-400 block text-[10px]">Taxes / GST</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {formatOptionalPercent(selectedEnquiryDetail.taxPercent)}
                          </span>
                        </div>
                        <div className={drawerCardClassName}>
                          <span className="text-slate-400 block text-[10px]">Discount</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {formatInr(appliedDiscountPaise(selectedEnquiryDetail))}
                          </span>
                        </div>
                      </div>
                    </DrawerSection>

                    <DrawerSection
                      icon={<Building2 className="w-4 h-4 text-blue-600" />}
                      title="Vendor Partner Dispatch"
                      className="text-xs"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                            Assigned Vendor Partner
                          </label>
                          <button
                            type="button"
                            disabled={assignVendorMutation.isPending || !vendorSelectionChanged || isConfirmingVendorRemoval}
                            onClick={handleAssignVendor}
                            title={vendorSelectionChanged ? undefined : 'Pick a different vendor from the list first'}
                            className={`text-[10px] font-semibold hover:underline cursor-pointer disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed ${removesVendor ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-blue-400'}`}
                          >
                            {assignVendorMutation.isPending ? 'Saving...' : vendorButtonLabel}
                          </button>
                        </div>

                        <select
                          value={tripForm.assignedVendorId}
                          onChange={(e) => {
                            setIsConfirmingVendorRemoval(false);
                            setTripForm({ ...tripForm, assignedVendorId: e.target.value });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        >
                          <option value="">No vendor assigned</option>
                          {(() => {
                            const enquiryDest = (selectedEnquiryDetail?.destinationName || '').toLowerCase();
                            const authorized = allVendors.filter(
                              (v) =>
                                v.status === 'active' &&
                                (v.assignedDestinations || []).some(
                                  (d) =>
                                    d.toLowerCase().includes(enquiryDest) ||
                                    (enquiryDest && enquiryDest.includes(d.toLowerCase()))
                                )
                            );
                            const others = allVendors.filter((v) => !authorized.some((av) => av.id === v.id));

                            return (
                              <>
                                {authorized.length > 0 && (
                                  <optgroup label="Authorized Partners (covers this territory)">
                                    {authorized.map((v) => (
                                      <option key={v.id} value={v.id}>
                                        ★ {v.businessName} ({(v.assignedDestinations || []).join(', ')})
                                      </option>
                                    ))}
                                  </optgroup>
                                )}
                                <optgroup label="Other Partners">
                                  {others.map((v) => (
                                    <option key={v.id} value={v.id}>
                                      {v.businessName} ({(v.assignedDestinations || []).join(', ')})
                                    </option>
                                  ))}
                                </optgroup>
                              </>
                            );
                          })()}
                        </select>
                        {isConfirmingVendorRemoval && (
                          <div className="mt-2 p-2.5 rounded-[4px] border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-[11px] space-y-2">
                            <p className="text-rose-800 dark:text-rose-300">
                              Remove {currentVendorName} from this lead? They will no longer see it in their portal.
                            </p>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={handleAssignVendor}
                                disabled={assignVendorMutation.isPending}
                                className="px-2.5 py-1 rounded-[4px] bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                              >
                                Yes, remove
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsConfirmingVendorRemoval(false)}
                                className="px-2.5 py-1 rounded-[4px] border border-slate-300 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {selectedEnquiryDetail?.assignedVendorId && (
                        <div className="p-3 rounded-[4px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-slate-500">
                              Vendor Lead Status:
                            </span>
                            {(() => {
                              const leadStatus = (selectedEnquiryDetail.vendorLeadStatus || 'unassigned').toLowerCase().replace(/ /g, '_');
                              if (leadStatus === 'accepted') {
                                return (
                                  <span className="px-2 py-0.5 rounded-[4px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold text-[10px] flex items-center gap-1">
                                    <Check className="w-3 h-3" />
                                    Accepted by Partner
                                  </span>
                                );
                              }
                              if (leadStatus === 'declined') {
                                return (
                                  <span className="px-2 py-0.5 rounded-[4px] bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-semibold text-[10px] flex items-center gap-1">
                                    <X className="w-3 h-3" />
                                    Declined by Partner (Please Reassign)
                                  </span>
                                );
                              }
                              if (leadStatus === 'sent_to_vendor') {
                                return (
                                  <span className="px-2 py-0.5 rounded-[4px] bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-semibold text-[10px] flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    Sent to Partner (Awaiting Acceptance)
                                  </span>
                                );
                              }
                              return (
                                <span className="px-2 py-0.5 rounded-[4px] bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 font-semibold text-[10px]">
                                  Unassigned
                                </span>
                              );
                            })()}
                          </div>

                          {(selectedEnquiryDetail.vendorLeadStatus || '').toLowerCase().replace(/ /g, '_') === 'sent_to_vendor' && (
                            <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-700">
                              <span className="text-[11px] text-slate-500">
                                Record response on behalf of partner:
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={recordVendorResponseMutation.isPending}
                                  onClick={() => handleRecordVendorResponse('accepted')}
                                  className="px-2.5 py-1 rounded-[4px] bg-emerald-600 text-white font-semibold text-[10px] hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                                >
                                  Accept on Behalf
                                </button>
                                <button
                                  type="button"
                                  disabled={recordVendorResponseMutation.isPending}
                                  onClick={() => handleRecordVendorResponse('declined')}
                                  className="px-2.5 py-1 rounded-[4px] bg-rose-600 text-white font-semibold text-[10px] hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                                >
                                  Decline on Behalf
                                </button>
                              </div>
                            </div>
                          )}

                          {vendorActionError && (
                            <div className="text-[11px] text-rose-600 dark:text-rose-400">
                              {vendorActionError}
                            </div>
                          )}
                        </div>
                      )}

                      {selectedEnquiryDetail?.status === 'completed' && selectedEnquiryDetail?.assignedVendorId && (
                        <div className="p-3 rounded-[4px] bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                              Vendor Partner Tour Feedback
                            </span>
                            <button
                              type="button"
                              disabled={recordVendorFeedbackMutation.isPending}
                              onClick={handleSubmitTourFeedback}
                              className="px-2.5 py-1 rounded-[4px] bg-amber-600 text-white font-semibold text-[10px] hover:bg-amber-700 cursor-pointer disabled:opacity-50"
                            >
                              {recordVendorFeedbackMutation.isPending ? 'Saving...' : 'Submit Tour Rating'}
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <span className="text-[11px] text-slate-500 mr-2">Tour Rating:</span>
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setTourFeedbackRating(star)}
                                className="cursor-pointer"
                              >
                                <Star
                                  className={`w-4 h-4 ${star <= tourFeedbackRating
                                    ? 'fill-amber-500 text-amber-500'
                                    : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                />
                              </button>
                            ))}
                          </div>

                          <div>
                            <input
                              type="text"
                              value={tourFeedbackText}
                              onChange={(e) => setTourFeedbackText(e.target.value)}
                              placeholder="Tour feedback comments (e.g. Excellent driver and punctual pickup)"
                              className="w-full px-2.5 py-1.5 rounded-[4px] border border-amber-200 dark:border-amber-900/60 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                            />
                          </div>
                        </div>
                      )}
                    </DrawerSection>

                    <DrawerSection icon={<Tag className="w-4 h-4 text-blue-600" />} title="Booking Status Lifecycle">
                      <div className="flex items-center gap-2 flex-wrap">
                        {ENQUIRY_STATUSES.map((status) => {
                          const isCurrent = selectedEnquiryDetail.status === status;
                          const isAllowed = selectedEnquiryDetail.allowedTransitions.includes(status);
                          return (
                            <button
                              key={status}
                              type="button"
                              disabled={isCurrent || !isAllowed || updateStatusMutation.isPending}
                              onClick={() => void handleStatusTransition(status)}
                              title={isCurrent || isAllowed ? undefined : 'Not allowed from the current status'}
                              className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold border transition-colors ${isCurrent
                                ? lifecycleActiveClassName(status)
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent'
                                }`}
                            >
                              {getEnquiryStatusBadge(status).label}
                            </button>
                          );
                        })}
                      </div>

                      {selectedEnquiryDetail.cancelReason && (
                        <div className="p-3 rounded-[4px] bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                          <span className="font-semibold block text-[11px] uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-0.5">
                            Cancellation Reason:
                          </span>
                          {selectedEnquiryDetail.cancelReason}
                        </div>
                      )}
                    </DrawerSection>

                    <DrawerSection
                      icon={<MapPin className="w-4 h-4 text-blue-600" />}
                      title="Trip Details"
                      action={
                        <button
                          type="button"
                          disabled={updateTripDetailsMutation.isPending}
                          onClick={handleSaveTripDetails}
                          className={textActionClassName}
                        >
                          {updateTripDetailsMutation.isPending ? 'Saving...' : 'Save Trip Details'}
                        </button>
                      }
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <label className={`${drawerLabelClassName} mb-1`}>Hotel / Stay Category</label>
                          <input
                            type="text"
                            value={tripForm.hotelCategory}
                            onChange={(e) => setTripForm({ ...tripForm, hotelCategory: e.target.value })}
                            placeholder="e.g. 4-Star Luxury Resort"
                            className={drawerInputClassName}
                          />
                        </div>
                        <div>
                          <label className={`${drawerLabelClassName} mb-1`}>Meal Plan</label>
                          <input
                            type="text"
                            value={tripForm.mealPlan}
                            onChange={(e) => setTripForm({ ...tripForm, mealPlan: e.target.value })}
                            placeholder="e.g. MAP (Breakfast & Dinner)"
                            className={drawerInputClassName}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={`${drawerLabelClassName} mb-1`}>Pickup Point / Transfers</label>
                          <input
                            type="text"
                            value={tripForm.pickupPoint}
                            onChange={(e) => setTripForm({ ...tripForm, pickupPoint: e.target.value })}
                            placeholder="e.g. Airport Arrival Terminal"
                            className={drawerInputClassName}
                          />
                        </div>
                      </div>
                    </DrawerSection>

                    <BookingPaymentsSection enquiryId={selectedEnquiryDetail.id} />

                    <DrawerSection
                      icon={<FileText className="w-4 h-4 text-blue-600" />}
                      title="Internal Admin Notes"
                      action={
                        <button
                          type="button"
                          disabled={updateTripDetailsMutation.isPending}
                          onClick={handleSaveAdminNotes}
                          className={textActionClassName}
                        >
                          {updateTripDetailsMutation.isPending ? 'Saving...' : 'Save Notes'}
                        </button>
                      }
                    >
                      <textarea
                        rows={3}
                        value={adminNotesText}
                        onChange={(e) => setAdminNotesText(e.target.value)}
                        placeholder="Add private staff notes, customer preferences, or call follow-ups..."
                        className={`${drawerInputClassName} resize-none`}
                      />
                    </DrawerSection>
                  </div>

                  <div
                    className={`p-4 border-t flex items-center justify-between shrink-0 ${theme === 'dark' ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-50'
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      {selectedEnquiryDetail.customerEmail && (
                        <a
                          href={`mailto:${selectedEnquiryDetail.customerEmail}?subject=${encodeURIComponent(
                            `Regarding Your KrikoTrip Tour Enquiry: ${packageLabel(selectedEnquiryDetail)}`
                          )}`}
                          className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-[4px] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Email Guest</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeleteTargetEnquiry(selectedEnquiryDetail)}
                        className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-[4px] border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="Delete Enquiry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={
                          !selectedEnquiryDetail.allowedTransitions.includes('confirmed') || updateStatusMutation.isPending
                        }
                        onClick={() => void handleStatusTransition('confirmed')}
                        title={
                          selectedEnquiryDetail.allowedTransitions.includes('confirmed')
                            ? undefined
                            : 'This booking cannot be confirmed from its current status'
                        }
                        className="flex items-center gap-1 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-[4px] shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-emerald-600"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Confirm Booking</span>
                      </button>

                      <button
                        type="button"
                        onClick={closeDrawer}
                        className="px-4 py-2 text-xs font-semibold rounded-[4px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {pricingEnquiry && <PricingModal enquiry={pricingEnquiry} onClose={() => setPricingEnquiry(null)} />}

      {cancelEnquiryId && <CancelEnquiryModal enquiryId={cancelEnquiryId} onClose={() => setCancelEnquiryId(null)} />}

      <DeleteConfirmModal
        isOpen={Boolean(deleteTargetEnquiry)}
        onClose={() => setDeleteTargetEnquiry(null)}
        onConfirm={() => void handleDeleteEnquiry()}
        itemType="Booking Enquiry"
        itemName={
          deleteTargetEnquiry ? `${deleteTargetEnquiry.customerName} (${packageLabel(deleteTargetEnquiry)})` : undefined
        }
        warningMessage="This enquiry record, customer contact notes, vendor quotes, and markup computations will be permanently deleted."
      />
    </div>
  );
};
