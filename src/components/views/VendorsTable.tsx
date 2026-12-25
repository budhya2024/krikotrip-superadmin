import React from 'react';
import { Building, Eye, KeyRound, MapPin, Pencil, Star, Trash2 } from 'lucide-react';
import type { AdminVendorItem, VendorStatus } from '../../api/vendors';
import { getDestinationBadgeStyle } from '../../lib/destinations';
import { VENDOR_CATEGORY_LABELS, isPortalReady } from '../../lib/vendor-portal';
import { PaginationBar } from '../common/PaginationBar';
import { EmptyState, ErrorState, LoadingState } from '../common/StateViews';

const VISIBLE_TERRITORY_COUNT = 2;

const VENDOR_STATUS_BADGES: Record<VendorStatus, { label: string; className: string; dotClassName: string }> = {
  active: {
    label: 'Active',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900',
    dotClassName: 'bg-emerald-500',
  },
  pending_approval: {
    label: 'Pending Approval',
    className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900',
    dotClassName: 'bg-amber-500',
  },
  suspended: {
    label: 'Suspended',
    className: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900',
    dotClassName: 'bg-rose-500',
  },
};

const headerCellClass = 'py-3 px-3 first:pl-4 last:pr-4 font-semibold whitespace-nowrap';
const bodyCellClass = 'py-3.5 px-3 first:pl-4 last:pr-4 align-middle';
const truncatingCellClass = `${bodyCellClass} max-w-0`;

