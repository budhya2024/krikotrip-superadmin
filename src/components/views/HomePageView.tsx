import React, { useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Tag,
  Film,
  Palmtree,
  HelpCircle,
  MapPin,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Search,
  X,
  Play,
} from 'lucide-react';
import { toast } from 'sonner';
import { DeleteConfirmModal } from '../common/DeleteConfirmModal';
import { ImageUploadField } from '../common/ImageUploadField';
import {
  useDestinationsQuery,
  useCreateDestinationMutation,
  useUpdateDestinationMutation,
  useToggleDestinationActiveMutation,
  useDeleteDestinationMutation,
  type AdminDestination,
} from '../../api/destinations';
import {
  useThemesQuery,
  useCreateThemeMutation,
  useUpdateThemeMutation,
  useToggleThemeActiveMutation,
  useDeleteThemeMutation,
  type AdminTheme,
} from '../../api/themes';
import {
  useOffersQuery,
  useCreateOfferMutation,
  useUpdateOfferMutation,
  useToggleOfferActiveMutation,
  useDeleteOfferMutation,
  type AdminOffer,
} from '../../api/offers';
import {
  useVideosQuery,
  useCreateVideoMutation,
  useUpdateVideoMutation,
  useToggleVideoActiveMutation,
  useDeleteVideoMutation,
  type AdminVideo,
} from '../../api/videos';
import {
  useFaqsQuery,
  useCreateFaqMutation,
  useUpdateFaqMutation,
  useToggleFaqActiveMutation,
  useDeleteFaqMutation,
  type AdminFaq,
  type FaqScope,
  type FaqCategory,
} from '../../api/faqs';

type HomeTab = 'offers' | 'videos' | 'themes' | 'faqs' | 'destinations';
type DeleteTargetType = 'Offer' | 'Video' | 'Theme' | 'FAQ' | 'Destination';
type FaqCategoryFilter = FaqCategory | 'all';

interface DeleteTarget {
  id: string;
  title: string;
  type: DeleteTargetType;
}

const FAQ_CATEGORY_OPTIONS: { value: FaqCategory; label: string; filterLabel: string }[] = [
  { value: 'general', label: 'General', filterLabel: 'General' },
  { value: 'booking_payments', label: 'Booking & Payments', filterLabel: 'Booking & Payments' },
  { value: 'cancellation_refund', label: 'Cancellation & Refund', filterLabel: 'Cancellation & Refund' },
  { value: 'permits_guidelines', label: 'Permits & Travel Guidelines', filterLabel: 'Permits & Guidelines' },
];

const FAQ_SCOPE_OPTIONS: { value: FaqScope; label: string }[] = [
  { value: 'general', label: 'Home Page' },
  { value: 'contact', label: 'Contact Us Page' },
];

const PANEL_CLASS = 'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800';
const FIELD_LABEL_CLASS = 'block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1';
const FIELD_INPUT_CLASS =
  'w-full p-2.5 text-xs sm:text-sm rounded-[4px] border outline-none bg-slate-50 border-slate-200 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white';
const LINK_INPUT_CLASS =
  'w-full p-2.5 text-xs sm:text-sm rounded-[4px] border outline-none font-mono text-blue-600 dark:text-blue-400 bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-700';
const TOOLBAR_CONTROL_CLASS =
  'rounded-[4px] text-xs sm:text-sm border outline-none bg-white border-slate-200 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white';

const faqCategoryLabel = (category: FaqCategory): string =>
  FAQ_CATEGORY_OPTIONS.find((option) => option.value === category)?.label ?? 'General';

const faqScopeLabel = (scope: FaqScope): string =>
  FAQ_SCOPE_OPTIONS.find((option) => option.value === scope)?.label ?? 'Home Page';

const findFaqCategory = (value: string): FaqCategory | undefined =>
  FAQ_CATEGORY_OPTIONS.find((option) => option.value === value)?.value;

const findFaqScope = (value: string): FaqScope | undefined =>
  FAQ_SCOPE_OPTIONS.find((option) => option.value === value)?.value;

const formatDuration = (totalSeconds: number): string =>
  `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;

const destinationToursPath = (slug: string): string =>
  `/tour-packages?destination=${encodeURIComponent(slug)}`;

const isSitePathOrHttpsLink = (link: string): boolean =>
  link.startsWith('/') || link.startsWith('https://');

const SWITCH_SIZE_CLASSES = {
  md: { track: 'h-5 w-9', knob: 'h-4 w-4', knobOn: 'translate-x-4' },
  sm: { track: 'h-4.5 w-8', knob: 'h-3.5 w-3.5', knobOn: 'translate-x-3.5' },
} as const;

const switchLabelClass = (variant: 'card' | 'table', checked: boolean): string => {
  if (variant === 'card') return 'text-slate-600 dark:text-slate-400';
  return checked ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500';
};

interface StatusSwitchProps {
  checked: boolean;
  onToggle: () => void;
  size: keyof typeof SWITCH_SIZE_CLASSES;
  label: string;
  variant?: 'card' | 'table';
  title?: string;
}

const StatusSwitch: React.FC<StatusSwitchProps> = ({
  checked,
  onToggle,
  size,
  label,
  variant = 'card',
  title,
}) => {
  const sizeClasses = SWITCH_SIZE_CLASSES[size];
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`inline-flex items-center ${variant === 'table' ? 'gap-1.5' : 'gap-2'} cursor-pointer`}
      title={title}
    >
      <span
        className={`relative inline-flex ${sizeClasses.track} shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
          checked ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`pointer-events-none inline-block ${sizeClasses.knob} transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
            checked ? sizeClasses.knobOn : 'translate-x-0'
          }`}
        />
      </span>
      <span className={`text-xs font-semibold ${switchLabelClass(variant, checked)}`}>{label}</span>
    </button>
  );
};

