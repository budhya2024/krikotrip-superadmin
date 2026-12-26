import React, { useState } from 'react';
import { toast } from 'sonner';
import { Building2, Send, Star } from 'lucide-react';
import {
  useBroadcastEnquiryMutation,
  type AdminEnquiryDetail,
  type AdminVendorOffer,
  type VendorBroadcastResult,
} from '../../api/enquiries';
import {
  useAssignVendorLeadMutation,
  useRecordVendorTourFeedbackMutation,
  useVendorsQuery,
  type AdminVendorItem,
} from '../../api/vendors';
import { toUserMessage } from '../../lib/api-error';
import { formatDateTime } from '../../lib/format';
import { formatTimeAgo } from '../../lib/time-ago';
import { VENDOR_OFFER_STATUS_BADGES, describeVendorLead, isOwnedByVendor, vendorLeadBadge } from '../../lib/vendor-leads';
import { DrawerSection } from './EnquiryDrawerSection';

const VENDOR_LOOKUP_LIMIT = 100;
const TOUR_RATING_STARS = [1, 2, 3, 4, 5];
const DEFAULT_TOUR_RATING = 5;
const VENDOR_COLLECTION_RESET_NOTICE =
  '"Vendor may collect payments" was turned off and the vendor payment parts now go to KrikoTrip. Turn it on again in Payments once agreed with the new partner.';

const pillClassName = 'inline-flex items-center px-2 py-0.5 rounded-[4px] font-semibold text-[10px]';

interface EnquiryVendorDispatchSectionProps {
  enquiry: AdminEnquiryDetail;
}

const isOpenEnquiry = (enquiry: AdminEnquiryDetail): boolean =>
  enquiry.status !== 'completed' && enquiry.status !== 'cancelled';

const isActiveVendor = (vendor: AdminVendorItem): boolean => vendor.status === 'active';

const coversDestination = (vendor: AdminVendorItem, destinationId: string | null): boolean =>
  isActiveVendor(vendor) && destinationId !== null && vendor.territories.some((territory) => territory.id === destinationId);

const vendorOptionLabel = (vendor: AdminVendorItem): string =>
  `${vendor.businessName} (${vendor.assignedDestinations.join(', ')})`;

const broadcastToastMessage = ({ sentCount }: VendorBroadcastResult): string =>
  `Lead sent to ${sentCount} destination ${sentCount === 1 ? 'vendor' : 'vendors'}.`;

const VendorOfferRow: React.FC<{ offer: AdminVendorOffer }> = ({ offer }) => {
  const badge = VENDOR_OFFER_STATUS_BADGES[offer.status];
  const lastActivityAt = offer.respondedAt ?? offer.sentAt;
  return (
    <li className="py-2 space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">{offer.vendorName}</span>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] text-slate-400" title={formatDateTime(lastActivityAt)}>
            {formatTimeAgo(lastActivityAt)}
          </span>
          <span className={`${pillClassName} ${badge.className}`}>{badge.label}</span>
        </div>
      </div>
      {offer.note && (
        <p className="text-[11px] text-slate-600 dark:text-slate-400 whitespace-pre-line break-words">{offer.note}</p>
      )}
    </li>
  );
};

