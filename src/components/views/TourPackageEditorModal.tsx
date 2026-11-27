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
} from 'lucide-react';
import { toast } from 'sonner';
import type { GalleryImage, Tour, ItineraryDay, TourFaq } from '../../types';
import { useTheme } from '../../context/use-theme';
import { ImageUploadField } from '../common/ImageUploadField';
import { ImageGalleryField } from '../common/ImageGalleryField';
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

const toTravelType = (val: string): TravelType => {
  const normalized = val.toLowerCase();
  if (normalized === 'family' || normalized === 'honeymoon' || normalized === 'leisure' || normalized === 'adventure' || normalized === 'group') {
    return normalized;
  }
  return 'couple';
};

const toPackageCategory = (val: string): PackageCategory => {
  const normalized = val.toLowerCase();
  if (normalized === 'adventure' || normalized === 'honeymoon' || normalized === 'family' || normalized === 'cultural') {
    return normalized;
  }
  return 'luxury';
};

const toPackageStatus = (val: string): PackageStatus => {
  const normalized = val.toLowerCase();
  if (normalized === 'draft' || normalized === 'archived') {
    return normalized;
  }
  return 'published';
};

const TOUR_CATEGORY_BY_PACKAGE_CATEGORY: Record<PackageCategory, Tour['category']> = {
  adventure: 'Adventure',
  luxury: 'Luxury',
  honeymoon: 'Honeymoon',
  family: 'Family',
  cultural: 'Cultural',
};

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
  if (!form.description.trim()) return 'Short description is required.';
  if (!form.overview.trim()) return 'Overview is required (About tab).';
  if (!form.hasCover) return 'Please upload a cover image.';
  const incompleteDay = form.itinerary.find((day) => !day.title.trim() || !day.description.trim());
  if (incompleteDay) return `Day ${incompleteDay.dayNumber} needs a title and a description.`;
  const incompleteFaq = form.faqs.findIndex((faq) => !faq.question.trim() || !faq.answer.trim());
  if (incompleteFaq >= 0) return `FAQ ${incompleteFaq + 1} needs both a question and an answer.`;
  return null;
};

const TOUR_STATUS_BY_PACKAGE_STATUS: Record<PackageStatus, Tour['status']> = {
  published: 'Published',
  draft: 'Draft',
  archived: 'Archived',
};

type EditorTab = 'basic' | 'about' | 'itinerary' | 'includes' | 'faqs';

interface TourFormState {
  title: string;
  slug: string;
  subtitle: string;
  destinationId: string;
  destinationName: string;
  locationLabel: string;
  country: string;
  category: Tour['category'];
  travelType: string;
  duration: string;
  price: number;
  originalPrice: number;
  seatsAvailable: number;
  featuredImage: string;
  coverMediaId: string | null;
  gallery: GalleryImage[];
  status: Tour['status'];
  isFeatured: boolean;
  featuredRank: number;
  badgeLabel: string;
  selectedThemeIds: string[];
  description: string;
  overview: string;
  highlights: string[];
  hotelName: string;
  hotelStars: number;
  hotelRoom: string;
  hotelAmenities: string[];
  groupSize: string;
  languages: string;
  bestSeason: string;
  startingPoint: string;
  endingPoint: string;
  seoTitle: string;
  metaDescription: string;
  itinerary: ItineraryDay[];
  inclusions: string[];
  exclusions: string[];
  faqs: TourFaq[];
}

const buildTourForm = (tour: Tour | null): TourFormState => ({
  title: tour?.title || '',
  slug: '',
  subtitle: '',
  destinationId: '',
  destinationName: tour?.destination || '',
  locationLabel: '',
  country: tour?.country || 'India',
  category: tour?.category || 'Luxury',
  travelType: 'couple',
  duration: tour?.duration || '',
  price: tour?.price || 0,
  originalPrice: 0,
  seatsAvailable: tour?.seatsAvailable || 10,
  featuredImage: tour?.featuredImage || '',
  coverMediaId: null,
  gallery: [],
  status: tour?.status || 'Draft',
  isFeatured: false,
  featuredRank: 1,
  badgeLabel: '',
  selectedThemeIds: [],
  description: tour?.description || '',
  overview: '',
  highlights: tour?.highlights || [],
  hotelName: '',
  hotelStars: 4,
  hotelRoom: '',
  hotelAmenities: [],
  groupSize: '',
  languages: '',
  bestSeason: '',
  startingPoint: '',
  endingPoint: '',
  seoTitle: '',
  metaDescription: '',
  itinerary: tour?.itinerary || [],
  inclusions: tour?.inclusions || [],
  exclusions: tour?.exclusions || [],
  faqs: tour?.faqs || [],
});

