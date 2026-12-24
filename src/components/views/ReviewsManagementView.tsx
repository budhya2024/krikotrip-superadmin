import React, { useDeferredValue, useState } from 'react';
import { toast } from 'sonner';
import {
  Star,
  Search,
  MapPin,
  Sparkles,
  ShieldCheck,
  MessageSquare,
  Trash2,
  RotateCcw,
  Globe,
  X,
  Send,
  Eye,
  Plus,
  AlertCircle,
} from 'lucide-react';
import { useTheme } from '../../context/use-theme';
import { DropdownFilter } from '../common/DropdownFilter';
import { DeleteConfirmModal } from '../common/DeleteConfirmModal';
import { PaginationBar } from '../common/PaginationBar';
import { toUserMessage } from '../../lib/api-error';
import { formatDate, formatShortId } from '../../lib/format';
import {
  useAdminReviews,
  useCreateAdminReview,
  useUpdateAdminReviewStatus,
  useReplyAdminReview,
  useDeleteAdminReview,
  type AdminReviewItem,
  type AdminReviewStatus,
  type AdminReviewTripType,
  type UpdateAdminReviewStatusInput,
} from '../../api/reviews';
import { useAdminPackagesQuery } from '../../api/packages';
import { useDestinationsQuery } from '../../api/destinations';

const PAGE_SIZE = 15;

const fieldClassName =
  'w-full px-3 py-2 text-xs sm:text-sm rounded-[4px] border outline-none bg-white border-slate-200 text-slate-900 focus:border-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:focus:border-blue-500';
const labelClassName = 'block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-400';
const errorBoxClassName =
  'p-3.5 rounded-[4px] bg-rose-50 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800 flex items-center gap-2.5 text-xs font-semibold';
const closeButtonClassName =
  'p-1.5 rounded-[4px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer';
const drawerFooterClassName =
  'p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3 shrink-0 bg-slate-50/50 dark:bg-slate-800/30';

const STATUS_LABELS: Record<AdminReviewStatus, string> = {
  approved: 'Approved',
  pending: 'Pending',
  hidden: 'Hidden',
};