export const EnquiryVendorDispatchSection: React.FC<EnquiryVendorDispatchSectionProps> = ({ enquiry }) => {
  const vendorsQuery = useVendorsQuery({ limit: VENDOR_LOOKUP_LIMIT });
  const vendors = vendorsQuery.data?.items ?? [];

  const assignVendorMutation = useAssignVendorLeadMutation();
  const broadcastMutation = useBroadcastEnquiryMutation();
  const recordVendorFeedbackMutation = useRecordVendorTourFeedbackMutation();

  const currentVendorId = enquiry.assignedVendorId ?? '';
  const [selectedVendorId, setSelectedVendorId] = useState(currentVendorId);
  const [syncedVendorId, setSyncedVendorId] = useState(currentVendorId);
  const [isConfirmingVendorRemoval, setIsConfirmingVendorRemoval] = useState(false);
  const [vendorActionError, setVendorActionError] = useState<string | null>(null);
  const [tourFeedbackRating, setTourFeedbackRating] = useState(DEFAULT_TOUR_RATING);
  const [tourFeedbackText, setTourFeedbackText] = useState('');

  if (currentVendorId !== syncedVendorId) {
    setSyncedVendorId(currentVendorId);
    setSelectedVendorId(currentVendorId);
    setIsConfirmingVendorRemoval(false);
  }

  const selectableVendors = vendors.filter((vendor) => isActiveVendor(vendor) || vendor.id === currentVendorId);
  const authorizedVendors = selectableVendors.filter((vendor) => coversDestination(vendor, enquiry.destinationId));
  const otherVendors = selectableVendors.filter((vendor) => !coversDestination(vendor, enquiry.destinationId));
  const selectedVendorName = vendors.find((vendor) => vendor.id === selectedVendorId)?.businessName ?? 'the partner';
  const currentVendorName = enquiry.assignedVendorName ?? 'the current partner';

  const vendorSelectionChanged = selectedVendorId !== currentVendorId;
  const removesVendor = vendorSelectionChanged && !selectedVendorId;
  const vendorButtonLabel = removesVendor ? 'Remove Partner' : currentVendorId ? 'Reassign Partner' : 'Assign Partner';
  const isTripOpen = isOpenEnquiry(enquiry);
  const canBroadcast = isTripOpen && !isOwnedByVendor(enquiry);

  const handleAssignVendor = async () => {
    if (!vendorSelectionChanged) return;
    if (removesVendor && !isConfirmingVendorRemoval) {
      setIsConfirmingVendorRemoval(true);
      return;
    }
    try {
      setVendorActionError(null);
      setIsConfirmingVendorRemoval(false);
      const result = await assignVendorMutation.mutateAsync({
        enquiryId: enquiry.id,
        input: { vendorId: selectedVendorId || null },
      });
      if (removesVendor) {
        toast.success('Vendor partner removed from this lead.');
      } else {
        toast.success(`Trip ${currentVendorId ? 'reassigned' : 'assigned'} to ${selectedVendorName}.`);
      }
      if (result.vendorCollectionReset) {
        toast.info(VENDOR_COLLECTION_RESET_NOTICE, { duration: 8000 });
      }
    } catch (error: unknown) {
      setVendorActionError(toUserMessage(error));
    }
  };

  const handleBroadcast = async () => {
    try {
      setVendorActionError(null);
      const result = await broadcastMutation.mutateAsync(enquiry.id);
      if (result.sentCount === 0) {
        toast.warning('No active vendor with portal access covers this destination. The lead is still waiting.');
      } else {
        toast.success(broadcastToastMessage(result));
      }
    } catch (error: unknown) {
      setVendorActionError(toUserMessage(error));
    }
  };

  const handleSubmitTourFeedback = async () => {
    try {
      setVendorActionError(null);
      await recordVendorFeedbackMutation.mutateAsync({
        enquiryId: enquiry.id,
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

  return (
    <DrawerSection
      icon={<Building2 className="w-4 h-4 text-blue-600" />}
      title="Vendor Partner Dispatch"
      className="text-xs"
    >
      <div className="p-3 rounded-[4px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-500">Vendor Lead Status:</span>
          <span className={`${pillClassName} ${vendorLeadBadge(enquiry).className}`}>{describeVendorLead(enquiry)}</span>
        </div>

        {canBroadcast && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
            <button
              type="button"
              disabled={!enquiry.destinationId || broadcastMutation.isPending}
              onClick={() => void handleBroadcast()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-blue-600 text-white font-semibold text-[11px] hover:bg-blue-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600"
            >
              <Send className="w-3 h-3" />
              {broadcastMutation.isPending ? 'Sending...' : 'Send to destination vendors'}
            </button>
            {!enquiry.destinationId && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                This lead has no destination, so no destination vendor can be matched. Assign a partner below instead.
              </p>
            )}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label
            htmlFor={`vendor-partner-${enquiry.id}`}
            className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
          >
            Assigned Vendor Partner
          </label>
          {isTripOpen ? (
            <button
              type="button"
              disabled={assignVendorMutation.isPending || !vendorSelectionChanged || isConfirmingVendorRemoval}
              onClick={() => void handleAssignVendor()}
              title={vendorSelectionChanged ? undefined : 'Pick a different vendor from the list first'}
              className={`text-[10px] font-semibold hover:underline cursor-pointer disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed ${removesVendor ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-blue-400'}`}
            >
              {assignVendorMutation.isPending ? 'Saving...' : vendorButtonLabel}
            </button>
          ) : (
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">This trip is closed.</span>
          )}
        </div>

        <select
          id={`vendor-partner-${enquiry.id}`}
          value={isTripOpen ? selectedVendorId : currentVendorId}
          disabled={!isTripOpen}
          onChange={(event) => {
            setIsConfirmingVendorRemoval(false);
            setSelectedVendorId(event.target.value);
          }}
          className="w-full px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <option value="">No vendor assigned</option>
          {authorizedVendors.length > 0 && (
            <optgroup label="Authorized Partners (covers this territory)">
              {authorizedVendors.map((vendor) => (
                <option key={vendor.id} value={vendor.id}>
                  ★ {vendorOptionLabel(vendor)}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Other Partners">
            {otherVendors.map((vendor) => (
              <option key={vendor.id} value={vendor.id}>
                {vendorOptionLabel(vendor)}
              </option>
            ))}
          </optgroup>
        </select>

        {isTripOpen && isConfirmingVendorRemoval && (
          <div className="mt-2 p-2.5 rounded-[4px] border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-[11px] space-y-2">
            <p className="text-rose-800 dark:text-rose-300">
              Remove {currentVendorName} from this lead? They can no longer work on this trip and it goes back to waiting
              for a vendor.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleAssignVendor()}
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

      {vendorActionError && <div className="text-[11px] text-rose-600 dark:text-rose-400">{vendorActionError}</div>}

      {enquiry.vendorOffers.length > 0 && (
        <div>
          <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Vendor responses</span>
          <ul className="px-3 rounded-[4px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700">
            {enquiry.vendorOffers.map((offer) => (
              <VendorOfferRow key={offer.vendorId} offer={offer} />
            ))}
          </ul>
        </div>
      )}

      {enquiry.status === 'completed' && enquiry.assignedVendorId && (
        <div className="p-3 rounded-[4px] bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              Vendor Partner Tour Feedback
            </span>
            <button
              type="button"
              disabled={recordVendorFeedbackMutation.isPending}
              onClick={() => void handleSubmitTourFeedback()}
              className="px-2.5 py-1 rounded-[4px] bg-amber-600 text-white font-semibold text-[10px] hover:bg-amber-700 cursor-pointer disabled:opacity-50"
            >
              {recordVendorFeedbackMutation.isPending ? 'Saving...' : 'Submit Tour Rating'}
            </button>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-500 mr-2">Tour Rating:</span>
            {TOUR_RATING_STARS.map((star) => (
              <button key={star} type="button" onClick={() => setTourFeedbackRating(star)} className="cursor-pointer">
                <Star
                  className={`w-4 h-4 ${star <= tourFeedbackRating ? 'fill-amber-500 text-amber-500' : 'text-slate-300 dark:text-slate-600'}`}
                />
              </button>
            ))}
          </div>

          <input
            type="text"
            value={tourFeedbackText}
            onChange={(event) => setTourFeedbackText(event.target.value)}
            placeholder="Tour feedback comments (e.g. Excellent driver and punctual pickup)"
            className="w-full px-2.5 py-1.5 rounded-[4px] border border-amber-200 dark:border-amber-900/60 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
          />
        </div>
      )}
    </DrawerSection>
  );
};
