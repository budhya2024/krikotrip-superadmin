import React, { useState } from 'react';
import {
  Plus,
  Search,
  MapPin,
  Users,
  Star,
  Trash2,
  X,
  Compass,
  Filter,
  RotateCcw,
  Edit3,
  Calendar,
  LayoutGrid,
  List,
  Loader2,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTheme } from '../../context/use-theme';
import { DropdownFilter } from '../common/DropdownFilter';
import { DeleteConfirmModal } from '../common/DeleteConfirmModal';
import { TourPackageEditorModal } from './TourPackageEditorModal';
import { useDestinationsQuery } from '../../api/destinations';
import {
  fetchAdminPackageById,
  useAdminPackagesQuery,
  usePatchPackageStatusMutation,
  useDeletePackageMutation,
  type AdminPackageItem,
  type PackageCategory,
  type PackageStatus,
} from '../../api/packages';
import { queryKeys } from '../../lib/query-keys';
import { formatInr, formatShortId } from '../../lib/format';

interface ManageTourViewProps {
  isAddModalOpen?: boolean;
  setIsAddModalOpen?: (open: boolean) => void;
}

type StatusTab = 'all' | 'published' | 'draft';

const ALL = 'All';

const STATUS_TABS: readonly { key: StatusTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'published', label: 'Published' },
  { key: 'draft', label: 'Drafts' },
];

const PACKAGE_CATEGORIES: readonly PackageCategory[] = ['adventure', 'luxury', 'honeymoon', 'cultural', 'family'];

const CATEGORY_LABELS: Record<PackageCategory, string> = {
  adventure: 'Adventure',
  luxury: 'Luxury',
  honeymoon: 'Honeymoon',
  cultural: 'Cultural',
  family: 'Family',
};

const STATUS_LABELS: Record<PackageStatus, string> = {
  published: 'Published',
  draft: 'Draft',
  archived: 'Archived',
};

const HIGHLIGHTS_STALE_TIME_MS = 5 * 60_000;

const sumCounts = (counts: Record<string, number>) =>
  Object.values(counts).reduce((total, count) => total + count, 0);

const formatDuration = (pkg: AdminPackageItem) => `${pkg.days} Days / ${pkg.nights} Nights`;

const formatRating = (rating: number) => String(Number(rating.toFixed(2)));

const PackageCover: React.FC<{ pkg: AdminPackageItem; className: string }> = ({ pkg, className }) =>
  pkg.coverImageUrl ? (
    <img src={pkg.coverImageUrl} alt={pkg.title} className={className} />
  ) : (
    <div className={`${className} flex items-center justify-center bg-slate-100 dark:bg-slate-800`}>
      <Compass className="w-6 h-6 text-slate-300 dark:text-slate-600" />
    </div>
  );

const PackageHighlights: React.FC<{ packageId: string }> = ({ packageId }) => {
  const { data } = useQuery({
    queryKey: queryKeys.packages.detail(packageId),
    queryFn: () => fetchAdminPackageById(packageId),
    staleTime: HIGHLIGHTS_STALE_TIME_MS,
    refetchOnWindowFocus: false,
  });
  const highlights = data?.highlights.slice(0, 2) ?? [];

  if (highlights.length === 0) return null;

  return (
    <div className="pt-1 text-[11px] text-slate-500 space-y-1 line-clamp-2">
      {highlights.map((highlight, index) => (
        <div key={index} className="flex items-center gap-1.5 truncate">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
          <span className="truncate">{highlight}</span>
        </div>
      ))}
    </div>
  );
};

interface PackageStatusToggleProps {
  status: PackageStatus;
  onToggle: () => void;
  className: string;
}

const PackageStatusToggle: React.FC<PackageStatusToggleProps> = ({ status, onToggle, className }) => (
  <button
    type="button"
    onClick={onToggle}
    className={`inline-flex items-center text-xs font-semibold transition-all cursor-pointer hover:opacity-80 py-1 ${className}`}
    title={`Click to switch between Published and Draft (Currently: ${STATUS_LABELS[status]})`}
  >
    <span
      className={`w-7 h-4 flex items-center rounded-full p-0.5 transition-colors ${
        status === 'published' ? 'bg-emerald-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
      }`}
    >
      <span className="w-3 h-3 bg-white rounded-full shadow-xs" />
    </span>
    <span
      className={
        status === 'published'
          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
          : 'text-amber-600 dark:text-amber-400 font-medium'
      }
    >
      {STATUS_LABELS[status]}
    </span>
  </button>
);