const STATUS_BADGE_CLASSES: Record<AdminReviewStatus, string> = {
  approved:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  pending:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  hidden: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

const RATING_FILTER_OPTIONS = [
  { value: '5', label: '5 Stars ★★★★★' },
  { value: '4', label: '4 Stars ★★★★☆' },
  { value: '3', label: '3 Stars ★★★☆☆' },
] as const;

type RatingFilterValue = (typeof RATING_FILTER_OPTIONS)[number]['value'];

const TRIP_TYPE_OPTIONS: { value: AdminReviewTripType; label: string }[] = [
  { value: 'family', label: 'Family' },
  { value: 'couple', label: 'Couple' },
  { value: 'friends', label: 'Friends' },
  { value: 'solo', label: 'Solo' },
];

const MODERATION_STATUS_OPTIONS: { value: AdminReviewStatus; label: string }[] = [
  { value: 'approved', label: 'Approved (Publicly Visible)' },
  { value: 'pending', label: 'Pending (Draft / Needs Check)' },
  { value: 'hidden', label: 'Hidden (Internal Only)' },
];

const avatarUrl = (review: AdminReviewItem): string =>
  review.authorAvatarUrl ||
  `https://ui-avatars.com/api/?name=${encodeURIComponent(review.authorName)}&background=0284c7&color=fff&rounded=true`;

const useReviewCount = (rating?: number): number | undefined =>
  useAdminReviews({ rating, page: 1, limit: 1 }).data?.meta.total;

interface SlideOverProps {
  widthClassName: string;
  onClose: () => void;
  children: React.ReactNode;
}

const SlideOver: React.FC<SlideOverProps> = ({ widthClassName, onClose, children }) => {
  const { theme } = useTheme();
  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300"
      />
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div
          className={`w-screen ${widthClassName} flex flex-col border-l shadow-2xl transition-transform duration-300 ease-out transform translate-x-0 ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

interface ToggleBarProps {
  title: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onLabel: string;
  offLabel: string;
  trackOnClassName: string;
  labelOnClassName: string;
  onToggle: () => void;
}

const ToggleBar: React.FC<ToggleBarProps> = ({
  title,
  description,
  checked,
  disabled,
  onLabel,
  offLabel,
  trackOnClassName,
  labelOnClassName,
  onToggle,
}) => (
  <div className="flex items-center justify-between gap-3 p-2.5 rounded-[4px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
    <div>
      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">{title}</span>
      <span className="text-[11px] text-slate-400">{description}</span>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={title}
      disabled={disabled}
      onClick={onToggle}
      className="inline-flex items-center gap-2 cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
          checked ? trackOnClassName : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </span>
      <span className={`text-xs font-semibold min-w-[50px] text-left ${checked ? labelOnClassName : 'text-slate-400'}`}>
        {checked ? onLabel : offLabel}
      </span>
    </button>
  </div>
);

interface PlacementCheckboxProps {
  title: React.ReactNode;
  description: string;
  checked: boolean;
  disabled?: boolean;
  accentClassName: string;
  withDivider?: boolean;
  onChange: (checked: boolean) => void;
}

const PlacementCheckbox: React.FC<PlacementCheckboxProps> = ({
  title,
  description,
  checked,
  disabled = false,
  accentClassName,
  withDivider = false,
  onChange,
}) => (
  <label
    className={`flex items-center justify-between gap-3 ${
      withDivider ? 'pt-2 border-t border-slate-200 dark:border-slate-700' : ''
    } ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
  >
    <div>
      {title}
      <div className="text-[11px] text-slate-400">{description}</div>
    </div>
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className={`w-4 h-4 rounded-[2px] disabled:opacity-40 ${accentClassName}`}
    />
  </label>
);

export const ReviewsManagementView: React.FC = () => {
  const { theme } = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('All');
  const [ratingFilter, setRatingFilter] = useState('All');
  const [page, setPage] = useState(1);
  const deferredSearch = useDeferredValue(searchQuery.trim());

  const { data: reviewsRes, isLoading } = useAdminReviews({
    q: deferredSearch || undefined,
    rating: ratingFilter !== 'All' ? Number(ratingFilter) : undefined,
    destinationId: destinationFilter !== 'All' ? destinationFilter : undefined,
    page,
    limit: PAGE_SIZE,
  });
  const reviews = reviewsRes?.data ?? [];
  const totalReviews = reviewsRes?.meta.total ?? 0;
  const totalPages = reviewsRes?.meta.totalPages ?? 1;

  const allReviewsCount = useReviewCount();
  const ratingCounts: Record<RatingFilterValue, number | undefined> = {
    '5': useReviewCount(5),
    '4': useReviewCount(4),
    '3': useReviewCount(3),
  };

  const { data: packagesRes } = useAdminPackagesQuery({ limit: 100 });
  const packagesList = packagesRes?.data ?? [];
  const { data: destinationsData } = useDestinationsQuery();

  const createReviewMutation = useCreateAdminReview();
  const updateStatusMutation = useUpdateAdminReviewStatus();
  const replyMutation = useReplyAdminReview();
  const deleteMutation = useDeleteAdminReview();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedReviewForDetails, setSelectedReviewForDetails] = useState<AdminReviewItem | null>(null);
  const [replyingReview, setReplyingReview] = useState<AdminReviewItem | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [deleteTargetReview, setDeleteTargetReview] = useState<AdminReviewItem | null>(null);

  const [addPackageId, setAddPackageId] = useState('');
  const [addAuthorName, setAddAuthorName] = useState('');
  const [addAuthorLocation, setAddAuthorLocation] = useState('');
  const [addRating, setAddRating] = useState(5);
  const [addTitle, setAddTitle] = useState('');
  const [addComment, setAddComment] = useState('');
  const [addTripType, setAddTripType] = useState<AdminReviewTripType>('family');
  const [addStatus, setAddStatus] = useState<AdminReviewStatus>('approved');
  const [addShowOnPackage, setAddShowOnPackage] = useState(true);
  const [addShowOnHome, setAddShowOnHome] = useState(true);
  const [addVerifiedBooking, setAddVerifiedBooking] = useState(true);
  const [addError, setAddError] = useState<string | null>(null);

  const selectedPackageId = addPackageId || packagesList[0]?.id || '';
  const canShowAddedReview = addStatus === 'approved';
  const destinationFilterName = destinationsData?.find((dest) => dest.id === destinationFilter)?.name;

  const destinationOptions = [
    {
      value: 'All',
      label: 'All Destinations',
      icon: <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
      badge: allReviewsCount,
    },
    ...(destinationsData ?? []).map((dest) => ({
      value: dest.id,
      label: dest.name,
      icon: <MapPin className="w-4 h-4 text-blue-500" />,
    })),
  ];

  const ratingOptions = [
    { value: 'All', label: 'All Ratings', badge: allReviewsCount },
    ...RATING_FILTER_OPTIONS.map((option) => ({ ...option, badge: ratingCounts[option.value] })),
  ];

  const changeDestinationFilter = (value: string) => {
    setDestinationFilter(value);
    setPage(1);
  };

  const changeRatingFilter = (value: string) => {
    setRatingFilter(value);
    setPage(1);
  };

  const resetFilters = () => {
    setDestinationFilter('All');
    setRatingFilter('All');
    setSearchQuery('');
    setPage(1);
  };

  const updateVisibility = (review: AdminReviewItem, input: UpdateAdminReviewStatusInput) => {
    updateStatusMutation.mutate(
      { id: review.id, ...input },
      {
        onSuccess: setSelectedReviewForDetails,
        onError: (error) => toast.error(toUserMessage(error)),
      },
    );
  };

  const handleToggleApproval = (review: AdminReviewItem) => {
    updateVisibility(
      review,
      review.status === 'approved'
        ? { status: 'hidden', showOnPackage: false, showOnHome: false }
        : { status: 'approved', showOnPackage: true, showOnHome: false },
    );
  };

  const handleOpenReply = (review: AdminReviewItem) => {
    setReplyingReview(review);
    setReplyText(review.adminReply ?? '');
    setReplyError(null);
  };

  const saveReply = async (review: AdminReviewItem, reply: string, successMessage: string) => {
    setReplyError(null);
    try {
      const updated = await replyMutation.mutateAsync({ id: review.id, reply });
      setSelectedReviewForDetails((current) => (current?.id === updated.id ? updated : current));
      setReplyingReview(null);
      setReplyText('');
      toast.success(successMessage);
    } catch (error: unknown) {
      setReplyError(toUserMessage(error));
    }
  };

  const handleSaveReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyingReview) return;
    void saveReply(replyingReview, replyText.trim(), 'Reply published');
  };

  const resetAddForm = () => {
    setAddAuthorName('');
    setAddAuthorLocation('');
    setAddTitle('');
    setAddComment('');
    setAddRating(5);
    setAddStatus('approved');
    setAddShowOnPackage(true);
    setAddShowOnHome(true);
    setAddVerifiedBooking(true);
  };

  const handleAddTripTypeChange = (value: string) => {
    const option = TRIP_TYPE_OPTIONS.find((tripType) => tripType.value === value);
    if (option) setAddTripType(option.value);
  };

  const handleAddStatusChange = (value: string) => {
    const option = MODERATION_STATUS_OPTIONS.find((status) => status.value === value);
    if (!option) return;
    setAddStatus(option.value);
    if (option.value !== 'approved') {
      setAddShowOnPackage(false);
      setAddShowOnHome(false);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addAuthorName.trim() || !addComment.trim() || !selectedPackageId) {
      setAddError('Tour package, customer name and review are required.');
      return;
    }

    setAddError(null);
    try {
      await createReviewMutation.mutateAsync({
        packageId: selectedPackageId,
        authorName: addAuthorName.trim(),
        authorLocation: addAuthorLocation.trim() || null,
        rating: addRating,
        title: addTitle.trim() || null,
        comment: addComment.trim(),
        tripType: addTripType,
        status: addStatus,
        showOnPackage: canShowAddedReview && addShowOnPackage,
        showOnHome: canShowAddedReview && addShowOnHome,
        verifiedBooking: addVerifiedBooking,
      });
      resetAddForm();
      setIsAddModalOpen(false);
    } catch (err: unknown) {
      setAddError(toUserMessage(err));
    }
  };

  const handleDeleteReview = (review: AdminReviewItem) => {
    deleteMutation.mutate(review.id, {
      onSuccess: () => {
        if (reviews.length === 1 && page > 1) setPage(page - 1);
      },
      onError: (error) => toast.error(toUserMessage(error)),
    });
  };

  const hasActiveFilters = destinationFilter !== 'All' || ratingFilter !== 'All';
  const isUpdatingVisibility = updateStatusMutation.isPending;

  return (
    <div className="space-y-6">
      <div
        className={`p-4 rounded-[4px] border space-y-3 ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              aria-label="Search reviews"
              placeholder="Search reviewer name, package, or review content..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className={`w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-[4px] border outline-none ${
                theme === 'dark'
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
              label="Rating"
              value={ratingFilter}
              onChange={changeRatingFilter}
              options={ratingOptions}
              icon={<Star className="w-4 h-4 text-amber-500" />}
            />

            {(hasActiveFilters || searchQuery) && (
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

            <button
              type="button"
              onClick={() => {
                setAddError(null);
                setIsAddModalOpen(true);
              }}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-[4px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Review</span>
            </button>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 flex-wrap">
            <span className="font-semibold text-slate-400 text-[11px] uppercase tracking-wider">Active Filters:</span>
            {destinationFilter !== 'All' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-semibold text-xs">
                <MapPin className="w-3.5 h-3.5 text-blue-500" />
                <span>Destination: {destinationFilterName ?? 'Selected'}</span>
                <button
                  type="button"
                  onClick={() => changeDestinationFilter('All')}
                  className="hover:text-rose-500 ml-0.5 cursor-pointer"
                  aria-label="Clear destination filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {ratingFilter !== 'All' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 font-semibold text-xs">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>{ratingFilter} Stars</span>
                <button
                  type="button"
                  onClick={() => changeRatingFilter('All')}
                  className="hover:text-rose-500 ml-0.5 cursor-pointer"
                  aria-label="Clear rating filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      <div
        className={`rounded-[4px] border overflow-hidden shadow-xs ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <div
          className={`px-4 py-3 border-b flex items-center justify-between gap-3 text-xs ${
            theme === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <span className="font-semibold text-slate-800 dark:text-slate-200">Customer Feedback & Reviews Log</span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs sm:text-sm">
            <thead
              className={`text-xs uppercase font-semibold border-b ${
                theme === 'dark'
                  ? 'bg-slate-800/60 border-slate-800 text-slate-400'
                  : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              <tr>
                <th className="py-3 px-3.5 font-semibold whitespace-nowrap text-center w-12 text-slate-500 dark:text-slate-400">
                  SL
                </th>
                <th className="py-3 px-3.5 font-semibold whitespace-nowrap">Review ID</th>
                <th className="py-3 px-3.5 font-semibold whitespace-nowrap">Customer / Guest</th>
                <th className="py-3 px-3.5 font-semibold whitespace-nowrap">Tour package</th>
                <th className="py-3 px-3.5 font-semibold whitespace-nowrap text-center">Rating</th>
                <th className="py-3 px-3.5 font-semibold whitespace-nowrap">Review Snippet</th>
                <th className="py-3 px-3.5 font-semibold whitespace-nowrap text-center">Status</th>
                <th className="py-3 px-3.5 font-semibold whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {reviews.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Star className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                    <p className="font-semibold text-base text-slate-600 dark:text-slate-300">
                      {isLoading ? 'Loading customer reviews...' : 'No customer reviews found'}
                    </p>
                    {!isLoading && (
                      <p className="text-xs text-slate-400 mt-1">Try adjusting your search terms or filters</p>
                    )}
                  </td>
                </tr>
              ) : (
                reviews.map((rev, index) => (
                  <tr key={rev.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3.5 whitespace-nowrap text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {((page - 1) * PAGE_SIZE + index + 1).toString().padStart(2, '0')}
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400" title={rev.id}>
                        #{formatShortId(rev.id)}
                      </span>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={avatarUrl(rev)}
                          alt={rev.authorName}
                          className="w-8 h-8 rounded-full object-cover shrink-0 ring-2 ring-blue-500/20"
                        />
                        <div>
                          <div className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white">
                            <span className="truncate max-w-[150px]">{rev.authorName}</span>
                          </div>
                          <div className="text-[11px] text-slate-400">{formatDate(rev.createdAt)}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap">
                      {rev.destinationName && (
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-0.5">
                          {rev.destinationName}
                        </div>
                      )}
                      <div
                        className="font-medium text-xs text-slate-600 dark:text-slate-400 truncate max-w-[180px]"
                        title={rev.packageTitle}
                      >
                        {rev.packageTitle}
                      </div>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap text-center">
                      <div className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{rev.rating}.0</span>
                      </div>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 max-w-[260px]">
                        <span
                          onClick={() => setSelectedReviewForDetails(rev)}
                          className="truncate text-xs text-slate-700 dark:text-slate-300 italic cursor-pointer hover:text-blue-600"
                          title={rev.comment}
                        >
                          "{rev.comment}"
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-[4px] border text-[11px] font-semibold ${STATUS_BADGE_CLASSES[rev.status]}`}
                      >
                        {STATUS_LABELS[rev.status]}
                      </span>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedReviewForDetails(rev)}
                          className="p-1.5 rounded-[4px] text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:bg-blue-50/50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="View Review Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetReview(rev)}
                          className="p-1.5 rounded-[4px] text-rose-500 hover:text-rose-600 hover:bg-rose-50/50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="Delete Review"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={page}
          totalPages={totalPages}
          total={totalReviews}
          pageSize={PAGE_SIZE}
          itemLabel="reviews"
          isLoading={isLoading}
          onPageChange={setPage}
        />
      </div>

      {isAddModalOpen && (
        <SlideOver widthClassName="max-w-md sm:max-w-lg md:max-w-xl" onClose={() => setIsAddModalOpen(false)}>
          <div className="p-4 sm:p-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
              <h3 className="text-base sm:text-lg font-semibold">Add Customer Review</h3>
            </div>
            <button type="button" onClick={() => setIsAddModalOpen(false)} className={closeButtonClassName} title="Close">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleAddSubmit} className="flex-1 flex flex-col justify-between overflow-hidden">
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
              {addError && (
                <div role="alert" className={errorBoxClassName}>
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{addError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reviewAuthorName" className={labelClassName}>
                    Customer Name *
                  </label>
                  <input
                    id="reviewAuthorName"
                    type="text"
                    required
                    maxLength={120}
                    placeholder="e.g. Ramesh & Anjali Verma"
                    value={addAuthorName}
                    onChange={(e) => setAddAuthorName(e.target.value)}
                    className={fieldClassName}
                  />
                </div>
                <div>
                  <label htmlFor="reviewAuthorLocation" className={labelClassName}>
                    Customer Location (Optional)
                  </label>
                  <input
                    id="reviewAuthorLocation"
                    type="text"
                    maxLength={150}
                    placeholder="e.g. Kolkata, India"
                    value={addAuthorLocation}
                    onChange={(e) => setAddAuthorLocation(e.target.value)}
                    className={fieldClassName}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reviewPackage" className={labelClassName}>
                  Select Tour Package *
                </label>
                <select
                  id="reviewPackage"
                  required
                  value={selectedPackageId}
                  onChange={(e) => setAddPackageId(e.target.value)}
                  className={fieldClassName}
                >
                  {packagesList.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      [{pkg.destinationName}] {pkg.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className={labelClassName}>Rating (1 to 5 Stars) *</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setAddRating(s)}
                      aria-label={`${s} star${s === 1 ? '' : 's'}`}
                      className="p-1 hover:scale-110 transition-transform cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          s <= addRating ? 'fill-amber-500 text-amber-500' : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 ml-2">
                    {addRating} out of 5 Stars
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reviewTripType" className={labelClassName}>
                    Trip Type
                  </label>
                  <select
                    id="reviewTripType"
                    value={addTripType}
                    onChange={(e) => handleAddTripTypeChange(e.target.value)}
                    className={fieldClassName}
                  >
                    {TRIP_TYPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reviewTitle" className={labelClassName}>
                    Review Headline (Optional)
                  </label>
                  <input
                    id="reviewTitle"
                    type="text"
                    maxLength={200}
                    placeholder="e.g. Unforgettable Kashmir experience"
                    value={addTitle}
                    onChange={(e) => setAddTitle(e.target.value)}
                    className={fieldClassName}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reviewComment" className={labelClassName}>
                  Customer Review / Testimonial *
                </label>
                <textarea
                  id="reviewComment"
                  rows={4}
                  required
                  minLength={5}
                  maxLength={4000}
                  placeholder="Share what the customer loved about their trip, chauffeur, hotel, or scenic experience..."
                  value={addComment}
                  onChange={(e) => setAddComment(e.target.value)}
                  className={`${fieldClassName} resize-none`}
                />
              </div>

              <div
                className={`p-3 rounded-[4px] border space-y-3 ${
                  theme === 'dark' ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Review Placement & Visibility Settings
                </div>

                <PlacementCheckbox
                  title={
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Active to show on Tour Package Page
                    </div>
                  }
                  description={
                    canShowAddedReview
                      ? 'Displays review inside this specific tour package page tab'
                      : 'Requires Approved status to enable'
                  }
                  checked={addShowOnPackage}
                  disabled={!canShowAddedReview}
                  accentClassName="text-blue-600"
                  onChange={setAddShowOnPackage}
                />

                <PlacementCheckbox
                  title={
                    <div className="text-xs font-semibold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Show on Home Page (Featured Badge)</span>
                    </div>
                  }
                  description={
                    canShowAddedReview
                      ? 'Features review on the main website homepage testimonials section'
                      : 'Requires Approved status to enable'
                  }
                  checked={addShowOnHome}
                  disabled={!canShowAddedReview}
                  accentClassName="text-purple-600"
                  withDivider
                  onChange={setAddShowOnHome}
                />

                <PlacementCheckbox
                  title={
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Verified Traveler Booking
                    </div>
                  }
                  description="Show green shield badge confirming completed booking"
                  checked={addVerifiedBooking}
                  accentClassName="text-emerald-600"
                  withDivider
                  onChange={setAddVerifiedBooking}
                />
              </div>

              <div>
                <label htmlFor="reviewStatus" className={labelClassName}>
                  Moderation Status
                </label>
                <select
                  id="reviewStatus"
                  value={addStatus}
                  onChange={(e) => handleAddStatusChange(e.target.value)}
                  className={fieldClassName}
                >
                  {MODERATION_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={`${drawerFooterClassName} justify-end`}>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 text-sm font-semibold rounded-[4px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createReviewMutation.isPending}
                className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-[4px] transition-colors shadow-xs cursor-pointer"
              >
                {createReviewMutation.isPending ? 'Saving...' : 'Save Review'}
              </button>
            </div>
          </form>
        </SlideOver>
      )}

      {selectedReviewForDetails && (
        <SlideOver widthClassName="max-w-md sm:max-w-lg md:max-w-xl" onClose={() => setSelectedReviewForDetails(null)}>
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <img
                src={avatarUrl(selectedReviewForDetails)}
                alt={selectedReviewForDetails.authorName}
                className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-blue-500/20"
              />
              <div>
                <h3 className="font-semibold text-base text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>{selectedReviewForDetails.authorName}</span>
                  {selectedReviewForDetails.verifiedBooking && (
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Verified Booking</span>
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedReviewForDetails.authorLocation ||
                    (selectedReviewForDetails.verifiedBooking ? 'Verified Guest' : 'Guest')}{' '}
                  • {formatDate(selectedReviewForDetails.createdAt)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedReviewForDetails(null)}
              className={closeButtonClassName}
              title="Close Details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
            <div
              className={`p-3.5 rounded-[4px] border flex items-center justify-between ${
                theme === 'dark' ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">
                  Reviewed Package
                </span>
                <span className="font-semibold text-xs text-slate-900 dark:text-white">
                  {selectedReviewForDetails.packageTitle}
                </span>
                {selectedReviewForDetails.destinationName && (
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 ml-2">
                    • {selectedReviewForDetails.destinationName}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>{selectedReviewForDetails.rating}.0 / 5</span>
              </div>
            </div>

            {selectedReviewForDetails.title && (
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                  Review Headline:
                </span>
                <div className="font-semibold text-sm text-slate-900 dark:text-white">
                  {selectedReviewForDetails.title}
                </div>
              </div>
            )}

            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                Full Review Feedback:
              </span>
              <div
                className={`p-3.5 rounded-[4px] border italic text-xs sm:text-sm leading-relaxed ${
                  theme === 'dark' ? 'bg-slate-950/40 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                "{selectedReviewForDetails.comment}"
              </div>
            </div>

            <div className="p-3.5 rounded-[4px] border space-y-3 bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Visibility & Moderation Controls
              </span>

              <div className="space-y-2.5">
                <ToggleBar
                  title="Show on Tour Package Details"
                  description="Display review on public itinerary & tour details tab"
                  checked={selectedReviewForDetails.showOnPackage}
                  disabled={isUpdatingVisibility || selectedReviewForDetails.status !== 'approved'}
                  onLabel="Active"
                  offLabel="Hidden"
                  trackOnClassName="bg-emerald-600"
                  labelOnClassName="text-emerald-600 dark:text-emerald-400"
                  onToggle={() =>
                    updateVisibility(selectedReviewForDetails, {
                      status: 'approved',
                      showOnPackage: !selectedReviewForDetails.showOnPackage,
                      showOnHome: selectedReviewForDetails.showOnHome,
                    })
                  }
                />

                <ToggleBar
                  title="Show on Home Page"
                  description="Feature this review on the landing page carousel"
                  checked={selectedReviewForDetails.showOnHome}
                  disabled={isUpdatingVisibility || selectedReviewForDetails.status !== 'approved'}
                  onLabel="Home"
                  offLabel="Off"
                  trackOnClassName="bg-purple-600"
                  labelOnClassName="text-purple-600 dark:text-purple-400"
                  onToggle={() =>
                    updateVisibility(selectedReviewForDetails, {
                      status: 'approved',
                      showOnPackage: selectedReviewForDetails.showOnPackage,
                      showOnHome: !selectedReviewForDetails.showOnHome,
                    })
                  }
                />

                <ToggleBar
                  title="Approval Status"
                  description="Only approved reviews can be shown publicly"
                  checked={selectedReviewForDetails.status === 'approved'}
                  disabled={isUpdatingVisibility}
                  onLabel={STATUS_LABELS.approved}
                  offLabel={STATUS_LABELS[selectedReviewForDetails.status]}
                  trackOnClassName="bg-blue-600"
                  labelOnClassName="text-blue-600 dark:text-blue-400"
                  onToggle={() => handleToggleApproval(selectedReviewForDetails)}
                />
              </div>
            </div>
          </div>

          <div className={`${drawerFooterClassName} justify-between`}>
            <button
              type="button"
              onClick={() => handleOpenReply(selectedReviewForDetails)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[4px] border border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{selectedReviewForDetails.adminReply ? 'Edit Official Reply' : 'Reply to Review'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedReviewForDetails(null)}
              className="px-5 py-2 text-xs font-semibold rounded-[4px] bg-slate-800 text-white dark:bg-slate-700 hover:bg-slate-900 transition-colors shadow-xs cursor-pointer"
            >
              Close Details
            </button>
          </div>
        </SlideOver>
      )}

      {replyingReview && (
        <SlideOver widthClassName="max-w-md sm:max-w-lg" onClose={() => setReplyingReview(null)}>
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-600" />
              <h3 className="text-base font-semibold">Reply to {replyingReview.authorName}</h3>
            </div>
            <button type="button" onClick={() => setReplyingReview(null)} className={closeButtonClassName} title="Close">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveReply} className="flex-1 flex flex-col justify-between overflow-hidden">
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
              {replyError && (
                <div role="alert" className={errorBoxClassName}>
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{replyError}</span>
                </div>
              )}

              <div className="p-3 rounded-[4px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 italic">
                "{replyingReview.comment}"
              </div>

              <div>
                <label htmlFor="reviewReply" className={labelClassName}>
                  Official KrikoTrip Response
                </label>
                <textarea
                  id="reviewReply"
                  rows={6}
                  required
                  maxLength={4000}
                  placeholder="Thank the traveler and address any feedback warmly..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className={`${fieldClassName} resize-none`}
                />
              </div>
            </div>

            <div className={`${drawerFooterClassName} ${replyingReview.adminReply ? 'justify-between' : 'justify-end'}`}>
              {replyingReview.adminReply && (
                <button
                  type="button"
                  disabled={replyMutation.isPending}
                  onClick={() => void saveReply(replyingReview, '', 'Reply removed')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-[4px] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Reply</span>
                </button>
              )}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setReplyingReview(null)}
                  className="px-4 py-2 text-sm font-semibold rounded-[4px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={replyMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-[4px] shadow-xs cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{replyMutation.isPending ? 'Publishing...' : 'Publish Reply'}</span>
                </button>
              </div>
            </div>
          </form>
        </SlideOver>
      )}

      <DeleteConfirmModal
        isOpen={deleteTargetReview !== null}
        onClose={() => setDeleteTargetReview(null)}
        onConfirm={() => {
          if (deleteTargetReview) handleDeleteReview(deleteTargetReview);
        }}
        itemType="Customer Review"
        itemName={deleteTargetReview ? `${deleteTargetReview.authorName}'s Review` : undefined}
        warningMessage="This review and any associated admin replies will be permanently removed from all packages and the home page."
      />
    </div>
  );
};