interface VendorsTableProps {
  vendors: AdminVendorItem[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onRegister: () => void;
  onOpenDetails: (vendorId: string) => void;
  onEditTerritories: (vendor: AdminVendorItem) => void;
  onDelete: (vendor: AdminVendorItem) => void;
}

const StatusBadge: React.FC<{ status: VendorStatus }> = ({ status }) => {
  const badge = VENDOR_STATUS_BADGES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-full border ${badge.className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${badge.dotClassName}`} aria-hidden="true" />
      {badge.label}
    </span>
  );
};

const PortalLoginLabel: React.FC<{ vendor: AdminVendorItem }> = ({ vendor }) => {
  const isReady = isPortalReady(vendor);
  return (
    <span
      className={`flex items-center gap-1 mt-1.5 text-[11px] whitespace-nowrap ${
        isReady ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'font-medium text-slate-400'
      }`}
    >
      <KeyRound className="w-3 h-3" aria-hidden="true" />
      {isReady ? 'Portal login on' : 'Portal login off'}
    </span>
  );
};

const TerritoryCell: React.FC<{ vendor: AdminVendorItem; onEdit: () => void }> = ({ vendor, onEdit }) => {
  const territories = vendor.assignedDestinations;
  const visible = territories.slice(0, VISIBLE_TERRITORY_COUNT);
  const hidden = territories.slice(VISIBLE_TERRITORY_COUNT);

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex flex-wrap items-center gap-1 max-w-[180px]">
        {territories.length === 0 ? (
          <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 whitespace-nowrap">No territory yet</span>
        ) : (
          <>
            {visible.map((destination) => (
              <span
                key={destination}
                className={`whitespace-nowrap text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getDestinationBadgeStyle(destination)}`}
              >
                {destination}
              </span>
            ))}
            {hidden.length > 0 && (
              <span
                title={hidden.join(', ')}
                className="whitespace-nowrap text-[10px] font-semibold px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                +{hidden.length} more
              </span>
            )}
          </>
        )}
      </div>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onEdit();
        }}
        aria-label={`Change destination of ${vendor.businessName}`}
        title="Change destination"
        className="p-1 rounded-[4px] text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
      >
        <Pencil className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

const VendorRow: React.FC<{
  vendor: AdminVendorItem;
  onOpenDetails: () => void;
  onEditTerritories: () => void;
  onDelete: () => void;
}> = ({ vendor, onOpenDetails, onEditTerritories, onDelete }) => (
  <tr
    onClick={onOpenDetails}
    className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
  >
    <td className={truncatingCellClass}>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onOpenDetails();
        }}
        title={vendor.businessName}
        className="block max-w-full truncate text-left text-[13px] font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
      >
        {vendor.businessName}
      </button>
      <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{vendor.code}</span>
    </td>

    <td className={truncatingCellClass}>
      <span title={vendor.contactPerson} className="block truncate font-medium text-slate-800 dark:text-slate-200">
        {vendor.contactPerson}
      </span>
      <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums whitespace-nowrap">
        {vendor.phone}
      </span>
    </td>

    <td className={truncatingCellClass}>
      <span className="block font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
        {VENDOR_CATEGORY_LABELS[vendor.category]}
      </span>
      <span
        title={vendor.location}
        className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 min-w-0"
      >
        <MapPin className="w-3 h-3 shrink-0 text-slate-400" aria-hidden="true" />
        <span className="truncate">{vendor.location}</span>
      </span>
    </td>

    <td className={bodyCellClass}>
      <TerritoryCell vendor={vendor} onEdit={onEditTerritories} />
    </td>

    <td className={`${bodyCellClass} text-right whitespace-nowrap`}>
      <span className="block font-semibold text-slate-900 dark:text-white tabular-nums">{vendor.toursCompleted}</span>
      {vendor.ratingAvg > 0 ? (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
          <Star className="w-3 h-3 fill-current" aria-hidden="true" />
          {vendor.ratingAvg.toFixed(1)}
        </span>
      ) : (
        <span className="block text-[11px] text-slate-400 mt-0.5">No ratings</span>
      )}
    </td>

    <td className={`${bodyCellClass} text-right whitespace-nowrap font-semibold text-slate-800 dark:text-slate-200 tabular-nums`}>
      {vendor.commissionPercent}%
    </td>

    <td className={bodyCellClass}>
      <StatusBadge status={vendor.status} />
      <PortalLoginLabel vendor={vendor} />
    </td>

    <td className={`${bodyCellClass} text-right`}>
      <div className="flex items-center justify-end gap-1">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onOpenDetails();
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          View
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
          aria-label={`Delete ${vendor.businessName}`}
          title="Delete vendor"
          className="p-1.5 rounded-[4px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </td>
  </tr>
);

const TableBody: React.FC<VendorsTableProps> = ({
  vendors,
  isLoading,
  errorMessage,
  onRetry,
  hasActiveFilters,
  onClearFilters,
  onRegister,
  onOpenDetails,
  onEditTerritories,
  onDelete,
}) => {
  if (isLoading) {
    return <LoadingState message="Loading vendor partners..." />;
  }
  if (errorMessage) {
    return <ErrorState title="Could not load vendor partners" message={errorMessage} onRetry={onRetry} />;
  }
  if (vendors.length === 0) {
    return hasActiveFilters ? (
      <EmptyState
        icon={<Building aria-hidden="true" />}
        title="No vendors match these filters"
        description="Try a different search, or clear the filters to see every vendor partner."
        actionLabel="Clear filters"
        onAction={onClearFilters}
      />
    ) : (
      <EmptyState
        icon={<Building aria-hidden="true" />}
        title="No vendor partners yet"
        description="Register your first local partner to start sharing leads with them."
        actionLabel="Register Vendor"
        onAction={onRegister}
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[920px] text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <th className={`${headerCellClass} w-[22%]`}>Vendor Partner</th>
            <th className={`${headerCellClass} w-[15%]`}>Contact</th>
            <th className={`${headerCellClass} w-[15%]`}>Category & City</th>
            <th className={headerCellClass}>Territories</th>
            <th className={`${headerCellClass} text-right`}>Tours</th>
            <th className={`${headerCellClass} text-right`}>Commission</th>
            <th className={headerCellClass}>Status</th>
            <th className={`${headerCellClass} text-right`}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {vendors.map((vendor) => (
            <VendorRow
              key={vendor.id}
              vendor={vendor}
              onOpenDetails={() => onOpenDetails(vendor.id)}
              onEditTerritories={() => onEditTerritories(vendor)}
              onDelete={() => onDelete(vendor)}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const VendorsTable: React.FC<VendorsTableProps> = (props) => {
  const { page, pageSize, total, totalPages, isLoading, errorMessage, onPageChange } = props;
  const showPagination = !isLoading && !errorMessage && total > 0;

  return (
    <div className="rounded-[4px] border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Vendor Partners</h3>
        {!isLoading && !errorMessage && (
          <span className="text-xs text-slate-500 dark:text-slate-400">
            · {total} {total === 1 ? 'record' : 'records'}
          </span>
        )}
      </div>

      <TableBody {...props} />

      {showPagination && (
        <PaginationBar
          page={page}
          totalPages={totalPages}
          total={total}
          pageSize={pageSize}
          onPageChange={onPageChange}
          itemLabel="vendor partners"
        />
      )}
    </div>
  );
};