const toItineraryDay = (day: ItineraryDayItem): ItineraryDay => ({
  dayNumber: day.dayNumber,
  title: day.title,
  description: day.description,
  transport: day.transport || '',
  activities: Array.isArray(day.activities) ? day.activities.join(', ') : '',
  meals: day.meals || '',
  accommodation: day.stay || '',
  photos: [...(day.media || [])]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((m) => ({ id: m.id, url: m.url })),
});

const toTourFaq = (faq: PackageFaqItem, index: number): TourFaq => ({
  id: faq.id || `faq-${index}`,
  question: faq.question,
  answer: faq.answer,
});

const applyPackageDetail = (form: TourFormState, detail: AdminPackageDetail): TourFormState => ({
  ...form,
  title: detail.title,
  slug: detail.slug,
  subtitle: detail.subtitle || '',
  destinationId: detail.destination.id,
  destinationName: detail.destination.name,
  locationLabel: detail.locationLabel,
  country: detail.country,
  category: TOUR_CATEGORY_BY_PACKAGE_CATEGORY[detail.category],
  travelType: detail.travelType,
  duration: `${detail.days} Days / ${detail.nights} Nights`,
  price: Math.round(detail.pricePaise / 100),
  originalPrice: detail.originalPricePaise ? Math.round(detail.originalPricePaise / 100) : 0,
  seatsAvailable: detail.seatsAvailable ?? 10,
  featuredImage: detail.coverImageUrl || '',
  coverMediaId: detail.coverMediaId,
  gallery: [...detail.gallery]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((g) => ({ id: g.id, url: g.url })),
  status: TOUR_STATUS_BY_PACKAGE_STATUS[detail.status],
  isFeatured: detail.isFeatured,
  featuredRank: detail.featuredRank || 1,
  badgeLabel: detail.badgeLabel || '',
  selectedThemeIds: detail.themeIds || [],
  description: detail.shortDescription,
  overview: detail.overview,
  highlights: detail.highlights || [],
  inclusions: detail.inclusions || [],
  exclusions: detail.exclusions || [],
  ...(detail.hotel && {
    hotelName: detail.hotel.name || '',
    hotelStars: detail.hotel.stars || 4,
    hotelRoom: detail.hotel.room || '',
    hotelAmenities: detail.hotel.amenities || [],
  }),
  ...(detail.tripFacts && {
    groupSize: detail.tripFacts.groupSize || '2-12 travelers',
    languages: detail.tripFacts.languages || 'English, Hindi',
    bestSeason: detail.tripFacts.bestSeason || 'Oct - May',
    startingPoint: detail.tripFacts.startingPoint || '',
    endingPoint: detail.tripFacts.endingPoint || '',
  }),
  ...(detail.seo && {
    seoTitle: detail.seo.title || '',
    metaDescription: detail.seo.metaDescription || '',
  }),
  ...(detail.itinerary && detail.itinerary.length > 0 && {
    itinerary: detail.itinerary.map(toItineraryDay),
  }),
  ...(detail.faqs && detail.faqs.length > 0 && {
    faqs: detail.faqs.map(toTourFaq),
  }),
});

const buildInitialTourForm = (
  tour: Tour | null,
  detail: AdminPackageDetail | undefined,
): TourFormState => {
  const form = buildTourForm(tour);
  return detail ? applyPackageDetail(form, detail) : form;
};

const findDefaultDestination = <T extends { name: string; slug: string }>(
  destinations: T[] | undefined,
  preferredName: string,
): T | undefined => {
  const preferred = preferredName.toLowerCase();
  const matching = preferred
    ? destinations?.find(
        (d) => d.name.toLowerCase() === preferred || d.slug.toLowerCase() === preferred,
      )
    : undefined;
  return matching ?? destinations?.[0];
};

interface TourPackageEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  tour: Tour | null;
  packageId?: string | null;
  onSave?: (tour: Tour) => void;
  initialTab?: EditorTab;
}

interface TourPackageEditorFormProps {
  onClose: () => void;
  tour: Tour | null;
  packageId: string | null;
  packageDetail: AdminPackageDetail | undefined;
  onSave?: (tour: Tour) => void;
  initialTab: EditorTab;
}

