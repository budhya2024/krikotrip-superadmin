import type {
  TravellerGroupKey,
  TripDurationPreference,
  TripItineraryStyle,
  TripTravelMode,
} from '../api/enquiries';

export const DURATION_PREFERENCE_LABELS: Record<TripDurationPreference, string> = {
  '3_4_days': '3-4 Days',
  '5_6_days': '5-6 Days',
  '7_8_days': '7-8 Days',
  '8_10_days': '8-10 Days',
};

export const TRAVEL_MODE_LABELS: Record<TripTravelMode, string> = {
  flights: 'Flights',
  train: 'Train',
};

export const ITINERARY_STYLE_LABELS: Record<TripItineraryStyle, string> = {
  relaxed: 'Relaxed',
  easy: 'Easy',
  balanced: 'Balanced',
  packed: 'Packed',
};

export const TRAVELLER_GROUPS: ReadonlyArray<{ key: TravellerGroupKey; label: string; ageRange: string }> = [
  { key: 'adults', label: 'Adults', ageRange: '18-60 yrs' },
  { key: 'children', label: 'Children', ageRange: '5-18 yrs' },
  { key: 'infants', label: 'Infants', ageRange: '0-5 yrs' },
  { key: 'seniors', label: 'Seniors', ageRange: '60+ yrs' },
];

export type TravellerCounts = Record<TravellerGroupKey, number>;

export const sumTravellers = (counts: TravellerCounts): number =>
  TRAVELLER_GROUPS.reduce((total, group) => total + counts[group.key], 0);

export const travellerCountsOf = (enquiry: {
  travellers: number;
  adults: number | null;
  children: number | null;
  infants: number | null;
  seniors: number | null;
}): TravellerCounts =>
  enquiry.adults === null || enquiry.children === null
    ? { adults: enquiry.travellers, children: 0, infants: 0, seniors: 0 }
    : {
        adults: enquiry.adults,
        children: enquiry.children,
        infants: enquiry.infants ?? 0,
        seniors: enquiry.seniors ?? 0,
      };