interface RowActionsProps {
  onEdit: () => void;
  onDelete: () => void;
  editTitle: string;
  deleteTitle: string;
  compact?: boolean;
  className?: string;
}

const RowActions: React.FC<RowActionsProps> = ({
  onEdit,
  onDelete,
  editTitle,
  deleteTitle,
  compact = false,
  className = 'flex items-center gap-1.5',
}) => {
  const iconClass = compact ? 'w-3.5 h-3.5' : 'w-4 h-4';
  return (
    <div className={className}>
      <button
        type="button"
        onClick={onEdit}
        className="p-1.5 rounded-[4px] text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        title={editTitle}
      >
        <Edit3 className={iconClass} />
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="p-1.5 rounded-[4px] text-rose-500 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        title={deleteTitle}
      >
        <Trash2 className={iconClass} />
      </button>
    </div>
  );
};

interface LinkPreviewProps {
  href: string;
  compact?: boolean;
}

const LinkPreview: React.FC<LinkPreviewProps> = ({ href, compact = false }) => (
  <div className="p-2 rounded-[4px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between text-xs font-mono text-blue-600 dark:text-blue-400">
    <span className="truncate pr-2">{href}</span>
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`shrink-0 hover:text-blue-700 ${compact ? 'p-0.5' : 'p-1'}`}
      title="Test link destination"
    >
      <ExternalLink className="w-3.5 h-3.5" />
    </a>
  </div>
);

interface PhotoTileCardProps {
  photoUrl: string | null;
  name: string;
  link: string;
  isActive: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  editTitle: string;
  deleteTitle: string;
}

