import React, { useState } from 'react';
import {
  X,
  MapPin,
  Calendar,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  HelpCircle,
  FileText,
  Building,
  Car,
  Utensils,
  Compass,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Check,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import type { GalleryImage, ItineraryDay, TourFaq } from '../../types';
import { useTheme } from '../../context/use-theme';
import { ImageUploadField } from '../common/ImageUploadField';
import { ImageGalleryField } from '../common/ImageGalleryField';
import { TripFactsFields } from './TripFactsFields';
import { EMPTY_TRIP_FACTS, toTripFactsForm, toTripFactsPayload, type TripFactsForm } from './trip-facts';
import { useDestinationsQuery } from '../../api/destinations';
import { useThemesQuery } from '../../api/themes';
import {
  useAdminPackageQuery,
  useCreatePackageMutation,
  useUpdatePackageMutation,
  type AdminPackageDetail,
  type CreatePackageInput,
  type ItineraryDayItem,
  type PackageFaqItem,
  type TravelType,
  type PackageCategory,
  type PackageStatus,
} from '../../api/packages';

type EditorTab = 'basic' | 'about' | 'itinerary' | 'includes' | 'faqs';

interface SelectOption<T extends string> {
  value: T;
  label: string;
}

const CATEGORY_OPTIONS: readonly SelectOption<PackageCategory>[] = [
  { value: 'honeymoon', label: 'Honeymoon Romantic' },
  { value: 'luxury', label: 'Luxury Premium' },
  { value: 'adventure', label: 'Adventure & Scuba' },
  { value: 'cultural', label: 'Cultural Heritage' },
  { value: 'family', label: 'Family Vacation' },
];

const TRAVEL_TYPE_OPTIONS: readonly SelectOption<TravelType>[] = [
  { value: 'couple', label: 'Couple' },
  { value: 'family', label: 'Family' },
  { value: 'honeymoon', label: 'Honeymoon' },
  { value: 'leisure', label: 'Leisure' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'group', label: 'Group' },
];

const STATUS_OPTIONS: readonly SelectOption<PackageStatus>[] = [
  { value: 'published', label: 'Published (Live in catalog)' },
  { value: 'draft', label: 'Draft (Hidden)' },
  { value: 'archived', label: 'Archived' },
];

const pickOption = <T extends string>(options: readonly SelectOption<T>[], value: string, fallback: T): T =>
  options.find((option) => option.value === value)?.value ?? fallback;

type DayDetailKey = 'transport' | 'activities' | 'meals' | 'accommodation';

const DAY_DETAIL_FIELDS: readonly {
  key: DayDetailKey;
  label: string;
  Icon: LucideIcon;
  placeholder: string;
}[] = [
  { key: 'transport', label: 'Transport', Icon: Car, placeholder: 'Car, Flight, Boat' },
  {
    key: 'activities',
    label: 'Activities',
    Icon: CheckCircle2,
    placeholder: 'Airport Pick-up, Cellular Jail, Sound & Light Show',
  },
  { key: 'meals', label: 'Meals', Icon: Utensils, placeholder: 'Dinner Included / Breakfast & Dinner' },
  {
    key: 'accommodation',
    label: 'Accommodation',
    Icon: Building,
    placeholder: 'Peerless Sarovar Portico, Port Blair',
  },
];

const LABEL_CLASS = 'block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5';
const SECTION_CLASS = 'space-y-4 pt-5 border-t border-slate-100 dark:border-slate-800';

const fieldTone = (theme: string) =>
  theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900';

const focusFieldTone = (theme: string) =>
  theme === 'dark'
    ? 'bg-slate-800 border-slate-700 text-white focus:border-blue-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600';

interface TourFormState {
  title: string;
  slug: string;
  subtitle: string;
  destinationId: string;
  locationLabel: string;
  category: PackageCategory;
  travelType: TravelType;
  duration: string;
  price: number;
  originalPrice: number;
  seatsAvailable: number;
  featuredImage: string;
  coverMediaId: string | null;
  gallery: GalleryImage[];
  status: PackageStatus;
  isFeatured: boolean;
  featuredRank: number;
  badgeLabel: string;
  themeIds: string[];
  description: string;
  overview: string;
  highlights: string[];
  hotelName: string;
  hotelStars: number;
  hotelRoom: string;
  hotelAmenities: string[];
  tripFacts: TripFactsForm;
  seoTitle: string;
  metaDescription: string;
  itinerary: ItineraryDay[];
  inclusions: string[];
  exclusions: string[];
  faqs: TourFaq[];
}

const NEW_TOUR_FORM: TourFormState = {
  title: '',
  slug: '',
  subtitle: '',
  destinationId: '',
  locationLabel: '',
  category: 'luxury',
  travelType: 'couple',
  duration: '',
  price: 0,
  originalPrice: 0,
  seatsAvailable: 10,
  featuredImage: '',
  coverMediaId: null,
  gallery: [],
  status: 'published',
  isFeatured: false,
  featuredRank: 1,
  badgeLabel: '',
  themeIds: [],
  description: '',
  overview: '',
  highlights: [],
  hotelName: '',
  hotelStars: 4,
  hotelRoom: '',
  hotelAmenities: [],
  tripFacts: EMPTY_TRIP_FACTS,
  seoTitle: '',
  metaDescription: '',
  itinerary: [],
  inclusions: [],
  exclusions: [],
  faqs: [],
};

const sortByOrder = (media: { id: string; url: string; sortOrder: number }[]): GalleryImage[] =>
  [...media].sort((a, b) => a.sortOrder - b.sortOrder).map(({ id, url }) => ({ id, url }));

const toItineraryDay = (day: ItineraryDayItem): ItineraryDay => ({
  dayNumber: day.dayNumber,
  title: day.title,
  description: day.description,
  transport: day.transport || '',
  activities: day.activities?.join(', ') ?? '',
  meals: day.meals || '',
  accommodation: day.stay || '',
  photos: sortByOrder(day.media ?? []),
});

const toTourFaq = (faq: PackageFaqItem, index: number): TourFaq => ({
  id: faq.id || `faq-${index}`,
  question: faq.question,
  answer: faq.answer,
});

const toTourForm = (detail: AdminPackageDetail | undefined): TourFormState =>
  detail
    ? {
        title: detail.title,
        slug: detail.slug,
        subtitle: detail.subtitle || '',
        destinationId: detail.destination.id,
        locationLabel: detail.locationLabel,
        category: detail.category,
        travelType: detail.travelType,
        duration: `${detail.days} Days / ${detail.nights} Nights`,
        price: Math.round(detail.pricePaise / 100),
        originalPrice: detail.originalPricePaise ? Math.round(detail.originalPricePaise / 100) : 0,
        seatsAvailable: detail.seatsAvailable ?? 10,
        featuredImage: detail.coverImageUrl || '',
        coverMediaId: detail.coverMediaId,
        gallery: sortByOrder(detail.gallery),
        status: detail.status,
        isFeatured: detail.isFeatured,
        featuredRank: detail.featuredRank || 1,
        badgeLabel: detail.badgeLabel || '',
        themeIds: detail.themeIds,
        description: detail.shortDescription,
        overview: detail.overview,
        highlights: detail.highlights,
        hotelName: detail.hotel.name || '',
        hotelStars: detail.hotel.stars || 4,
        hotelRoom: detail.hotel.room || '',
        hotelAmenities: detail.hotel.amenities || [],
        tripFacts: detail.tripFacts ? toTripFactsForm(detail.tripFacts) : EMPTY_TRIP_FACTS,
        seoTitle: detail.seo.title || '',
        metaDescription: detail.seo.metaDescription || '',
        itinerary: detail.itinerary.map(toItineraryDay),
        inclusions: detail.inclusions,
        exclusions: detail.exclusions,
        faqs: detail.faqs.map(toTourFaq),
      }
    : NEW_TOUR_FORM;

interface PackageFormCheck {
  title: string;
  hasDestination: boolean;
  days: number;
  nights: number;
  price: number;
  originalPrice: number;
  description: string;
  overview: string;
  hasCover: boolean;
  itinerary: ItineraryDay[];
  faqs: TourFaq[];
}

const findPackageFormError = (form: PackageFormCheck): string | null => {
  if (!form.title.trim()) return 'Package title is required.';
  if (!form.hasDestination) return 'Please select a destination.';
  if (form.days < 1 || form.days > 60) return 'Enter a duration such as "5 Days / 4 Nights" (1 to 60 days).';
  if (form.nights > form.days) return 'Nights cannot be more than days.';
  if (!(form.price > 0)) return 'Enter a selling price greater than zero.';
  if (form.originalPrice > 0 && form.originalPrice <= form.price) {
    return 'Original price must be higher than the selling price (or leave it empty).';
  }
  if (!form.overview.trim()) return 'About tour description is required (About tab).';
  if (!form.description.trim()) return 'Short description is required (About tab).';
  if (!form.hasCover) return 'Please upload a cover image.';
  const incompleteDay = form.itinerary.find((day) => !day.title.trim() || !day.description.trim());
  if (incompleteDay) return `Day ${incompleteDay.dayNumber} needs a title and a description.`;
  const incompleteFaq = form.faqs.findIndex((faq) => !faq.question.trim() || !faq.answer.trim());
  if (incompleteFaq >= 0) return `FAQ ${incompleteFaq + 1} needs both a question and an answer.`;
  return null;
};

const parseDuration = (duration: string) => {
  const days = Number(duration.match(/(\d+)\s*Days?/i)?.[1] ?? 0);
  const nightsMatch = duration.match(/(\d+)\s*Nights?/i)?.[1];
  const nights = nightsMatch ? Number(nightsMatch) : Math.max(0, days - 1);
  return { days, nights };
};

const useListDraft = (items: string[], onChange: (items: string[]) => void) => {
  const [draft, setDraft] = useState('');

  const add = () => {
    const value = draft.trim();
    if (!value) return;
    onChange([...items, value]);
    setDraft('');
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
    }
  };

  return { draft, setDraft, add, onKeyDown };
};