const TourPackageEditorForm: React.FC<TourPackageEditorFormProps> = ({
  onClose,
  tour,
  packageId: effectiveId,
  packageDetail,
  onSave,
  initialTab,
}) => {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<EditorTab>(initialTab);

  const { data: destinationsData } = useDestinationsQuery();
  const { data: themesData } = useThemesQuery();

  const createMutation = useCreatePackageMutation();
  const updateMutation = useUpdatePackageMutation();

  const [initialForm] = useState(() => buildInitialTourForm(tour, packageDetail));
  const { country, featuredRank, seoTitle, metaDescription } = initialForm;

  const [title, setTitle] = useState(initialForm.title);
  const [slug, setSlug] = useState(initialForm.slug);
  const [subtitle, setSubtitle] = useState(initialForm.subtitle);
  const [selectedDestinationId, setSelectedDestinationId] = useState(initialForm.destinationId);
  const [locationLabel, setLocationLabel] = useState(initialForm.locationLabel);
  const [category, setCategory] = useState<Tour['category']>(initialForm.category);
  const [travelType, setTravelType] = useState<string>(initialForm.travelType);
  const [duration, setDuration] = useState(initialForm.duration);
  const [price, setPrice] = useState<number>(initialForm.price);
  const [originalPrice, setOriginalPrice] = useState<number>(initialForm.originalPrice);
  const [seatsAvailable, setSeatsAvailable] = useState<number>(initialForm.seatsAvailable);
  const [featuredImage, setFeaturedImage] = useState(initialForm.featuredImage);
  const [coverMediaId, setCoverMediaId] = useState<string | null>(initialForm.coverMediaId);
  const [gallery, setGallery] = useState<GalleryImage[]>(initialForm.gallery);
  const [status, setStatus] = useState<Tour['status']>(initialForm.status);
  const [isFeatured, setIsFeatured] = useState(initialForm.isFeatured);
  const [badgeLabel, setBadgeLabel] = useState(initialForm.badgeLabel);
  const [selectedThemeIds, setSelectedThemeIds] = useState<string[]>(initialForm.selectedThemeIds);

  const [description, setDescription] = useState(initialForm.description);
  const [overview, setOverview] = useState(initialForm.overview);
  const [highlights, setHighlights] = useState<string[]>(initialForm.highlights);
  const [newHighlightInput, setNewHighlightInput] = useState('');

  const [hotelName, setHotelName] = useState(initialForm.hotelName);
  const [hotelStars, setHotelStars] = useState(initialForm.hotelStars);
  const [hotelRoom, setHotelRoom] = useState(initialForm.hotelRoom);
  const [hotelAmenities, setHotelAmenities] = useState<string[]>(initialForm.hotelAmenities);
  const [newAmenityInput, setNewAmenityInput] = useState('');

  const [groupSize, setGroupSize] = useState(initialForm.groupSize);
  const [languages, setLanguages] = useState(initialForm.languages);
  const [bestSeason, setBestSeason] = useState(initialForm.bestSeason);
  const [startingPoint, setStartingPoint] = useState(initialForm.startingPoint);
  const [endingPoint, setEndingPoint] = useState(initialForm.endingPoint);


  const [itinerary, setItinerary] = useState<ItineraryDay[]>(initialForm.itinerary);
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({ 1: true });

  const [inclusions, setInclusions] = useState<string[]>(initialForm.inclusions);
  const [exclusions, setExclusions] = useState<string[]>(initialForm.exclusions);
  const [newInclusionInput, setNewInclusionInput] = useState('');
  const [newExclusionInput, setNewExclusionInput] = useState('');

  const [faqs, setFaqs] = useState<TourFaq[]>(initialForm.faqs);
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');
  const [expandedFaqs, setExpandedFaqs] = useState<Record<string, boolean>>({ 'faq-1': true });

  const destinationId =
    selectedDestinationId ||
    findDefaultDestination(destinationsData, initialForm.destinationName)?.id ||
    '';

  const toggleDayExpand = (dayNum: number) => {
    setExpandedDays((prev) => ({ ...prev, [dayNum]: !prev[dayNum] }));
  };

  const handleAddHighlight = () => {
    if (!newHighlightInput.trim()) return;
    setHighlights([...highlights, newHighlightInput.trim()]);
    setNewHighlightInput('');
  };

  const handleRemoveHighlight = (idx: number) => {
    setHighlights(highlights.filter((_, i) => i !== idx));
  };

  const handleAddAmenity = () => {
    if (!newAmenityInput.trim()) return;
    setHotelAmenities([...hotelAmenities, newAmenityInput.trim()]);
    setNewAmenityInput('');
  };

  const handleRemoveAmenity = (idx: number) => {
    setHotelAmenities(hotelAmenities.filter((_, i) => i !== idx));
  };

  const handleAddDay = () => {
    const nextDayNum = itinerary.length + 1;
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
    setItinerary([...itinerary, newDay]);
    setExpandedDays((prev) => ({ ...prev, [nextDayNum]: true }));
  };

  const handleUpdateDay = (idx: number, updatedFields: Partial<ItineraryDay>) => {
    setItinerary(
      itinerary.map((day, i) => (i === idx ? { ...day, ...updatedFields } : day))
    );
  };

  const handleRemoveDay = (dayNum: number) => {
    const filtered = itinerary.filter((d) => d.dayNumber !== dayNum);
    const renumbered = filtered.map((d, i) => ({ ...d, dayNumber: i + 1 }));
    setItinerary(renumbered);
  };

  const handleAddInclusion = () => {
    if (!newInclusionInput.trim()) return;
    setInclusions([...inclusions, newInclusionInput.trim()]);
    setNewInclusionInput('');
  };

  const handleRemoveInclusion = (idx: number) => {
    setInclusions(inclusions.filter((_, i) => i !== idx));
  };

  const handleAddExclusion = () => {
    if (!newExclusionInput.trim()) return;
    setExclusions([...exclusions, newExclusionInput.trim()]);
    setNewExclusionInput('');
  };

  const handleRemoveExclusion = (idx: number) => {
    setExclusions(exclusions.filter((_, i) => i !== idx));
  };

  const handleAddFaq = () => {
    if (!newFaqQuestion.trim() || !newFaqAnswer.trim()) return;
    const newFaq: TourFaq = {
      id: `faq-${Date.now()}`,
      question: newFaqQuestion.trim(),
      answer: newFaqAnswer.trim(),
    };
    setFaqs([...faqs, newFaq]);
    setNewFaqQuestion('');
    setNewFaqAnswer('');
    setExpandedFaqs((prev) => ({ ...prev, [newFaq.id]: true }));
  };

  const handleRemoveFaq = (id: string) => {
    setFaqs(faqs.filter((f) => f.id !== id));
  };

  const handleSaveAll = (e?: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();

    const selectedDest = destinationsData?.find((d) => d.id === destinationId);
    const daysMatch = duration.match(/(\d+)\s*Days?/i)?.[1];
    const nightsMatch = duration.match(/(\d+)\s*Nights?/i)?.[1];
    const parsedDays = daysMatch ? parseInt(daysMatch, 10) : 0;
    const parsedNights = nightsMatch ? parseInt(nightsMatch, 10) : Math.max(0, parsedDays - 1);

    const validationError = findPackageFormError({
      title,
      hasDestination: Boolean(selectedDest),
      days: parsedDays,
      nights: parsedNights,
      price: Number(price),
      originalPrice: Number(originalPrice) || 0,
      description,
      overview,
      hasCover: Boolean(coverMediaId),
      itinerary,
      faqs,
    });
    if (validationError || !selectedDest) {
      toast.error(validationError ?? 'Please select a destination.');
      return;
    }

    const payload: CreatePackageInput = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      subtitle: subtitle.trim() || undefined,
      destinationId: selectedDest.id,
      locationLabel: locationLabel.trim() || `${selectedDest.name}, ${country}`,
      country: country.trim() || 'India',
      days: parsedDays,
      nights: parsedNights,
      travelType: toTravelType(travelType),
      category: toPackageCategory(category),
      pricePaise: Math.round(Number(price) * 100),
      originalPricePaise: originalPrice ? Math.round(Number(originalPrice) * 100) : null,
      seatsAvailable: Number(seatsAvailable) || 10,
      status: toPackageStatus(status),
      isFeatured,
      featuredRank: isFeatured ? Number(featuredRank) : null,
      badgeLabel: badgeLabel.trim() || null,
      shortDescription: description.trim(),
      overview: overview.trim(),
      highlights: highlights.filter(Boolean),
      inclusions: inclusions.filter(Boolean),
      exclusions: exclusions.filter(Boolean),
      hotelName: hotelName.trim() || null,
      hotelStars: Number(hotelStars) || null,
      hotelRoom: hotelRoom.trim() || null,
      hotelAmenities: hotelAmenities.filter(Boolean),
      tripFacts: {
        groupSize,
        languages,
        bestSeason,
        startingPoint,
        endingPoint,
      },
      coverMediaId,
      galleryMediaIds: gallery.map((image) => image.id),
      themeIds: selectedThemeIds,
      itinerary: itinerary.map((d) => ({
        dayNumber: d.dayNumber,
        title: d.title,
        description: d.description,
        transport: d.transport || null,
        meals: d.meals || null,
        stay: d.accommodation || null,
        activities: d.activities
          ? d.activities.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        mediaIds: (d.photos || []).map((photo) => photo.id),
      })),
      faqs: faqs.map((f, idx) => ({
        question: f.question,
        answer: f.answer,
        sortOrder: idx + 1,
      })),
      seoTitle: seoTitle.trim() || null,
      metaDescription: metaDescription.trim() || null,
    };

    const handleSaved = () => {
      if (onSave) {
        onSave({
          id: effectiveId || `TR-${Date.now().toString().slice(-4)}`,
          title: title.trim(),
          destination: selectedDest.name,
          country,
          duration: `${parsedDays} Days / ${parsedNights} Nights`,
          price: Number(price),
          rating: 5,
          reviewsCount: 0,
          featuredImage,
          category,
          status,
          seatsAvailable: Number(seatsAvailable),
          description,
          highlights,
          itinerary,
          inclusions,
          exclusions,
          faqs,
        });
      }

      onClose();
    };

    if (effectiveId) {
      updateMutation.mutate(
        { id: effectiveId, input: payload },
        {
          onSuccess: () => {
            toast.success('Tour package updated successfully');
            handleSaved();
          },
        },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          toast.success('Tour package created successfully');
          handleSaved();
        },
      });
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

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
            {title || 'New Tour Package'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'Published' | 'Draft')}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
          >
            <option value="Published">● Published</option>
            <option value="Draft">○ Draft</option>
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
            <span>{isSaving ? 'Saving...' : effectiveId ? 'Save Changes' : 'Create Tour Package'}</span>
          </button>
        </div>
      </div>

      <div
        className={`w-full rounded-[4px] border shadow-xs overflow-hidden ${theme === 'dark'
          ? 'bg-slate-900 border-slate-800 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
          }`}
      >
        <div
          className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/90' : 'border-slate-200 bg-slate-50/90'
            }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[4px] bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                {effectiveId ? `Edit Package: ${title}` : 'Add New Tour Package'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure itinerary, inclusions/exclusions, hotel & comprehensive descriptions
              </p>
            </div>
          </div>
        </div>

        <div
          className={`flex items-center gap-1 px-4 border-b overflow-x-auto shrink-0 select-none ${theme === 'dark' ? 'border-slate-800 bg-slate-950/40' : 'border-slate-200 bg-slate-100/60'
            }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('basic')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${activeTab === 'basic'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Destination & Details</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('about')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${activeTab === 'about'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Overview, Hotel & Facts</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('itinerary')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${activeTab === 'itinerary'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Day-by-Day Itinerary ({itinerary.length} Days)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('includes')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${activeTab === 'includes'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Includes & Excludes</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('faqs')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${activeTab === 'faqs'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Tour FAQs ({faqs.length})</span>
          </button>
        </div>

        <div className="flex-1 p-5 overflow-y-auto space-y-5">
          {activeTab === 'basic' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Tour Package Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Andaman Havelock Scuba & Radhanagar Sunset Cruise"
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none font-medium ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white focus:border-blue-500'
                      : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Custom Slug (Optional)
                  </label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="Auto-generated from title if blank"
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Subtitle (Optional)
                  </label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Short catchy tag line"
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Destination Territory *
                  </label>
                  <select
                    value={destinationId}
                    onChange={(e) => setSelectedDestinationId(e.target.value)}
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none font-semibold cursor-pointer ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  >
                    {(destinationsData || []).map((dest) => (
                      <option key={dest.id} value={dest.id}>
                        {dest.name} ({dest.region})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Location Label *
                  </label>
                  <input
                    type="text"
                    value={locationLabel}
                    onChange={(e) => setLocationLabel(e.target.value)}
                    placeholder="e.g. Port Blair & Havelock Island, Andaman"
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Tour Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Tour['category'])}
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none font-semibold cursor-pointer ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  >
                    <option value="Luxury">Luxury Premium</option>
                    <option value="Honeymoon">Honeymoon Romantic</option>
                    <option value="Adventure">Adventure & Trek</option>
                    <option value="Cultural">Cultural Heritage</option>
                    <option value="Family">Family Vacation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Travel Type *
                  </label>
                  <select
                    value={travelType}
                    onChange={(e) => setTravelType(e.target.value)}
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none font-semibold cursor-pointer ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  >
                    <option value="couple">Couple</option>
                    <option value="family">Family</option>
                    <option value="honeymoon">Honeymoon</option>
                    <option value="leisure">Leisure</option>
                    <option value="adventure">Adventure</option>
                    <option value="group">Group</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Tour Duration
                  </label>
                  <input
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g. 6 Days / 5 Nights"
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Price per Guest (₹ INR) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold">₹</span>
                    <input
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(Number(e.target.value))}
                      className={`w-full pl-8 pr-3 py-2.5 text-sm rounded-[4px] border outline-none font-semibold ${theme === 'dark'
                        ? 'bg-slate-800 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Original Strike Price (₹ INR)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold">₹</span>
                    <input
                      type="number"
                      value={originalPrice || ''}
                      onChange={(e) => setOriginalPrice(Number(e.target.value))}
                      placeholder="Optional crossed out price"
                      className={`w-full pl-8 pr-3 py-2.5 text-sm rounded-[4px] border outline-none font-semibold ${theme === 'dark'
                        ? 'bg-slate-800 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Available Seats
                  </label>
                  <input
                    type="number"
                    value={seatsAvailable}
                    onChange={(e) => setSeatsAvailable(Number(e.target.value))}
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Badge Label
                  </label>
                  <input
                    type="text"
                    value={badgeLabel}
                    onChange={(e) => setBadgeLabel(e.target.value)}
                    placeholder="e.g. Bestseller, Couple Special"
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  />
                </div>

                <div className="flex items-center gap-3 pt-6">
                  <input
                    type="checkbox"
                    id="isFeaturedToggle"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                  />
                  <label htmlFor="isFeaturedToggle" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    Feature on Home & Catalog Bento Grid
                  </label>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Associated Travel Themes
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(themesData || []).map((t) => {
                      const isSelected = selectedThemeIds.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setSelectedThemeIds(selectedThemeIds.filter((id) => id !== t.id));
                            } else {
                              setSelectedThemeIds([...selectedThemeIds, t.id]);
                            }
                          }}
                          className={`px-3 py-1 rounded-[4px] text-xs font-semibold border transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                          }`}
                        >
                          {t.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <ImageUploadField
                    label="Featured Cover Image *"
                    value={featuredImage}
                    onChange={(url, mediaId) => {
                      setFeaturedImage(url);
                      setCoverMediaId(url ? (mediaId ?? coverMediaId) : null);
                    }}
                    aspectRatio="16/9"
                    placeholder="Choose Cover Image or Drag & Drop"
                  />
                </div>

                <div className="md:col-span-2">
                  <ImageGalleryField
                    label="Gallery Photos"
                    images={gallery}
                    onChange={setGallery}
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
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Short Description (Card previews)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short 1-2 sentence preview..."
                  className={`w-full p-2.5 text-sm rounded-[4px] border outline-none leading-relaxed ${theme === 'dark'
                    ? 'bg-slate-800 border-slate-700 text-white focus:border-blue-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600'
                    }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Comprehensive Overview (Full detail page)
                </label>
                <textarea
                  rows={4}
                  value={overview}
                  onChange={(e) => setOverview(e.target.value)}
                  placeholder="Detailed multi-paragraph description..."
                  className={`w-full p-2.5 text-sm rounded-[4px] border outline-none leading-relaxed ${theme === 'dark'
                    ? 'bg-slate-800 border-slate-700 text-white focus:border-blue-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600'
                    }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Tour Key Highlights Bullet Points
                </label>
                <div className="space-y-2 mb-3">
                  {highlights.map((h, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between p-2.5 rounded-[4px] border text-xs sm:text-sm font-medium ${theme === 'dark' ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>{h}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveHighlight(idx)}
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
                    value={newHighlightInput}
                    onChange={(e) => setNewHighlightInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddHighlight();
                      }
                    }}
                    placeholder="Add a new highlight..."
                    className={`flex-1 p-2 text-xs sm:text-sm rounded-[4px] border outline-none ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={handleAddHighlight}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-[4px] flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Highlight</span>
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-[4px] border border-slate-200 dark:border-slate-800 space-y-4">
                <h4 className="font-semibold text-xs uppercase tracking-wider text-slate-500">
                  Hotel & Accommodation Details
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Hotel Name</label>
                    <input
                      type="text"
                      value={hotelName}
                      onChange={(e) => setHotelName(e.target.value)}
                      placeholder="e.g. Sea Shell Resort & Spa"
                      className={`w-full p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Stars (1-5)</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={hotelStars}
                      onChange={(e) => setHotelStars(Number(e.target.value))}
                      className={`w-full p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Room Category</label>
                    <input
                      type="text"
                      value={hotelRoom}
                      onChange={(e) => setHotelRoom(e.target.value)}
                      placeholder="e.g. Deluxe Ocean View Villa"
                      className={`w-full p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Hotel Amenities</label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {hotelAmenities.map((amenity, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {amenity}
                        <button type="button" onClick={() => handleRemoveAmenity(idx)} className="text-slate-400 hover:text-rose-500">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newAmenityInput}
                      onChange={(e) => setNewAmenityInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddAmenity();
                        }
                      }}
                      placeholder="Add amenity (e.g. Swimming Pool, Free Wi-Fi, Spa)..."
                      className={`flex-1 p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                    <button
                      type="button"
                      onClick={handleAddAmenity}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-[4px]"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-[4px] border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="font-semibold text-xs uppercase tracking-wider text-slate-500">
                  Trip Facts
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Group Size</label>
                    <input
                      type="text"
                      value={groupSize}
                      onChange={(e) => setGroupSize(e.target.value)}
                      placeholder="e.g. 2-12 travelers"
                      className={`w-full p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Languages</label>
                    <input
                      type="text"
                      value={languages}
                      onChange={(e) => setLanguages(e.target.value)}
                      placeholder="e.g. English, Hindi"
                      className={`w-full p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Best Season</label>
                    <input
                      type="text"
                      value={bestSeason}
                      onChange={(e) => setBestSeason(e.target.value)}
                      placeholder="e.g. Oct - May"
                      className={`w-full p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Starting Point</label>
                    <input
                      type="text"
                      value={startingPoint}
                      onChange={(e) => setStartingPoint(e.target.value)}
                      placeholder="e.g. Port Blair Airport"
                      className={`w-full p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Ending Point</label>
                    <input
                      type="text"
                      value={endingPoint}
                      onChange={(e) => setEndingPoint(e.target.value)}
                      placeholder="e.g. Port Blair Airport"
                      className={`w-full p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    />
                  </div>
                </div>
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
                    Configure day titles, descriptions, transport, activities, meals & accommodations
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddDay}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-[4px] shadow-sm transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Next Day</span>
                </button>
              </div>

              <div className="space-y-4">
                {itinerary.map((day, idx) => {
                  const isExpanded = expandedDays[day.dayNumber] ?? true;
                  return (
                    <div
                      key={day.dayNumber}
                      className={`rounded-[4px] border transition-all ${theme === 'dark'
                        ? 'bg-slate-900 border-slate-800'
                        : 'bg-white border-slate-200'
                        }`}
                    >
                      <div
                        onClick={() => toggleDayExpand(day.dayNumber)}
                        className={`p-3.5 flex items-center justify-between cursor-pointer border-b transition-colors select-none ${theme === 'dark'
                          ? 'border-slate-800 bg-slate-800/40 hover:bg-slate-800/70'
                          : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100/60'
                          }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-[4px] bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            D{day.dayNumber}
                          </span>
                          <span className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white">
                            {day.title || `Day ${day.dayNumber}`}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {itinerary.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveDay(day.dayNumber);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Delete Day"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-4 space-y-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-500 mb-1">
                              Day Title *
                            </label>
                            <input
                              type="text"
                              value={day.title}
                              onChange={(e) => handleUpdateDay(idx, { title: e.target.value })}
                              placeholder="e.g. Arrival in Port Blair & Cellular Jail Memorial"
                              className={`w-full p-2 text-xs sm:text-sm rounded-[4px] border outline-none font-semibold ${theme === 'dark'
                                ? 'bg-slate-800 border-slate-700 text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-900'
                                }`}
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-500 mb-1">
                              Day Activity Description
                            </label>
                            <textarea
                              rows={3}
                              value={day.description}
                              onChange={(e) => handleUpdateDay(idx, { description: e.target.value })}
                              placeholder="Describe activities, transfer details, visits..."
                              className={`w-full p-2 text-xs sm:text-sm rounded-[4px] border outline-none leading-relaxed ${theme === 'dark'
                                ? 'bg-slate-800 border-slate-700 text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-900'
                                }`}
                            />
                          </div>

                          <div
                            className={`p-3.5 rounded-[4px] border space-y-2.5 ${theme === 'dark' ? 'bg-slate-800/40 border-slate-700/80' : 'bg-slate-50/80 border-slate-200'
                              }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                              <div className="flex items-center gap-2 w-36 shrink-0 font-semibold text-slate-800 dark:text-slate-200">
                                <Car className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                <span>Transport</span>
                                <span className="ml-auto">:</span>
                              </div>
                              <input
                                type="text"
                                value={day.transport || ''}
                                onChange={(e) => handleUpdateDay(idx, { transport: e.target.value })}
                                placeholder="Car, Flight, Boat"
                                className={`flex-1 p-1.5 text-xs rounded-[4px] border outline-none ${theme === 'dark'
                                  ? 'bg-slate-800 border-slate-700 text-white'
                                  : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                              />
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                              <div className="flex items-center gap-2 w-36 shrink-0 font-semibold text-slate-800 dark:text-slate-200">
                                <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                <span>Activities</span>
                                <span className="ml-auto">:</span>
                              </div>
                              <input
                                type="text"
                                value={day.activities || ''}
                                onChange={(e) => handleUpdateDay(idx, { activities: e.target.value })}
                                placeholder="Airport Pick-up, Cellular Jail, Sound & Light Show"
                                className={`flex-1 p-1.5 text-xs rounded-[4px] border outline-none ${theme === 'dark'
                                  ? 'bg-slate-800 border-slate-700 text-white'
                                  : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                              />
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                              <div className="flex items-center gap-2 w-36 shrink-0 font-semibold text-slate-800 dark:text-slate-200">
                                <Utensils className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                <span>Meals</span>
                                <span className="ml-auto">:</span>
                              </div>
                              <input
                                type="text"
                                value={day.meals || ''}
                                onChange={(e) => handleUpdateDay(idx, { meals: e.target.value })}
                                placeholder="Dinner Included / Breakfast & Dinner"
                                className={`flex-1 p-1.5 text-xs rounded-[4px] border outline-none ${theme === 'dark'
                                  ? 'bg-slate-800 border-slate-700 text-white'
                                  : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                              />
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                              <div className="flex items-center gap-2 w-36 shrink-0 font-semibold text-slate-800 dark:text-slate-200">
                                <Building className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                <span>Accommodation</span>
                                <span className="ml-auto">:</span>
                              </div>
                              <input
                                type="text"
                                value={day.accommodation || ''}
                                onChange={(e) => handleUpdateDay(idx, { accommodation: e.target.value })}
                                placeholder="Peerless Sarovar Portico, Port Blair"
                                className={`flex-1 p-1.5 text-xs rounded-[4px] border outline-none ${theme === 'dark'
                                  ? 'bg-slate-800 border-slate-700 text-white'
                                  : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                              />
                            </div>
                          </div>

                          <ImageGalleryField
                            label="Day Highlights Photos"
                            images={day.photos || []}
                            onChange={(photos) => handleUpdateDay(idx, { photos })}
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
              <div
                className={`p-4 rounded-[4px] border space-y-3 ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
              >
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
                    What's Included (Inclusions)
                  </h4>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {inclusions.map((inc, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start justify-between gap-2 p-2 rounded-[4px] border text-xs ${theme === 'dark' ? 'bg-slate-800/60 border-slate-700' : 'bg-emerald-50/50 border-emerald-100'
                        }`}
                    >
                      <div className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span className="text-slate-800 dark:text-slate-200 font-medium">{inc}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveInclusion(idx)}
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
                    value={newInclusionInput}
                    onChange={(e) => setNewInclusionInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddInclusion();
                      }
                    }}
                    placeholder="e.g. Daily buffet breakfast & dinner..."
                    className={`flex-1 p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={handleAddInclusion}
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-[4px] shrink-0"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div
                className={`p-4 rounded-[4px] border space-y-3 ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
              >
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <XCircle className="w-5 h-5 text-rose-500" />
                  <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
                    What's Excluded (Exclusions)
                  </h4>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {exclusions.map((exc, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start justify-between gap-2 p-2 rounded-[4px] border text-xs ${theme === 'dark' ? 'bg-slate-800/60 border-slate-700' : 'bg-rose-50/50 border-rose-100'
                        }`}
                    >
                      <div className="flex items-start gap-2">
                        <X className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                        <span className="text-slate-800 dark:text-slate-200 font-medium">{exc}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveExclusion(idx)}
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
                    value={newExclusionInput}
                    onChange={(e) => setNewExclusionInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddExclusion();
                      }
                    }}
                    placeholder="e.g. Domestic flights to destination..."
                    className={`flex-1 p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={handleAddExclusion}
                    className="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-[4px] shrink-0"
                  >
                    Add
                  </button>
                </div>
              </div>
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
                {faqs.map((faq) => {
                  const isFaqOpen = expandedFaqs[faq.id] ?? false;
                  return (
                    <div
                      key={faq.id}
                      className={`rounded-[4px] border overflow-hidden ${theme === 'dark' ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      <div
                        onClick={() =>
                          setExpandedFaqs((prev) => ({ ...prev, [faq.id]: !isFaqOpen }))
                        }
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
                className={`p-4 rounded-[4px] border space-y-3 ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
              >
                <h5 className="font-semibold text-xs uppercase tracking-wider text-slate-500">
                  + Add New FAQ Item
                </h5>
                <div>
                  <input
                    type="text"
                    value={newFaqQuestion}
                    onChange={(e) => setNewFaqQuestion(e.target.value)}
                    placeholder="Question (e.g. Are kids and senior citizens suitable for this trek?)"
                    className={`w-full p-2 text-xs sm:text-sm rounded-[4px] border outline-none font-semibold ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                  />
                </div>
                <div>
                  <textarea
                    rows={2}
                    value={newFaqAnswer}
                    onChange={(e) => setNewFaqAnswer(e.target.value)}
                    placeholder="Answer with comprehensive travel guidance..."
                    className={`w-full p-2 text-xs sm:text-sm rounded-[4px] border outline-none ${theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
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
          className={`p-4 border-t flex items-center justify-between shrink-0 ${theme === 'dark' ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-50'
            }`}
        >
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{itinerary.length} Days Itinerary</span>
            <span>•</span>
            <span>{inclusions.length} Inclusions</span>
            <span>•</span>
            <span>{faqs.length} FAQs</span>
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
              <span>{isSaving ? 'Saving...' : effectiveId ? 'Save Package Changes' : 'Create Tour Package'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TourPackageEditorModal: React.FC<TourPackageEditorModalProps> = ({
  isOpen,
  onClose,
  tour,
  packageId,
  onSave,
  initialTab = 'basic',
}) => {
  const effectiveId = packageId || (tour && !tour.id.startsWith('TR-') ? tour.id : null);
  const { data: packageDetail } = useAdminPackageQuery(effectiveId);

  if (!isOpen) return null;

  return (
    <TourPackageEditorForm
      key={`${effectiveId ?? 'new'}-${packageDetail ? 'detail' : 'summary'}`}
      onClose={onClose}
      tour={tour}
      packageId={effectiveId}
      packageDetail={packageDetail}
      onSave={onSave}
      initialTab={initialTab}
    />
  );
};