const PhotoTileCard: React.FC<PhotoTileCardProps> = ({
  photoUrl,
  name,
  link,
  isActive,
  onToggle,
  onEdit,
  onDelete,
  editTitle,
  deleteTitle,
}) => (
  <div className={`rounded-[4px] border overflow-hidden flex flex-col justify-between group transition-all ${PANEL_CLASS}`}>
    <div className="relative aspect-4/3 overflow-hidden bg-slate-100 dark:bg-slate-800">
      {photoUrl && (
        <img
          src={photoUrl}
          alt={name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-3">
        <span className="text-white font-bold text-sm sm:text-base leading-tight drop-shadow-sm">{name}</span>
      </div>
    </div>

    <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
      <LinkPreview href={link} compact />

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <StatusSwitch checked={isActive} onToggle={onToggle} size="sm" label={isActive ? 'Active' : 'Off'} />
        <RowActions
          onEdit={onEdit}
          onDelete={onDelete}
          editTitle={editTitle}
          deleteTitle={deleteTitle}
          compact
          className="flex items-center gap-1"
        />
      </div>
    </div>
  </div>
);

const GridLoading: React.FC<{ label: string }> = ({ label }) => (
  <p className="col-span-full py-12 text-center text-xs text-slate-400">{label}</p>
);

interface GridEmptyStateProps {
  icon: LucideIcon;
  title: string;
  hint: string;
}

const GridEmptyState: React.FC<GridEmptyStateProps> = ({ icon: Icon, title, hint }) => (
  <div className="col-span-full py-12 text-center text-slate-400">
    <Icon className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
    <p className="font-semibold text-base text-slate-600 dark:text-slate-300">{title}</p>
    <p className="text-xs text-slate-400 mt-1">{hint}</p>
  </div>
);

interface HomeModalProps {
  icon: LucideIcon;
  title: string;
  submitLabel: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
}

const HomeModal: React.FC<HomeModalProps> = ({
  icon: Icon,
  title,
  submitLabel,
  isSubmitting,
  onClose,
  onSubmit,
  children,
}) => (
  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
    <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[4px] border shadow-2xl p-6 bg-white border-slate-200 text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-white">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 text-blue-600" />
          <h3 className="text-base font-semibold">{title}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        {children}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-[4px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-[4px] shadow-xs cursor-pointer disabled:opacity-50"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  </div>
);

export const HomePageView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<HomeTab>('offers');
  const [faqSearch, setFaqSearch] = useState('');
  const [faqCategoryFilter, setFaqCategoryFilter] = useState<FaqCategoryFilter>('all');

  const { data: offers = [], isLoading: isOffersLoading } = useOffersQuery();
  const createOfferMutation = useCreateOfferMutation();
  const updateOfferMutation = useUpdateOfferMutation();
  const toggleOfferActiveMutation = useToggleOfferActiveMutation();
  const deleteOfferMutation = useDeleteOfferMutation();

  const { data: videos = [], isLoading: isVideosLoading } = useVideosQuery();
  const createVideoMutation = useCreateVideoMutation();
  const updateVideoMutation = useUpdateVideoMutation();
  const toggleVideoActiveMutation = useToggleVideoActiveMutation();
  const deleteVideoMutation = useDeleteVideoMutation();

  const { data: themes = [], isLoading: isThemesLoading } = useThemesQuery();
  const createThemeMutation = useCreateThemeMutation();
  const updateThemeMutation = useUpdateThemeMutation();
  const toggleThemeActiveMutation = useToggleThemeActiveMutation();
  const deleteThemeMutation = useDeleteThemeMutation();

  const { data: faqs = [], isLoading: isFaqsLoading } = useFaqsQuery();
  const createFaqMutation = useCreateFaqMutation();
  const updateFaqMutation = useUpdateFaqMutation();
  const toggleFaqActiveMutation = useToggleFaqActiveMutation();
  const deleteFaqMutation = useDeleteFaqMutation();

  const { data: destinations = [], isLoading: isDestinationsLoading } = useDestinationsQuery();
  const createDestinationMutation = useCreateDestinationMutation();
  const updateDestinationMutation = useUpdateDestinationMutation();
  const toggleDestinationActiveMutation = useToggleDestinationActiveMutation();
  const deleteDestinationMutation = useDeleteDestinationMutation();

  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<AdminOffer | null>(null);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerBadgeLabel, setOfferBadgeLabel] = useState('');
  const [offerPhoto, setOfferPhoto] = useState('');
  const [offerPhotoMediaId, setOfferPhotoMediaId] = useState('');
  const [offerLink, setOfferLink] = useState('');
  const [offerValidFrom, setOfferValidFrom] = useState('');
  const [offerValidUntil, setOfferValidUntil] = useState('');

  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<AdminVideo | null>(null);
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDestinationId, setVideoDestinationId] = useState('');
  const [videoThumb, setVideoThumb] = useState('');
  const [videoThumbMediaId, setVideoThumbMediaId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);

  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [editingTheme, setEditingTheme] = useState<AdminTheme | null>(null);
  const [themeName, setThemeName] = useState('');
  const [themePhoto, setThemePhoto] = useState('');
  const [themePhotoMediaId, setThemePhotoMediaId] = useState('');
  const [themeLink, setThemeLink] = useState('');

  const [isFaqModalOpen, setIsFaqModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<AdminFaq | null>(null);
  const [faqScope, setFaqScope] = useState<FaqScope>('general');
  const [faqCategory, setFaqCategory] = useState<FaqCategory>('general');
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');

  const [isDestinationModalOpen, setIsDestinationModalOpen] = useState(false);
  const [editingDestination, setEditingDestination] = useState<AdminDestination | null>(null);
  const [destName, setDestName] = useState('');
  const [destSlug, setDestSlug] = useState('');
  const [destRegion, setDestRegion] = useState('');
  const [destCountry, setDestCountry] = useState('India');
  const [destContinent, setDestContinent] = useState('Asia');
  const [destSummary, setDestSummary] = useState('');
  const [destHeroUrl, setDestHeroUrl] = useState('');
  const [destHeroMediaId, setDestHeroMediaId] = useState('');
  const [destIsFeatured, setDestIsFeatured] = useState(false);
  const [destIsVendorTerritory, setDestIsVendorTerritory] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const normalizedFaqSearch = faqSearch.trim().toLowerCase();
  const filteredFaqs = faqs.filter((faq) => {
    const matchesSearch =
      !normalizedFaqSearch ||
      faq.question.toLowerCase().includes(normalizedFaqSearch) ||
      faq.answer.toLowerCase().includes(normalizedFaqSearch);
    const matchesCategory = faqCategoryFilter === 'all' || faq.category === faqCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleOpenAddOffer = () => {
    setEditingOffer(null);
    setOfferTitle('');
    setOfferBadgeLabel('');
    setOfferPhoto('');
    setOfferPhotoMediaId('');
    setOfferLink('');
    setOfferValidFrom('');
    setOfferValidUntil('');
    setIsOfferModalOpen(true);
  };

  const handleOpenEditOffer = (offer: AdminOffer) => {
    setEditingOffer(offer);
    setOfferTitle(offer.title);
    setOfferBadgeLabel(offer.badgeLabel ?? '');
    setOfferPhoto(offer.photoUrl ?? '');
    setOfferPhotoMediaId(offer.photoMediaId);
    setOfferLink(offer.linkUrl);
    setOfferValidFrom(offer.validFrom ?? '');
    setOfferValidUntil(offer.validUntil ?? '');
    setIsOfferModalOpen(true);
  };

  const handleSaveOffer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!offerTitle.trim() || !offerLink.trim() || !offerPhotoMediaId) {
      toast.error('Please fill all required fields and upload a banner image');
      return;
    }

    const payload = {
      title: offerTitle.trim(),
      badgeLabel: offerBadgeLabel.trim() || null,
      photoMediaId: offerPhotoMediaId,
      linkUrl: offerLink.trim(),
      validFrom: offerValidFrom || null,
      validUntil: offerValidUntil || null,
      isActive: editingOffer?.isActive ?? true,
      displayOrder: editingOffer ? editingOffer.displayOrder : offers.length + 1,
    };

    if (editingOffer) {
      updateOfferMutation.mutate(
        { id: editingOffer.id, input: payload },
        {
          onSuccess: () => {
            toast.success('Offer banner updated successfully');
            setIsOfferModalOpen(false);
          },
        },
      );
      return;
    }

    createOfferMutation.mutate(payload, {
      onSuccess: () => {
        toast.success('Offer banner published successfully');
        setIsOfferModalOpen(false);
      },
    });
  };

  const handleToggleOffer = (offer: AdminOffer) => {
    toggleOfferActiveMutation.mutate(
      { id: offer.id, isActive: !offer.isActive },
      { onSuccess: () => toast.success(`Offer banner ${offer.isActive ? 'disabled' : 'activated'}`) },
    );
  };

  const handleOpenAddVideo = () => {
    setEditingVideo(null);
    setVideoTitle('');
    setVideoDestinationId(destinations[0]?.id ?? '');
    setVideoThumb('');
    setVideoThumbMediaId('');
    setVideoUrl('');
    setIsVideoModalOpen(true);
  };

  const handleOpenEditVideo = (video: AdminVideo) => {
    setEditingVideo(video);
    setVideoTitle(video.title);
    setVideoDestinationId(video.destinationId ?? '');
    setVideoThumb(video.thumbnailUrl ?? '');
    setVideoThumbMediaId(video.thumbnailMediaId ?? '');
    setVideoUrl(video.videoUrl ?? '');
    setIsVideoModalOpen(true);
  };

  const handleSaveVideo = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedVideoUrl = videoUrl.trim();
    if (!videoTitle.trim() || !trimmedVideoUrl) {
      toast.error('Video title and video file URL are required');
      return;
    }
    if (!trimmedVideoUrl.startsWith('https://')) {
      toast.error('Video file URL must be a secure https:// link');
      return;
    }
    if (!videoThumb) {
      toast.error('Please upload a video thumbnail photo');
      return;
    }

    const payload = {
      title: videoTitle.trim(),
      destinationId: videoDestinationId || null,
      thumbnailMediaId: videoThumbMediaId || null,
      videoUrl: trimmedVideoUrl,
      isActive: editingVideo?.isActive ?? true,
      displayOrder: editingVideo ? editingVideo.displayOrder : videos.length + 1,
    };

    if (editingVideo) {
      updateVideoMutation.mutate(
        { id: editingVideo.id, input: payload },
        {
          onSuccess: () => {
            toast.success('Trending video updated successfully');
            setIsVideoModalOpen(false);
          },
        },
      );
      return;
    }

    createVideoMutation.mutate(payload, {
      onSuccess: () => {
        toast.success('Video added to slider');
        setIsVideoModalOpen(false);
      },
    });
  };

  const handleToggleVideo = (video: AdminVideo) => {
    toggleVideoActiveMutation.mutate(
      { id: video.id, isActive: !video.isActive },
      { onSuccess: () => toast.success(video.isActive ? 'Video hidden from slider' : 'Video shown in slider') },
    );
  };

  const handleOpenAddTheme = () => {
    setEditingTheme(null);
    setThemeName('');
    setThemePhoto('');
    setThemePhotoMediaId('');
    setThemeLink('');
    setIsThemeModalOpen(true);
  };

  const handleOpenEditTheme = (travelTheme: AdminTheme) => {
    setEditingTheme(travelTheme);
    setThemeName(travelTheme.name);
    setThemePhoto(travelTheme.photoUrl ?? '');
    setThemePhotoMediaId(travelTheme.photoMediaId ?? '');
    setThemeLink(travelTheme.linkUrl ?? '');
    setIsThemeModalOpen(true);
  };

  const handleSaveTheme = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!themeName.trim()) {
      toast.error('Theme name is required.');
      return;
    }
    if (!themePhotoMediaId) {
      toast.error('Please upload a photo for this theme.');
      return;
    }
    const link = themeLink.trim();
    if (link && !isSitePathOrHttpsLink(link)) {
      toast.error('Link must be a site path starting with / or an https:// link.');
      return;
    }

    const payload = {
      name: themeName.trim(),
      photoMediaId: themePhotoMediaId,
      linkUrl: link || null,
      isActive: editingTheme?.isActive ?? true,
      displayOrder: editingTheme ? editingTheme.displayOrder : themes.length + 1,
    };

    if (editingTheme) {
      updateThemeMutation.mutate(
        { id: editingTheme.id, input: payload },
        {
          onSuccess: () => {
            toast.success('Travel theme updated successfully');
            setIsThemeModalOpen(false);
          },
        },
      );
      return;
    }

    createThemeMutation.mutate(payload, {
      onSuccess: () => {
        toast.success('Travel theme created successfully');
        setIsThemeModalOpen(false);
      },
    });
  };

  const handleToggleTheme = (travelTheme: AdminTheme) => {
    toggleThemeActiveMutation.mutate(
      { id: travelTheme.id, isActive: !travelTheme.isActive },
      { onSuccess: () => toast.success(`Theme ${travelTheme.isActive ? 'turned off' : 'activated'}`) },
    );
  };

  const handleOpenAddFaq = () => {
    setEditingFaq(null);
    setFaqScope('general');
    setFaqCategory('general');
    setFaqQuestion('');
    setFaqAnswer('');
    setIsFaqModalOpen(true);
  };

  const handleOpenEditFaq = (faq: AdminFaq) => {
    setEditingFaq(faq);
    setFaqScope(faq.scope);
    setFaqCategory(faq.category);
    setFaqQuestion(faq.question);
    setFaqAnswer(faq.answer);
    setIsFaqModalOpen(true);
  };

  const handleSaveFaq = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!faqQuestion.trim() || !faqAnswer.trim()) {
      toast.error('Question and answer are required');
      return;
    }

    const payload = {
      scope: faqScope,
      category: faqCategory,
      question: faqQuestion.trim(),
      answer: faqAnswer.trim(),
      isActive: editingFaq?.isActive ?? true,
      displayOrder: editingFaq ? editingFaq.displayOrder : faqs.length + 1,
    };

    if (editingFaq) {
      updateFaqMutation.mutate(
        { id: editingFaq.id, input: payload },
        {
          onSuccess: () => {
            toast.success('FAQ updated successfully');
            setIsFaqModalOpen(false);
          },
        },
      );
      return;
    }

    createFaqMutation.mutate(payload, {
      onSuccess: () => {
        toast.success('FAQ published successfully');
        setIsFaqModalOpen(false);
      },
    });
  };

  const handleToggleFaq = (faq: AdminFaq) => {
    toggleFaqActiveMutation.mutate(
      { id: faq.id, isActive: !faq.isActive },
      { onSuccess: () => toast.success(`FAQ ${faq.isActive ? 'hidden' : 'published'}`) },
    );
  };

  const handleOpenAddDestination = () => {
    setEditingDestination(null);
    setDestName('');
    setDestSlug('');
    setDestRegion('');
    setDestCountry('India');
    setDestContinent('Asia');
    setDestSummary('');
    setDestHeroUrl('');
    setDestHeroMediaId('');
    setDestIsFeatured(false);
    setDestIsVendorTerritory(false);
    setIsDestinationModalOpen(true);
  };

  const handleOpenEditDestination = (destination: AdminDestination) => {
    setEditingDestination(destination);
    setDestName(destination.name);
    setDestSlug(destination.slug);
    setDestRegion(destination.region);
    setDestCountry(destination.country);
    setDestContinent(destination.continent);
    setDestSummary(destination.summary ?? '');
    setDestHeroUrl(destination.heroImageUrl ?? '');
    setDestHeroMediaId(destination.heroMediaId ?? '');
    setDestIsFeatured(destination.isFeatured);
    setDestIsVendorTerritory(destination.isVendorTerritory);
    setIsDestinationModalOpen(true);
  };

  const handleSaveDestination = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!destName.trim() || !destRegion.trim()) {
      toast.error('Destination name and region are required.');
      return;
    }
    if (!destHeroMediaId) {
      toast.error('Please upload a hero image for this destination.');
      return;
    }

    const payload = {
      name: destName.trim(),
      slug: destSlug.trim() || undefined,
      region: destRegion.trim(),
      country: destCountry.trim() || 'India',
      continent: destContinent.trim() || 'Asia',
      summary: destSummary.trim() || null,
      heroMediaId: destHeroMediaId,
      isFeatured: destIsFeatured,
      isVendorTerritory: destIsVendorTerritory,
      isActive: editingDestination?.isActive ?? true,
      displayOrder: editingDestination ? editingDestination.displayOrder : destinations.length + 1,
    };

    if (editingDestination) {
      updateDestinationMutation.mutate(
        { id: editingDestination.id, input: payload },
        {
          onSuccess: () => {
            toast.success('Destination updated successfully');
            setIsDestinationModalOpen(false);
          },
        },
      );
      return;
    }

    createDestinationMutation.mutate(payload, {
      onSuccess: () => {
        toast.success('Destination created successfully');
        setIsDestinationModalOpen(false);
      },
    });
  };

  const handleToggleDestination = (destination: AdminDestination) => {
    toggleDestinationActiveMutation.mutate(
      { id: destination.id, isActive: !destination.isActive },
      { onSuccess: () => toast.success(`Destination ${destination.isActive ? 'turned off' : 'activated'}`) },
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const { id, type } = deleteTarget;
    const deleteByType: Record<DeleteTargetType, () => void> = {
      Offer: () => deleteOfferMutation.mutate(id, { onSuccess: () => toast.success('Offer banner removed') }),
      Video: () => deleteVideoMutation.mutate(id, { onSuccess: () => toast.success('Video removed from slider') }),
      Theme: () => deleteThemeMutation.mutate(id, { onSuccess: () => toast.success('Travel theme deleted') }),
      FAQ: () => deleteFaqMutation.mutate(id, { onSuccess: () => toast.success('FAQ deleted') }),
      Destination: () =>
        deleteDestinationMutation.mutate(id, { onSuccess: () => toast.success('Destination deleted') }),
    };
    deleteByType[type]();
    setDeleteTarget(null);
  };

  const tabs: { key: HomeTab; label: string; icon: LucideIcon; count: number }[] = [
    { key: 'offers', label: 'Discount Offers & Banners', icon: Tag, count: offers.length },
    { key: 'videos', label: 'Trending Video Slider', icon: Film, count: videos.length },
    { key: 'themes', label: 'Travel Themes', icon: Palmtree, count: themes.length },
    { key: 'faqs', label: 'Home Page FAQs', icon: HelpCircle, count: faqs.length },
    { key: 'destinations', label: 'Destinations', icon: MapPin, count: destinations.length },
  ];

  const addActions: Record<HomeTab, { label: string; onClick: () => void }> = {
    offers: { label: 'Add Discount Offer', onClick: handleOpenAddOffer },
    videos: { label: 'Add Trending Video', onClick: handleOpenAddVideo },
    themes: { label: 'Add Travel Theme', onClick: handleOpenAddTheme },
    faqs: { label: 'Add Home FAQ', onClick: handleOpenAddFaq },
    destinations: { label: 'Add Destination', onClick: handleOpenAddDestination },
  };
  const activeAddAction = addActions[activeTab];

  return (
    <div className="space-y-6">
      <div
        className={`p-5 rounded-[4px] border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${PANEL_CLASS}`}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Home Page Website Management
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Manage FAQs, promotional discount banners (photo &amp; link), trending video slider, and travel themes shown directly on the KrikoTrip home page.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={activeAddAction.onClick}
            className="flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{activeAddAction.label}</span>
          </button>
        </div>
      </div>

      <div className={`p-1.5 rounded-[4px] border flex flex-wrap items-center gap-2 ${PANEL_CLASS}`}>
        {tabs.map(({ key, label, icon: Icon, count }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-[4px] text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === key
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>
              {label} ({count})
            </span>
          </button>
        ))}
      </div>

      {activeTab === 'offers' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {isOffersLoading ? (
              <GridLoading label="Loading discount offers..." />
            ) : offers.length === 0 ? (
              <GridEmptyState
                icon={Tag}
                title="No discount offer banners yet"
                hint='Click "Add Discount Offer" to publish the first banner'
              />
            ) : (
              offers.map((offer) => (
                <div
                  key={offer.id}
                  className={`rounded-[4px] border overflow-hidden flex flex-col justify-between transition-all group ${PANEL_CLASS}`}
                >
                  <div className="relative aspect-16/9 overflow-hidden bg-slate-100 dark:bg-slate-800">
                    {offer.photoUrl && (
                      <img
                        src={offer.photoUrl}
                        alt={offer.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                  </div>

                  <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                    <div>
                      <LinkPreview href={offer.linkUrl} />
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <StatusSwitch
                        checked={offer.isActive}
                        onToggle={() => handleToggleOffer(offer)}
                        size="md"
                        label={offer.isActive ? 'Active' : 'Disabled'}
                        title="Toggle visible placement on Home page"
                      />
                      <RowActions
                        onEdit={() => handleOpenEditOffer(offer)}
                        onDelete={() => setDeleteTarget({ id: offer.id, title: offer.title, type: 'Offer' })}
                        editTitle="Edit photo or link"
                        deleteTitle="Delete offer banner"
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'videos' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {isVideosLoading ? (
              <GridLoading label="Loading trending videos..." />
            ) : videos.length === 0 ? (
              <GridEmptyState
                icon={Film}
                title="No trending videos in the slider yet"
                hint='Click "Add Trending Video" to add the first video'
              />
            ) : (
              videos.map((video) => (
                <div
                  key={video.id}
                  className={`rounded-[4px] border overflow-hidden flex flex-col justify-between transition-all group ${PANEL_CLASS}`}
                >
                  <div className="relative aspect-16/10 overflow-hidden bg-slate-950">
                    {video.thumbnailUrl && (
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90"
                      />
                    )}
                    {video.destinationName && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-[4px] bg-slate-900/80 backdrop-blur-xs text-white text-[11px] font-semibold border border-white/20">
                        {video.destinationName}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setPreviewVideoUrl(video.videoUrl)}
                      disabled={!video.videoUrl}
                      className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-blue-600/90 text-white flex items-center justify-center hover:scale-110 transition-transform shadow-lg cursor-pointer disabled:cursor-not-allowed"
                      title="Watch video preview"
                    >
                      <Play className="w-5 h-5 ml-0.5 fill-white" />
                    </button>

                    {video.durationSeconds !== null && video.durationSeconds > 0 && (
                      <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-[4px] bg-black/75 text-white text-[10px] font-mono">
                        {formatDuration(video.durationSeconds)}
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <h4 className="font-semibold text-sm text-slate-900 dark:text-white line-clamp-2">
                        {video.title}
                      </h4>
                      {video.videoUrl && (
                        <p className="text-[11px] text-slate-400 font-mono truncate">{video.videoUrl}</p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <StatusSwitch
                        checked={video.isActive}
                        onToggle={() => handleToggleVideo(video)}
                        size="md"
                        label={video.isActive ? 'In Slider' : 'Hidden'}
                      />
                      <RowActions
                        onEdit={() => handleOpenEditVideo(video)}
                        onDelete={() => setDeleteTarget({ id: video.id, title: video.title, type: 'Video' })}
                        editTitle="Edit video slider details"
                        deleteTitle="Remove video from slider"
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'themes' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {isThemesLoading ? (
              <GridLoading label="Loading travel themes..." />
            ) : themes.length === 0 ? (
              <GridEmptyState
                icon={Palmtree}
                title="No travel themes yet"
                hint='Click "Add Travel Theme" to create the first theme'
              />
            ) : (
              themes.map((travelTheme) => (
                <PhotoTileCard
                  key={travelTheme.id}
                  photoUrl={travelTheme.photoUrl}
                  name={travelTheme.name}
                  link={travelTheme.effectiveLinkUrl}
                  isActive={travelTheme.isActive}
                  onToggle={() => handleToggleTheme(travelTheme)}
                  onEdit={() => handleOpenEditTheme(travelTheme)}
                  onDelete={() => setDeleteTarget({ id: travelTheme.id, title: travelTheme.name, type: 'Theme' })}
                  editTitle="Edit photo, name & link"
                  deleteTitle="Delete theme"
                />
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'faqs' && (
        <div className={`rounded-[4px] border overflow-hidden shadow-xs ${PANEL_CLASS}`}>
          <div className="p-3.5 sm:p-4 border-b flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs bg-slate-50 border-slate-200 dark:bg-slate-900/90 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search questions or answers..."
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                  className={`w-full pl-9 pr-3 py-2 font-medium focus:border-blue-600 dark:focus:border-blue-500 ${TOOLBAR_CONTROL_CLASS}`}
                />
              </div>

              <select
                value={faqCategoryFilter}
                onChange={(e) => setFaqCategoryFilter(findFaqCategory(e.target.value) ?? 'all')}
                className={`py-2 px-3 font-semibold cursor-pointer shrink-0 ${TOOLBAR_CONTROL_CLASS}`}
              >
                <option value="all">All Categories ({faqs.length})</option>
                {FAQ_CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.filterLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2 text-xs text-slate-500 font-medium">
              <span>• {filteredFaqs.length} FAQs</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs font-semibold uppercase tracking-wider border-b bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-3.5 font-semibold whitespace-nowrap w-12 text-center">SL.</th>
                  <th className="py-3 px-3.5 font-semibold whitespace-nowrap w-44">Category</th>
                  <th className="py-3 px-3.5 font-semibold">Question &amp; Detailed Answer</th>
                  <th className="py-3 px-3.5 font-semibold whitespace-nowrap text-center w-28">Status</th>
                  <th className="py-3 px-3.5 font-semibold whitespace-nowrap text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {isFaqsLoading || filteredFaqs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-xs text-slate-400">
                      {isFaqsLoading
                        ? 'Loading frequently asked questions...'
                        : 'No frequently asked questions found matching your criteria.'}
                    </td>
                  </tr>
                ) : (
                  filteredFaqs.map((faq, index) => (
                    <tr key={faq.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="py-3.5 px-3.5 text-xs text-slate-400 font-semibold text-center align-top whitespace-nowrap">
                        #{index + 1}
                      </td>

                      <td className="py-3.5 px-3.5 align-top whitespace-nowrap">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {faqCategoryLabel(faq.category)}
                        </span>
                        <span className="block mt-0.5 text-[11px] text-slate-400">{faqScopeLabel(faq.scope)}</span>
                      </td>

                      <td className="py-3.5 px-3.5 align-top">
                        <div className="space-y-1.5 max-w-2xl">
                          <p className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white leading-snug">
                            {faq.question}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                            {faq.answer}
                          </p>
                        </div>
                      </td>

                      <td className="py-3.5 px-3.5 align-top text-center whitespace-nowrap">
                        <StatusSwitch
                          checked={faq.isActive}
                          onToggle={() => handleToggleFaq(faq)}
                          size="sm"
                          variant="table"
                          label={faq.isActive ? 'Published' : 'Hidden'}
                          title="Toggle published visibility on Home page"
                        />
                      </td>

                      <td className="py-3.5 px-3.5 align-top text-right whitespace-nowrap">
                        <RowActions
                          onEdit={() => handleOpenEditFaq(faq)}
                          onDelete={() => setDeleteTarget({ id: faq.id, title: faq.question, type: 'FAQ' })}
                          editTitle="Edit FAQ"
                          deleteTitle="Delete FAQ"
                          className="inline-flex items-center gap-1"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'destinations' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {isDestinationsLoading ? (
              <GridLoading label="Loading destinations..." />
            ) : destinations.length === 0 ? (
              <GridEmptyState
                icon={MapPin}
                title="No destinations yet"
                hint='Click "Add Destination" to create the first destination'
              />
            ) : (
              destinations.map((destination) => (
                <PhotoTileCard
                  key={destination.id}
                  photoUrl={destination.heroImageUrl}
                  name={destination.name}
                  link={destinationToursPath(destination.slug)}
                  isActive={destination.isActive}
                  onToggle={() => handleToggleDestination(destination)}
                  onEdit={() => handleOpenEditDestination(destination)}
                  onDelete={() =>
                    setDeleteTarget({ id: destination.id, title: destination.name, type: 'Destination' })
                  }
                  editTitle="Edit destination"
                  deleteTitle="Delete destination"
                />
              ))
            )}
          </div>
        </div>
      )}

      {isOfferModalOpen && (
        <HomeModal
          icon={Tag}
          title={editingOffer ? 'Edit Discount Offer Banner' : 'Add New Discount Offer Banner'}
          submitLabel={editingOffer ? 'Save Changes' : 'Publish Offer Banner'}
          isSubmitting={createOfferMutation.isPending || updateOfferMutation.isPending}
          onClose={() => setIsOfferModalOpen(false)}
          onSubmit={handleSaveOffer}
        >
          <ImageUploadField
            label="Banner Image *"
            value={offerPhoto}
            onChange={(url, mediaId) => {
              setOfferPhoto(url);
              setOfferPhotoMediaId(mediaId ?? '');
            }}
            aspectRatio="16/9"
            placeholder="Choose Banner Image or Drag & Drop"
          />

          <div>
            <label className={FIELD_LABEL_CLASS}>Target Destination Link (URL) *</label>
            <input
              type="text"
              required
              placeholder="/tour-packages?destination=kashmir or https://..."
              value={offerLink}
              onChange={(e) => setOfferLink(e.target.value)}
              className={LINK_INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={FIELD_LABEL_CLASS}>Offer Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Kashmir Summer Sale"
                value={offerTitle}
                onChange={(e) => setOfferTitle(e.target.value)}
                className={`${FIELD_INPUT_CLASS} font-semibold`}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Badge Label</label>
              <input
                type="text"
                placeholder="e.g. FLAT 25% OFF"
                value={offerBadgeLabel}
                onChange={(e) => setOfferBadgeLabel(e.target.value)}
                className={`${FIELD_INPUT_CLASS} font-semibold`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={FIELD_LABEL_CLASS}>Valid From</label>
              <input
                type="date"
                value={offerValidFrom}
                onChange={(e) => setOfferValidFrom(e.target.value)}
                className={`${FIELD_INPUT_CLASS} font-medium`}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Valid Until</label>
              <input
                type="date"
                value={offerValidUntil}
                onChange={(e) => setOfferValidUntil(e.target.value)}
                className={`${FIELD_INPUT_CLASS} font-medium`}
              />
            </div>
          </div>
        </HomeModal>
      )}

      {isVideoModalOpen && (
        <HomeModal
          icon={Film}
          title={editingVideo ? 'Edit Trending Video' : 'Add Video to Slider'}
          submitLabel={editingVideo ? 'Save Video' : 'Add to Slider'}
          isSubmitting={createVideoMutation.isPending || updateVideoMutation.isPending}
          onClose={() => setIsVideoModalOpen(false)}
          onSubmit={handleSaveVideo}
        >
          <div>
            <label className={FIELD_LABEL_CLASS}>Video Title / Caption *</label>
            <input
              type="text"
              required
              placeholder="e.g. Sunset Shikara Ride on Dal Lake"
              value={videoTitle}
              onChange={(e) => setVideoTitle(e.target.value)}
              className={`${FIELD_INPUT_CLASS} font-semibold`}
            />
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>Destination Territory</label>
            <select
              value={videoDestinationId}
              onChange={(e) => setVideoDestinationId(e.target.value)}
              className="w-full p-2 text-xs sm:text-sm rounded-[4px] border outline-none font-medium bg-slate-50 border-slate-200 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            >
              <option value="">No specific destination</option>
              {destinations.map((destination) => (
                <option key={destination.id} value={destination.id}>
                  {destination.name}
                </option>
              ))}
            </select>
          </div>

          <ImageUploadField
            label="Video Thumbnail Photo *"
            value={videoThumb}
            onChange={(url, mediaId) => {
              setVideoThumb(url);
              setVideoThumbMediaId(mediaId ?? '');
            }}
            aspectRatio="16/9"
            placeholder="Choose Video Thumbnail or Drag & Drop"
          />

          <div>
            <label className={FIELD_LABEL_CLASS}>Video File URL (MP4 / Web Video Stream) *</label>
            <input
              type="url"
              required
              placeholder="https://...video.mp4"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              className={LINK_INPUT_CLASS}
            />
          </div>
        </HomeModal>
      )}

      {isThemeModalOpen && (
        <HomeModal
          icon={Palmtree}
          title={editingTheme ? 'Edit Travel Theme' : 'Add New Travel Theme'}
          submitLabel={editingTheme ? 'Save Theme' : 'Create Travel Theme'}
          isSubmitting={createThemeMutation.isPending || updateThemeMutation.isPending}
          onClose={() => setIsThemeModalOpen(false)}
          onSubmit={handleSaveTheme}
        >
          <div>
            <label className={FIELD_LABEL_CLASS}>Theme Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Honeymoon & Romantic Getaways"
              value={themeName}
              onChange={(e) => setThemeName(e.target.value)}
              className={`${FIELD_INPUT_CLASS} font-semibold`}
            />
          </div>

          <ImageUploadField
            label="Theme Photo *"
            value={themePhoto}
            onChange={(url, mediaId) => {
              setThemePhoto(url);
              setThemePhotoMediaId(mediaId ?? '');
            }}
            aspectRatio="16/9"
            placeholder="Choose Theme Photo or Drag & Drop"
          />

          <div>
            <label className={FIELD_LABEL_CLASS}>Target Destination URL Link</label>
            <input
              type="text"
              placeholder="/tour-packages?theme=honeymoon or https://..."
              value={themeLink}
              onChange={(e) => setThemeLink(e.target.value)}
              className={LINK_INPUT_CLASS}
            />
          </div>
        </HomeModal>
      )}

      {isFaqModalOpen && (
        <HomeModal
          icon={HelpCircle}
          title={editingFaq ? 'Edit Home Page FAQ' : 'Add New Home Page FAQ'}
          submitLabel={editingFaq ? 'Save Changes' : 'Publish FAQ'}
          isSubmitting={createFaqMutation.isPending || updateFaqMutation.isPending}
          onClose={() => setIsFaqModalOpen(false)}
          onSubmit={handleSaveFaq}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={FIELD_LABEL_CLASS}>FAQ Category</label>
              <select
                value={faqCategory}
                onChange={(e) => setFaqCategory(findFaqCategory(e.target.value) ?? 'general')}
                className={`${FIELD_INPUT_CLASS} font-semibold`}
              >
                {FAQ_CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Show On Page</label>
              <select
                value={faqScope}
                onChange={(e) => setFaqScope(findFaqScope(e.target.value) ?? 'general')}
                className={`${FIELD_INPUT_CLASS} font-semibold`}
              >
                {FAQ_SCOPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>Question *</label>
            <input
              type="text"
              required
              placeholder="e.g. How does customized package booking work?"
              value={faqQuestion}
              onChange={(e) => setFaqQuestion(e.target.value)}
              className={`${FIELD_INPUT_CLASS} font-semibold`}
            />
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>Answer *</label>
            <textarea
              rows={4}
              required
              placeholder="Clear and detailed answer for travelers..."
              value={faqAnswer}
              onChange={(e) => setFaqAnswer(e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
          </div>
        </HomeModal>
      )}

      {isDestinationModalOpen && (
        <HomeModal
          icon={MapPin}
          title={editingDestination ? 'Edit Destination' : 'Add New Destination'}
          submitLabel={editingDestination ? 'Save Destination' : 'Create Destination'}
          isSubmitting={createDestinationMutation.isPending || updateDestinationMutation.isPending}
          onClose={() => setIsDestinationModalOpen(false)}
          onSubmit={handleSaveDestination}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={FIELD_LABEL_CLASS}>Destination Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Kashmir Valley"
                value={destName}
                onChange={(e) => setDestName(e.target.value)}
                className={`${FIELD_INPUT_CLASS} font-semibold`}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Slug</label>
              <input
                type="text"
                placeholder="Auto-generated"
                value={destSlug}
                onChange={(e) => setDestSlug(e.target.value)}
                className={`${FIELD_INPUT_CLASS} font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={FIELD_LABEL_CLASS}>Region (State/UT) *</label>
              <input
                type="text"
                required
                placeholder="e.g. Sikkim"
                value={destRegion}
                onChange={(e) => setDestRegion(e.target.value)}
                className={`${FIELD_INPUT_CLASS} font-semibold`}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Country</label>
              <input
                type="text"
                value={destCountry}
                onChange={(e) => setDestCountry(e.target.value)}
                className={`${FIELD_INPUT_CLASS} font-medium`}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Continent</label>
              <input
                type="text"
                value={destContinent}
                onChange={(e) => setDestContinent(e.target.value)}
                className={`${FIELD_INPUT_CLASS} font-medium`}
              />
            </div>
          </div>

          <ImageUploadField
            label="Destination Photo *"
            value={destHeroUrl}
            onChange={(url, mediaId) => {
              setDestHeroUrl(url);
              setDestHeroMediaId(mediaId ?? '');
            }}
            aspectRatio="4/3"
            placeholder="Choose Destination Photo or Drag & Drop"
          />

          <div>
            <label className={FIELD_LABEL_CLASS}>Destination Summary / Tagline</label>
            <textarea
              rows={2}
              placeholder="Brief highlight of the destination..."
              value={destSummary}
              onChange={(e) => setDestSummary(e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <StatusSwitch
              checked={destIsFeatured}
              onToggle={() => setDestIsFeatured((current) => !current)}
              size="sm"
              label="Featured Destination (Home Page Carousel)"
            />
            <StatusSwitch
              checked={destIsVendorTerritory}
              onToggle={() => setDestIsVendorTerritory((current) => !current)}
              size="sm"
              label="Vendor Partner Territory"
            />
          </div>
        </HomeModal>
      )}

      {previewVideoUrl && (
        <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-black rounded-[4px] overflow-hidden relative shadow-2xl">
            <button
              type="button"
              onClick={() => setPreviewVideoUrl(null)}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <video src={previewVideoUrl} controls autoPlay className="w-full h-auto aspect-16/9 object-contain bg-black" />
          </div>
        </div>
      )}

      {deleteTarget && (
        <DeleteConfirmModal
          isOpen={true}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
          itemName={deleteTarget.title}
          itemType={deleteTarget.type}
          warningMessage="This content item will be permanently removed from the live KrikoTrip home page."
        />
      )}
    </div>
  );
};