interface TextListEditorProps {
  items: string[];
  onChange: (items: string[]) => void;
  icon: React.ReactNode;
  placeholder: string;
  addLabel: string;
}

const TextListEditor: React.FC<TextListEditorProps> = ({ items, onChange, icon, placeholder, addLabel }) => {
  const { theme } = useTheme();
  const { draft, setDraft, add, onKeyDown } = useListDraft(items, onChange);

  return (
    <>
      <div className="space-y-2 mb-3">
        {items.map((item, idx) => (
          <div
            key={idx}
            className={`flex items-center justify-between p-2.5 rounded-[4px] border text-xs sm:text-sm font-medium ${
              theme === 'dark' ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {icon}
              <span>{item}</span>
            </div>
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              className="text-slate-400 hover:text-rose-600 p-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className={`flex-1 p-2 text-xs sm:text-sm rounded-[4px] border outline-none ${fieldTone(theme)}`}
        />
        <button
          type="button"
          onClick={add}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-[4px] flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{addLabel}</span>
        </button>
      </div>
    </>
  );
};

const INCLUSION_TONES = {
  include: {
    title: "What's Included (Inclusions)",
    headerIcon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
    itemIcon: <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />,
    itemTone: 'bg-emerald-50/50 border-emerald-100',
    placeholder: 'e.g. Daily buffet breakfast & dinner...',
    buttonTone: 'bg-emerald-600 hover:bg-emerald-700',
  },
  exclude: {
    title: "What's Excluded (Exclusions)",
    headerIcon: <XCircle className="w-5 h-5 text-rose-500" />,
    itemIcon: <X className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />,
    itemTone: 'bg-rose-50/50 border-rose-100',
    placeholder: 'e.g. Domestic flights to destination...',
    buttonTone: 'bg-rose-600 hover:bg-rose-700',
  },
} as const;

interface InclusionListCardProps {
  kind: keyof typeof INCLUSION_TONES;
  items: string[];
  onChange: (items: string[]) => void;
}

const InclusionListCard: React.FC<InclusionListCardProps> = ({ kind, items, onChange }) => {
  const { theme } = useTheme();
  const tone = INCLUSION_TONES[kind];
  const { draft, setDraft, add, onKeyDown } = useListDraft(items, onChange);

  return (
    <div
      className={`p-4 rounded-[4px] border space-y-3 ${
        theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}
    >
      <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
        {tone.headerIcon}
        <h4 className="font-semibold text-sm text-slate-900 dark:text-white">{tone.title}</h4>
      </div>

      <div className="space-y-2 max-h-72 overflow-y-auto">
        {items.map((item, idx) => (
          <div
            key={idx}
            className={`flex items-start justify-between gap-2 p-2 rounded-[4px] border text-xs ${
              theme === 'dark' ? 'bg-slate-800/60 border-slate-700' : tone.itemTone
            }`}
          >
            <div className="flex items-start gap-2">
              {tone.itemIcon}
              <span className="text-slate-800 dark:text-slate-200 font-medium">{item}</span>
            </div>
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              className="text-slate-400 hover:text-rose-600 p-0.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex gap-2 pt-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={tone.placeholder}
          className={`flex-1 p-2 text-xs rounded-[4px] border outline-none ${fieldTone(theme)}`}
        />
        <button
          type="button"
          onClick={add}
          className={`px-3 py-2 ${tone.buttonTone} text-white text-xs font-semibold rounded-[4px] shrink-0`}
        >
          Add
        </button>
      </div>
    </div>
  );
};

interface TourPackageEditorFormProps {
  onClose: () => void;
  packageId: string | null;
  packageDetail: AdminPackageDetail | undefined;
}

const TourPackageEditorForm: React.FC<TourPackageEditorFormProps> = ({ onClose, packageId, packageDetail }) => {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<EditorTab>('basic');

  const { data: destinationsData } = useDestinationsQuery();
  const { data: themesData } = useThemesQuery();
  const destinations = destinationsData ?? [];

  const createMutation = useCreatePackageMutation();
  const updateMutation = useUpdatePackageMutation();

  const [initialForm] = useState(() => toTourForm(packageDetail));
  const [form, setForm] = useState(initialForm);

  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({ 1: true });
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');
  const [expandedFaqs, setExpandedFaqs] = useState<Record<string, boolean>>({});

  const isEditing = packageId !== null;
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const destinationId = form.destinationId || destinations[0]?.id || '';
  const selectedDestination = destinations.find((dest) => dest.id === destinationId);

  const inputClass = `w-full p-2.5 text-sm rounded-[4px] border outline-none ${fieldTone(theme)}`;
  const selectClass = `w-full p-2.5 text-sm rounded-[4px] border outline-none font-semibold cursor-pointer ${fieldTone(theme)}`;
  const priceInputClass = `w-full pl-8 pr-3 py-2.5 text-sm rounded-[4px] border outline-none font-semibold ${fieldTone(theme)}`;
  const descriptionClass = `w-full p-3 text-sm rounded-[4px] border outline-none leading-relaxed ${focusFieldTone(theme)}`;
  const compactFieldClass = `w-full p-2 text-xs sm:text-sm rounded-[4px] border outline-none ${fieldTone(theme)}`;

  const updateForm = (patch: Partial<TourFormState>) => setForm((prev) => ({ ...prev, ...patch }));

  const updateDay = (idx: number, patch: Partial<ItineraryDay>) =>
    setForm((prev) => ({
      ...prev,
      itinerary: prev.itinerary.map((day, i) => (i === idx ? { ...day, ...patch } : day)),
    }));

  const toggleDayExpand = (dayNum: number) => {
    setExpandedDays((prev) => ({ ...prev, [dayNum]: !prev[dayNum] }));
  };

  const handleAddDay = () => {
    const nextDayNum = form.itinerary.length + 1;
    const newDay: ItineraryDay = {
      dayNumber: nextDayNum,
      title: '',
      description: '',
      transport: '',
      activities: '',
      meals: '',
      accommodation: '',
      photos: [],
    };
    updateForm({ itinerary: [...form.itinerary, newDay] });
    setExpandedDays((prev) => ({ ...prev, [nextDayNum]: true }));
  };

  const handleRemoveDay = (dayNum: number) => {
    updateForm({
      itinerary: form.itinerary
        .filter((d) => d.dayNumber !== dayNum)
        .map((d, i) => ({ ...d, dayNumber: i + 1 })),
    });
  };

  const handleAddFaq = () => {
    if (!newFaqQuestion.trim() || !newFaqAnswer.trim()) return;
    const newFaq: TourFaq = {
      id: `faq-${Date.now()}`,
      question: newFaqQuestion.trim(),
      answer: newFaqAnswer.trim(),
    };
    updateForm({ faqs: [...form.faqs, newFaq] });
    setNewFaqQuestion('');
    setNewFaqAnswer('');
    setExpandedFaqs((prev) => ({ ...prev, [newFaq.id]: true }));
  };

  const handleRemoveFaq = (id: string) => {
    updateForm({ faqs: form.faqs.filter((f) => f.id !== id) });
  };

  const toggleTheme = (themeId: string) => {
    updateForm({
      themeIds: form.themeIds.includes(themeId)
        ? form.themeIds.filter((id) => id !== themeId)
        : [...form.themeIds, themeId],
    });
  };

  const handleSaveAll = () => {
    const { days, nights } = parseDuration(form.duration);
    const price = Number(form.price);
    const originalPrice = Number(form.originalPrice) || 0;

    const validationError = findPackageFormError({
      title: form.title,
      hasDestination: Boolean(selectedDestination),
      days,
      nights,
      price,
      originalPrice,
      description: form.description,
      overview: form.overview,
      hasCover: Boolean(form.coverMediaId),
      itinerary: form.itinerary,
      faqs: form.faqs,
    });
    if (validationError || !selectedDestination) {
      toast.error(validationError ?? 'Please select a destination.');
      return;
    }

    const payload: CreatePackageInput = {
      title: form.title.trim(),
      slug: form.slug.trim() || undefined,
      subtitle: form.subtitle.trim() || undefined,
      destinationId: selectedDestination.id,
      locationLabel: form.locationLabel.trim() || `${selectedDestination.name}, ${selectedDestination.country}`,
      country: selectedDestination.country || undefined,
      days,
      nights,
      travelType: form.travelType,
      category: form.category,
      pricePaise: Math.round(price * 100),
      originalPricePaise: originalPrice ? Math.round(originalPrice * 100) : null,
      seatsAvailable: Number(form.seatsAvailable) || 10,
      status: form.status,
      isFeatured: form.isFeatured,
      featuredRank: form.isFeatured ? Number(form.featuredRank) : null,
      badgeLabel: form.badgeLabel.trim() || null,
      shortDescription: form.description.trim(),
      overview: form.overview.trim(),
      highlights: form.highlights.filter(Boolean),
      inclusions: form.inclusions.filter(Boolean),
      exclusions: form.exclusions.filter(Boolean),
      hotelName: form.hotelName.trim() || null,
      hotelStars: Number(form.hotelStars) || null,
      hotelRoom: form.hotelRoom.trim() || null,
      hotelAmenities: form.hotelAmenities.filter(Boolean),
      tripFacts: toTripFactsPayload(form.tripFacts),
      coverMediaId: form.coverMediaId,
      galleryMediaIds: form.gallery.map((image) => image.id),
      themeIds: form.themeIds,
      itinerary: form.itinerary.map((d) => ({
        dayNumber: d.dayNumber,
        title: d.title,
        description: d.description,
        transport: d.transport || null,
        meals: d.meals || null,
        stay: d.accommodation || null,
        activities: d.activities
          ? d.activities.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        mediaIds: (d.photos ?? []).map((photo) => photo.id),
      })),
      faqs: form.faqs.map((f, idx) => ({
        question: f.question,
        answer: f.answer,
        sortOrder: idx + 1,
      })),
      seoTitle: form.seoTitle.trim() || null,
      metaDescription: form.metaDescription.trim() || null,
    };

    const handleSaved = (message: string) => () => {
      toast.success(message);
      onClose();
    };

    if (packageId) {
      updateMutation.mutate(
        { id: packageId, input: payload },
        { onSuccess: handleSaved('Tour package updated successfully') },
      );
    } else {
      createMutation.mutate(payload, { onSuccess: handleSaved('Tour package created successfully') });
    }
  };

  const tabs: { key: EditorTab; label: string; icon: React.ReactNode }[] = [
    { key: 'basic', label: 'Destination & Details', icon: <MapPin className="w-3.5 h-3.5" /> },
    { key: 'about', label: 'About Tour & Highlights', icon: <FileText className="w-3.5 h-3.5" /> },
    {
      key: 'itinerary',
      label: `Day-by-Day Itinerary (${form.itinerary.length} Days)`,
      icon: <Calendar className="w-3.5 h-3.5" />,
    },
    { key: 'includes', label: 'Includes & Excludes', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
    { key: 'faqs', label: `Tour FAQs (${form.faqs.length})`, icon: <HelpCircle className="w-3.5 h-3.5" /> },
  ];

  const saveLabel = (editLabel: string) => {
    if (isSaving) return 'Saving...';
    return isEditing ? editLabel : 'Publish Tour Package';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs sm:text-sm flex-wrap">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Tour Packages</span>
          </button>
          <span className="text-slate-400">/</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[320px]">
            {isEditing ? initialForm.title : 'New Tour Package'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={form.status}
            onChange={(e) => updateForm({ status: pickOption(STATUS_OPTIONS, e.target.value, form.status) })}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
          >
            <option value="published">● Published</option>
            <option value="draft">○ Draft</option>
            {form.status === 'archived' && <option value="archived">○ Archived</option>}
          </select>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveAll}
            className="px-5 py-1.5 text-xs font-semibold rounded-[4px] bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{saveLabel('Save Changes')}</span>
          </button>
        </div>
      </div>

      <div
        className={`w-full rounded-[4px] border shadow-xs overflow-hidden ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div
          className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
            theme === 'dark' ? 'border-slate-800 bg-slate-900/90' : 'border-slate-200 bg-slate-50/90'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[4px] bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                {isEditing ? `Edit Package: ${initialForm.title}` : 'Add New Tour Package'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure itinerary, inclusions/exclusions, FAQs & comprehensive descriptions
              </p>
            </div>
          </div>
        </div>

        <div
          className={`flex items-center gap-1 px-4 border-b overflow-x-auto shrink-0 select-none ${
            theme === 'dark' ? 'border-slate-800 bg-slate-950/40' : 'border-slate-200 bg-slate-100/60'
          }`}
        >
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                activeTab === tab.key
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 p-5 overflow-y-auto space-y-5">
          {activeTab === 'basic' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className={LABEL_CLASS}>Tour Package Title *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => updateForm({ title: e.target.value })}
                    placeholder="e.g. Andaman Havelock Scuba & Radhanagar Sunset Cruise"
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none font-medium ${focusFieldTone(theme)}`}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Destination Territory *</label>
                  <div className="relative">
                    <select
                      value={destinationId}
                      onChange={(e) => updateForm({ destinationId: e.target.value })}
                      className={selectClass}
                    >
                      {destinations.map((dest) => (
                        <option key={dest.id} value={dest.id}>
                          {dest.name} Territory
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Tour Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      updateForm({ category: pickOption(CATEGORY_OPTIONS, e.target.value, form.category) })
                    }
                    className={selectClass}
                  >
                    {CATEGORY_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Country / Region</label>
                  <input type="text" readOnly value={selectedDestination?.country ?? ''} className={inputClass} />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Tour Duration</label>
                  <input
                    type="text"
                    value={form.duration}
                    onChange={(e) => updateForm({ duration: e.target.value })}
                    placeholder="e.g. 7 Days / 6 Nights"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Price per Guest (₹ INR)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold">₹</span>
                    <input
                      type="number"
                      value={form.price}
                      onChange={(e) => updateForm({ price: Number(e.target.value) })}
                      className={priceInputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Available Seats</label>
                  <input
                    type="number"
                    value={form.seatsAvailable}
                    onChange={(e) => updateForm({ seatsAvailable: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Publication Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => updateForm({ status: pickOption(STATUS_OPTIONS, e.target.value, form.status) })}
                    className={selectClass}
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Travel Type *</label>
                  <select
                    value={form.travelType}
                    onChange={(e) =>
                      updateForm({ travelType: pickOption(TRAVEL_TYPE_OPTIONS, e.target.value, form.travelType) })
                    }
                    className={selectClass}
                  >
                    {TRAVEL_TYPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Location Label</label>
                  <input
                    type="text"
                    value={form.locationLabel}
                    onChange={(e) => updateForm({ locationLabel: e.target.value })}
                    placeholder="e.g. Port Blair & Havelock Island, Andaman"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Original Strike Price (₹ INR)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold">₹</span>
                    <input
                      type="number"
                      value={form.originalPrice || ''}
                      onChange={(e) => updateForm({ originalPrice: Number(e.target.value) })}
                      placeholder="Optional crossed out price"
                      className={priceInputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Subtitle</label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) => updateForm({ subtitle: e.target.value })}
                    placeholder="Short catchy tag line"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Custom Slug</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => updateForm({ slug: e.target.value })}
                    placeholder="Auto-generated from title if blank"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Badge Label</label>
                  <input
                    type="text"
                    value={form.badgeLabel}
                    onChange={(e) => updateForm({ badgeLabel: e.target.value })}
                    placeholder="e.g. Bestseller, Couple Special"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Homepage Feature</label>
                  <label className={`flex items-center gap-2.5 p-2.5 text-sm rounded-[4px] border cursor-pointer ${fieldTone(theme)}`}>
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => updateForm({ isFeatured: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                    />
                    <span className="font-medium">Feature on Home & Catalog Bento Grid</span>
                  </label>
                </div>

                <div className="md:col-span-2">
                  <label className={LABEL_CLASS}>Associated Travel Themes</label>
                  <div className="flex flex-wrap gap-2">
                    {(themesData ?? []).map((travelTheme) => (
                      <button
                        key={travelTheme.id}
                        type="button"
                        onClick={() => toggleTheme(travelTheme.id)}
                        className={`px-3 py-1 rounded-[4px] text-xs font-semibold border transition-colors cursor-pointer ${
                          form.themeIds.includes(travelTheme.id)
                            ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                        }`}
                      >
                        {travelTheme.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <ImageUploadField
                    label="Featured Cover Image *"
                    value={form.featuredImage}
                    onChange={(url, mediaId) =>
                      setForm((prev) => ({
                        ...prev,
                        featuredImage: url,
                        coverMediaId: url ? (mediaId ?? prev.coverMediaId) : null,
                      }))
                    }
                    aspectRatio="16/9"
                    placeholder="Choose Cover Image or Drag & Drop"
                  />
                </div>

                <div className="md:col-span-2">
                  <ImageGalleryField
                    label="Gallery Photos"
                    images={form.gallery}
                    onChange={(gallery) => updateForm({ gallery })}
                    purpose="package"
                    maxImages={12}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="space-y-5">
              <div>
                <label className={LABEL_CLASS}>About Tour Description (Comprehensive Overview)</label>
                <textarea
                  rows={4}
                  value={form.overview}
                  onChange={(e) => updateForm({ overview: e.target.value })}
                  placeholder="Describe the experience, scenery, accommodations, and unique travel highlights..."
                  className={descriptionClass}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Short Description (Card Preview)</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => updateForm({ description: e.target.value })}
                  placeholder="A one or two sentence summary shown on package cards..."
                  className={descriptionClass}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Tour Key Highlights Bullet Points</label>
                <TextListEditor
                  items={form.highlights}
                  onChange={(highlights) => updateForm({ highlights })}
                  icon={<Sparkles className="w-4 h-4 text-blue-600 shrink-0" />}
                  placeholder="Add a new highlight (e.g. Scuba diving with certified PADI divemasters)..."
                  addLabel="Add Highlight"
                />
              </div>

              <div className={SECTION_CLASS}>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Hotel & Accommodation Details</h3>
                  <p className="text-xs text-slate-500">
                    Hotel name, star rating, room category & amenities shown on the package page
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className={LABEL_CLASS}>Hotel Name</label>
                    <input
                      type="text"
                      value={form.hotelName}
                      onChange={(e) => updateForm({ hotelName: e.target.value })}
                      placeholder="e.g. Sea Shell Resort & Spa"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Hotel Stars (1-5)</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={form.hotelStars}
                      onChange={(e) => updateForm({ hotelStars: Number(e.target.value) })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Room Category</label>
                    <input
                      type="text"
                      value={form.hotelRoom}
                      onChange={(e) => updateForm({ hotelRoom: e.target.value })}
                      placeholder="e.g. Deluxe Ocean View Villa"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Hotel Amenities</label>
                  <TextListEditor
                    items={form.hotelAmenities}
                    onChange={(hotelAmenities) => updateForm({ hotelAmenities })}
                    icon={<Building className="w-4 h-4 text-blue-600 shrink-0" />}
                    placeholder="Add amenity (e.g. Swimming Pool, Free Wi-Fi, Spa)..."
                    addLabel="Add Amenity"
                  />
                </div>
              </div>

              <div className={SECTION_CLASS}>
                <TripFactsFields value={form.tripFacts} onChange={(tripFacts) => updateForm({ tripFacts })} />
              </div>
            </div>
          )}

          {activeTab === 'itinerary' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Detailed Day-by-Day Itinerary Builder
                  </h3>
                  <p className="text-xs text-slate-500">
                    Configure day titles, descriptions, transport, activities, meals, accommodations & photo highlights
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddDay}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-[4px] shadow-sm transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Next Day</span>
                </button>
              </div>

              <div className="space-y-4">
                {form.itinerary.map((day, idx) => {
                  const isExpanded = expandedDays[day.dayNumber] ?? true;
                  return (
                    <div
                      key={day.dayNumber}
                      className={`rounded-[4px] border transition-all ${
                        theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div
                        onClick={() => toggleDayExpand(day.dayNumber)}
                        className={`p-4 flex items-center justify-between cursor-pointer select-none ${
                          isExpanded ? 'border-b border-slate-100 dark:border-slate-800' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-[4px] bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                            <MapPin className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-slate-900 dark:text-white">
                                Day-{String(day.dayNumber).padStart(2, '0')}
                              </span>
                              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {day.title}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{day.description}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveDay(day.dayNumber);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-[4px]"
                            title="Delete Day"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-4 space-y-4">
                          <div className="grid grid-cols-1 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                                Day Title
                              </label>
                              <input
                                type="text"
                                value={day.title}
                                onChange={(e) => updateDay(idx, { title: e.target.value })}
                                placeholder="e.g. Arrival Port Blair & Cellular Jail Memorial"
                                className={`${compactFieldClass} font-semibold`}
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                                Day Overview Description
                              </label>
                              <textarea
                                rows={2}
                                value={day.description}
                                onChange={(e) => updateDay(idx, { description: e.target.value })}
                                placeholder="Transfer from airport to hotel. Visit Cellular Jail and attend the national Sound & Light program."
                                className={compactFieldClass}
                              />
                            </div>
                          </div>

                          <div
                            className={`p-3.5 rounded-[4px] border space-y-2.5 ${
                              theme === 'dark' ? 'bg-slate-800/40 border-slate-700/80' : 'bg-slate-50/80 border-slate-200'
                            }`}
                          >
                            {DAY_DETAIL_FIELDS.map(({ key, label, Icon, placeholder }) => (
                              <div key={key} className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                                <div className="flex items-center gap-2 w-36 shrink-0 font-semibold text-slate-800 dark:text-slate-200">
                                  <Icon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                  <span>{label}</span>
                                  <span className="ml-auto">:</span>
                                </div>
                                <input
                                  type="text"
                                  value={day[key] ?? ''}
                                  onChange={(e) => updateDay(idx, { [key]: e.target.value })}
                                  placeholder={placeholder}
                                  className={`flex-1 p-1.5 text-xs rounded-[4px] border outline-none ${
                                    theme === 'dark'
                                      ? 'bg-slate-800 border-slate-700 text-white'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                />
                              </div>
                            ))}
                          </div>

                          <ImageGalleryField
                            label="Day Highlights Photos"
                            images={day.photos ?? []}
                            onChange={(photos) => updateDay(idx, { photos })}
                            purpose="itinerary"
                            maxImages={6}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'includes' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InclusionListCard
                kind="include"
                items={form.inclusions}
                onChange={(inclusions) => updateForm({ inclusions })}
              />
              <InclusionListCard
                kind="exclude"
                items={form.exclusions}
                onChange={(exclusions) => updateForm({ exclusions })}
              />
            </div>
          )}

          {activeTab === 'faqs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
                    Frequently Asked Questions (Tour FAQs)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Add helpful Q&As regarding best seasons, equipment, permits, and cancellation policies
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {form.faqs.map((faq) => {
                  const isFaqOpen = expandedFaqs[faq.id] ?? false;
                  return (
                    <div
                      key={faq.id}
                      className={`rounded-[4px] border overflow-hidden ${
                        theme === 'dark' ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div
                        onClick={() => setExpandedFaqs((prev) => ({ ...prev, [faq.id]: !isFaqOpen }))}
                        className="p-3 flex items-center justify-between cursor-pointer select-none"
                      >
                        <div className="flex items-center gap-2">
                          <HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />
                          <span className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white">
                            {faq.question}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveFaq(faq.id);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600"
                            title="Delete FAQ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          {isFaqOpen ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </div>

                      {isFaqOpen && (
                        <div className="p-3 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-white/50 dark:bg-slate-900/40">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div
                className={`p-4 rounded-[4px] border space-y-3 ${
                  theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <h5 className="font-semibold text-xs uppercase tracking-wider text-slate-500">+ Add New FAQ Item</h5>
                <div>
                  <input
                    type="text"
                    value={newFaqQuestion}
                    onChange={(e) => setNewFaqQuestion(e.target.value)}
                    placeholder="Question (e.g. Are kids and senior citizens suitable for this trek?)"
                    className={`${compactFieldClass} font-semibold`}
                  />
                </div>
                <div>
                  <textarea
                    rows={2}
                    value={newFaqAnswer}
                    onChange={(e) => setNewFaqAnswer(e.target.value)}
                    placeholder="Answer with comprehensive travel guidance..."
                    className={compactFieldClass}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddFaq}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-[4px]"
                >
                  Save FAQ
                </button>
              </div>
            </div>
          )}
        </div>

        <div
          className={`p-4 border-t flex items-center justify-between shrink-0 ${
            theme === 'dark' ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{form.itinerary.length} Days Itinerary</span>
            <span>•</span>
            <span>{form.inclusions.length} Inclusions</span>
            <span>•</span>
            <span>{form.faqs.length} FAQs</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-[4px] border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveAll}
              className="px-5 py-2 text-xs font-semibold rounded-[4px] bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{saveLabel('Save Package Changes')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface EditorLoadingStateProps {
  onClose: () => void;
  isError: boolean;
}

const EditorLoadingState: React.FC<EditorLoadingStateProps> = ({ onClose, isError }) => {
  const { theme } = useTheme();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 text-xs sm:text-sm">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Tour Packages</span>
        </button>
      </div>
      <div
        className={`p-12 rounded-[4px] border shadow-xs text-center ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        {isError ? (
          <p className="text-xs text-rose-600 dark:text-rose-400">Could not load this tour package. Please try again.</p>
        ) : (
          <>
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-500">Loading tour package...</p>
          </>
        )}
      </div>
    </div>
  );
};

interface TourPackageEditorModalProps {
  onClose: () => void;
  packageId: string | null;
}

export const TourPackageEditorModal: React.FC<TourPackageEditorModalProps> = ({ onClose, packageId }) => {
  const { data: packageDetail, isError } = useAdminPackageQuery(packageId);

  if (packageId && !packageDetail) {
    return <EditorLoadingState onClose={onClose} isError={isError} />;
  }

  return (
    <TourPackageEditorForm
      key={packageId ?? 'new'}
      onClose={onClose}
      packageId={packageId}
      packageDetail={packageDetail}
    />
  );
};
