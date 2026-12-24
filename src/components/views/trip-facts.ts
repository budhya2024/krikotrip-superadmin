import type { TripFacts } from '../../api/packages';

type TripFactKey = keyof TripFacts;

export type TripFactsForm = Record<TripFactKey, string>;

interface TripFactField {
  key: TripFactKey;
  label: string;
  placeholder: string;
}

export const TRIP_FACT_FIELDS: readonly TripFactField[] = [
  { key: 'groupSize', label: 'Group Size', placeholder: 'e.g. 2-12 travelers' },
  { key: 'languages', label: 'Languages', placeholder: 'e.g. English, Hindi' },
  { key: 'bestSeason', label: 'Best Season', placeholder: 'e.g. Oct - May' },
  { key: 'meals', label: 'Meals', placeholder: 'e.g. Breakfast & Dinner' },
  { key: 'transport', label: 'Transportation', placeholder: 'e.g. Private cab, ferry' },
  { key: 'ageRange', label: 'Age Range', placeholder: 'e.g. 5-65 years' },
  { key: 'petPolicy', label: 'Pets', placeholder: 'e.g. Pets not allowed' },
  { key: 'departureTime', label: 'Departure Time', placeholder: 'e.g. 8:00 am - 8:30 am' },
  { key: 'startingPoint', label: 'Starting Point', placeholder: 'e.g. Port Blair Airport' },
  { key: 'endingPoint', label: 'Ending Point', placeholder: 'e.g. Port Blair Airport' },
];

export const EMPTY_TRIP_FACTS: TripFactsForm = {
  groupSize: '',
  languages: '',
  bestSeason: '',
  meals: '',
  transport: '',
  ageRange: '',
  petPolicy: '',
  departureTime: '',
  startingPoint: '',
  endingPoint: '',
};

export const toTripFactsForm = (facts: TripFacts): TripFactsForm => ({
  ...EMPTY_TRIP_FACTS,
  ...facts,
  groupSize: facts.groupSize || '2-12 travelers',
  languages: facts.languages || 'English, Hindi',
  bestSeason: facts.bestSeason || 'Oct - May',
});

export const toTripFactsPayload = (form: TripFactsForm): TripFacts =>
  TRIP_FACT_FIELDS.reduce<TripFacts>((facts, { key }) => {
    const value = form[key].trim();
    return value ? { ...facts, [key]: value } : facts;
  }, {});