export const ManageTourView: React.FC<ManageTourViewProps> = ({
  isAddModalOpen = false,
  setIsAddModalOpen,
}) => {
  const { theme } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL);
  const [destinationFilter, setDestinationFilter] = useState<string>(ALL);
  const [statusFilter, setStatusFilter] = useState<StatusTab>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [editingPackageId, setEditingPackageId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(isAddModalOpen);
  const [deleteTargetPackage, setDeleteTargetPackage] = useState<AdminPackageItem | null>(null);

  const { data: destinationsData } = useDestinationsQuery();
  const destinations = destinationsData ?? [];
  const selectedDestination = destinations.find((dest) => dest.id === destinationFilter);
  const categoryValue = PACKAGE_CATEGORIES.find((cat) => cat === selectedCategory);

  const { data: packagesResponse, isLoading } = useAdminPackagesQuery({
    q: searchQuery.trim() || undefined,
    destinationId: selectedDestination?.id,
    category: categoryValue,
    status: statusFilter === 'all' ? undefined : statusFilter,
    limit: 100,
  });

  const patchStatusMutation = usePatchPackageStatusMutation();
  const deleteMutation = useDeletePackageMutation();

  const packages = packagesResponse?.data ?? [];
  const totalPackages = packagesResponse?.meta.total ?? packages.length;
  const facets = packagesResponse?.meta.facets;
  const statusCounts = facets?.status ?? {};
  const destinationCounts = facets?.destination ?? {};
  const categoryCounts = facets?.category ?? {};
  const countryByDestinationId = new Map(destinations.map((dest) => [dest.id, dest.country]));

  const destinationOptions = [
    {
      value: ALL,
      label: 'All Destinations',
      icon: <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
      badge: sumCounts(destinationCounts),
    },
    ...destinations.map((dest) => ({
      value: dest.id,
      label: dest.name,
      icon: <MapPin className="w-4 h-4 text-blue-500" />,
      badge: destinationCounts[dest.id] ?? 0,
    })),
  ];

  const categoryOptions = [
    {
      value: ALL,
      label: 'All Categories',
      icon: <Filter className="w-4 h-4 text-slate-400" />,
      badge: sumCounts(categoryCounts),
    },
    ...PACKAGE_CATEGORIES.map((cat) => ({
      value: cat,
      label: CATEGORY_LABELS[cat],
      icon: <Filter className="w-4 h-4 text-blue-500" />,
      badge: categoryCounts[cat] ?? 0,
    })),
  ];

  const hasActiveFilters =
    destinationFilter !== ALL || selectedCategory !== ALL || statusFilter !== 'all' || searchQuery !== '';

  const formatLocation = (pkg: AdminPackageItem) => {
    const country = countryByDestinationId.get(pkg.destinationId);
    return country ? `${pkg.destinationName}, ${country}` : pkg.destinationName;
  };

  const handleResetFilters = () => {
    setDestinationFilter(ALL);
    setSelectedCategory(ALL);
    setStatusFilter('all');
    setSearchQuery('');
  };

  const handleOpenNewTour = () => {
    setEditingPackageId(null);
    setIsEditorOpen(true);
    setIsAddModalOpen?.(true);
  };

  const handleOpenEditTour = (pkg: AdminPackageItem) => {
    setEditingPackageId(pkg.id);
    setIsEditorOpen(true);
  };

  const handleCloseEditor = () => {
    setIsEditorOpen(false);
    setIsAddModalOpen?.(false);
    setEditingPackageId(null);
  };

  const handleToggleStatus = (pkg: AdminPackageItem) => {
    const nextStatus: PackageStatus = pkg.status === 'published' ? 'draft' : 'published';
    patchStatusMutation.mutate(
      { id: pkg.id, status: nextStatus },
      { onSuccess: () => toast.success(`Package status updated to ${STATUS_LABELS[nextStatus]}`) },
    );
  };

  const handleDeleteConfirm = () => {
    if (!deleteTargetPackage) return;
    deleteMutation.mutate(deleteTargetPackage.id, {
      onSuccess: () => {
        toast.success('Tour package deleted successfully');
        setDeleteTargetPackage(null);
      },
    });
  };

  if (isEditorOpen) {
    return <TourPackageEditorModal onClose={handleCloseEditor} packageId={editingPackageId} />;
  }

  const panelClassName = `rounded-[4px] border ${
    theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
  }`;

  return (
    <div className="space-y-5">
      <div className={`p-4 space-y-3 ${panelClassName}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search tours, destinations, countries..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-[4px] border outline-none ${
                theme === 'dark'
                  ? 'bg-slate-800 border-slate-700 text-white focus:border-blue-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600'
              }`}
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div
              className={`inline-flex p-1 rounded-[4px] border ${
                theme === 'dark' ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-100 border-slate-200'
              }`}
            >
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1 rounded-[3px] text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === tab.key
                      ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-full ${
                      statusFilter === tab.key
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {statusCounts[tab.key] ?? 0}
                  </span>
                </button>
              ))}
            </div>

            <DropdownFilter
              label="Destination"
              value={destinationFilter}
              onChange={setDestinationFilter}
              options={destinationOptions}
              icon={<MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
            />

            <DropdownFilter
              label="Category"
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={categoryOptions}
              icon={<Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
            />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-800 transition-colors"
                title="Reset all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}

            <div className="flex items-center p-1 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-[3px] transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                }`}
                title="Grid View (Cards)"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-[3px] transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                }`}
                title="List View (Table)"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={handleOpenNewTour}
              className="flex items-center gap-2 px-4 py-2 rounded-[4px] text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors whitespace-nowrap cursor-pointer ml-auto sm:ml-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Tour Package</span>
            </button>
          </div>
        </div>

        {(selectedDestination || categoryValue) && (
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 flex-wrap">
            <span className="font-semibold text-slate-400 text-[11px] uppercase tracking-wider">
              Active Filters:
            </span>
            {selectedDestination && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-semibold text-xs">
                <MapPin className="w-3.5 h-3.5 text-blue-500" />
                <span>Destination: {selectedDestination.name}</span>
                <button
                  type="button"
                  onClick={() => setDestinationFilter(ALL)}
                  className="hover:text-rose-500 cursor-pointer ml-0.5"
                  title="Clear destination filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
            {categoryValue && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold text-xs">
                <Filter className="w-3.5 h-3.5 text-emerald-500" />
                <span>Category: {CATEGORY_LABELS[categoryValue]}</span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(ALL)}
                  className="hover:text-rose-500 cursor-pointer ml-0.5"
                  title="Clear category filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className={`p-12 text-center ${panelClassName}`}>
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500">Loading tour packages...</p>
        </div>
      ) : packages.length === 0 ? (
        <div className={`p-12 text-center ${panelClassName}`}>
          <Compass className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">No tour packages found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search query or clearing your filters.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        <div className={`overflow-hidden ${panelClassName}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead
                className={`text-[11px] font-semibold uppercase tracking-wider border-b ${
                  theme === 'dark'
                    ? 'bg-slate-800/80 text-slate-300 border-slate-800'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                <tr>
                  <th className="py-3 px-3.5 whitespace-nowrap text-center">SL</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Package Info</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Destination</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Category</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Duration & Plan</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Seats</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Price / Guest</th>
                  <th className="py-3 px-3.5 whitespace-nowrap text-center">Rating</th>
                  <th className="py-3 px-3.5 whitespace-nowrap text-center">Status</th>
                  <th className="py-3 px-3.5 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium">
                {packages.map((pkg, index) => (
                  <tr
                    key={pkg.id}
                    className="hover:bg-blue-50/40 dark:hover:bg-slate-800/50 transition-colors group"
                  >
                    <td className="py-3 px-3.5 whitespace-nowrap text-center text-xs font-semibold text-slate-400">
                      {(index + 1).toString().padStart(2, '0')}
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <PackageCover
                          pkg={pkg}
                          className="w-12 h-12 rounded-[4px] object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                        />
                        <div>
                          <div
                            onClick={() => handleOpenEditTour(pkg)}
                            className="font-semibold text-slate-900 dark:text-white cursor-pointer hover:text-blue-600 truncate max-w-[220px]"
                            title={pkg.title}
                          >
                            {pkg.title}
                          </div>
                          <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400 font-semibold">
                            {formatShortId(pkg.id)}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {pkg.destinationName}
                      </span>
                    </td>

                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        {CATEGORY_LABELS[pkg.category]}
                      </span>
                    </td>

                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                        {pkg.itineraryDaysCount > 0 ? `${pkg.itineraryDaysCount} Days Plan` : formatDuration(pkg)}
                      </div>
                      <span className="text-[11px] text-slate-400">{formatDuration(pkg)}</span>
                    </td>

                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <span className="font-semibold text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-blue-600" />
                        <span>{pkg.seatsAvailable === null ? '—' : `${pkg.seatsAvailable} left`}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <div className="font-bold text-sm text-blue-600 dark:text-blue-400">
                        {formatInr(pkg.pricePaise)}
                      </div>
                      <span className="text-[10px] text-slate-400 font-normal">per guest</span>
                    </td>

                    <td className="py-3.5 px-3.5 whitespace-nowrap text-center">
                      <div className="inline-flex items-center gap-1 text-xs">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {formatRating(pkg.ratingAvg)}
                        </span>
                        <span className="text-slate-400 text-[11px]">({pkg.reviewsCount})</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3.5 whitespace-nowrap text-center">
                      <PackageStatusToggle
                        status={pkg.status}
                        onToggle={() => handleToggleStatus(pkg)}
                        className="gap-2"
                      />
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditTour(pkg)}
                          className="p-1.5 rounded-[4px] bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white transition-colors cursor-pointer shadow-2xs"
                          title="Manage Tour Package"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetPackage(pkg)}
                          className="p-1.5 rounded-[4px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="Delete Tour Package"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            className={`px-4 py-3 border-t flex items-center justify-between text-xs ${
              theme === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="text-slate-500 text-xs">
              Showing <span className="font-semibold text-slate-800 dark:text-slate-200">{packages.length}</span> of{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">{totalPackages}</span> tour packages
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className={`rounded-[4px] border overflow-hidden transition-all flex flex-col justify-between ${
                theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
              }`}
            >
              <div>
                <div className="relative h-48 overflow-hidden group">
                  <PackageCover
                    pkg={pkg}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1.5 truncate font-semibold text-slate-700 dark:text-slate-300">
                      <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>{formatLocation(pkg)}</span>
                      <span className="text-slate-300 dark:text-slate-600">•</span>
                      <span className="text-blue-600 dark:text-blue-400 font-semibold">
                        {CATEGORY_LABELS[pkg.category]}
                      </span>
                    </span>

                    <div
                      className="flex items-center gap-1 text-xs font-semibold shrink-0"
                      title={`${formatRating(pkg.ratingAvg)} rating (${pkg.reviewsCount} reviews)`}
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {formatRating(pkg.ratingAvg)}
                      </span>
                      <span className="text-slate-400 text-[11px]">({pkg.reviewsCount})</span>
                    </div>
                  </div>

                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                    {pkg.title}
                  </h3>

                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-medium">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      {formatDuration(pkg)}
                    </span>
                    {pkg.seatsAvailable !== null && (
                      <span className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        {pkg.seatsAvailable} seats left
                      </span>
                    )}
                  </div>

                  <PackageHighlights packageId={pkg.id} />
                </div>
              </div>

              <div className="p-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">Starting Price</span>
                  <span className="text-base sm:text-lg font-bold text-blue-600 dark:text-blue-400">
                    {formatInr(pkg.pricePaise)}
                    <span className="text-xs font-normal text-slate-500"> / guest</span>
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <PackageStatusToggle
                    status={pkg.status}
                    onToggle={() => handleToggleStatus(pkg)}
                    className="gap-1.5"
                  />

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEditTour(pkg)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-[4px] bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-semibold text-xs hover:bg-blue-100 transition-colors cursor-pointer"
                      title="Edit Itinerary, Inclusions, FAQs, Description"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Manage</span>
                    </button>

                    <button
                      onClick={() => setDeleteTargetPackage(pkg)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-[4px] cursor-pointer transition-colors"
                      title="Delete Tour Package"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <DeleteConfirmModal
        isOpen={!!deleteTargetPackage}
        onClose={() => setDeleteTargetPackage(null)}
        onConfirm={handleDeleteConfirm}
        itemType="Tour Package"
        itemName={deleteTargetPackage?.title}
        warningMessage="This package, its day-by-day itinerary, photo gallery, inclusions, FAQs, and price settings will be permanently removed."
      />
    </div>
  );
};
