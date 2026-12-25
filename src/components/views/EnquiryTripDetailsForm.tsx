import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import { toast } from 'sonner';
import {
  useUpdateEnquiryTripDetailsMutation,
  type AdminEnquiryDetail,
  type TravellerGroupKey,
} from '../../api/enquiries';
import { toUserMessage } from '../../lib/api-error';
import { fromPaise, toPaise } from '../../lib/format';
import {
  DURATION_PREFERENCE_LABELS,
  ITINERARY_STYLE_LABELS,
  TRAVEL_MODE_LABELS,
  TRAVELLER_GROUPS,
  sumTravellers,
  travellerCountsOf,
  type TravellerCounts,
} from '../../lib/trip-preferences';
import { DrawerSection } from './EnquiryDrawerSection';
import { drawerInputClassName, drawerLabelClassName, textActionClassName } from './enquiry-drawer-styles';

const MAX_GROUP_COUNT = 50;

interface TripDetailsFormState {
  travelDate: string;
  returnDate: string;
  durationPreference: string;
  travelMode: string;
  itineraryStyle: string;
  travellers: TravellerCounts;
  originCity: string;
  budgetRupees: string;
  hotelCategory: string;
  mealPlan: string;
  pickupPoint: string;
}

const toFormState = (enquiry: AdminEnquiryDetail): TripDetailsFormState => ({
  travelDate: enquiry.travelDate ?? '',
  returnDate: enquiry.returnDate ?? '',
  durationPreference: enquiry.durationPreference ?? '',
  travelMode: enquiry.travelMode ?? '',
  itineraryStyle: enquiry.itineraryStyle ?? '',
  travellers: travellerCountsOf(enquiry),
  originCity: enquiry.originCity ?? '',
  budgetRupees: enquiry.budgetPaise === null ? '' : String(fromPaise(enquiry.budgetPaise)),
  hotelCategory: enquiry.hotelCategory ?? '',
  mealPlan: enquiry.mealPlan ?? '',
  pickupPoint: enquiry.pickupPoint ?? '',
});

type TripDetailsTextField = Exclude<keyof TripDetailsFormState, 'travellers'>;

const TRIP_DETAILS_TEXT_FIELDS: ReadonlyArray<TripDetailsTextField> = [
  'travelDate',
  'returnDate',
  'durationPreference',
  'travelMode',
  'itineraryStyle',
  'originCity',
  'budgetRupees',
  'hotelCategory',
  'mealPlan',
  'pickupPoint',
];

const isSameFormState = (first: TripDetailsFormState, second: TripDetailsFormState): boolean =>
  TRIP_DETAILS_TEXT_FIELDS.every((field) => first[field] === second[field]) &&
  TRAVELLER_GROUPS.every((group) => first.travellers[group.key] === second.travellers[group.key]);

const optionKeyOf = <T extends string>(labels: Record<T, string>, value: string): T | null =>
  Object.keys(labels).find((key): key is T => key === value) ?? null;

const textOrNull = (value: string): string | null => value.trim() || null;

const parseGroupCount = (value: string): number => Math.min(MAX_GROUP_COUNT, Math.max(0, parseInt(value, 10) || 0));

const parseBudgetPaise = (rupees: string): number | null | 'invalid' => {
  if (rupees.trim() === '') return null;
  const amount = Number(rupees);
  return Number.isFinite(amount) && amount >= 0 ? toPaise(amount) : 'invalid';
};

const FieldLabel: React.FC<{ htmlFor: string; children: React.ReactNode }> = ({ htmlFor, children }) => (
  <label htmlFor={htmlFor} className={`${drawerLabelClassName} mb-1`}>
    {children}
  </label>
);

const GroupHeading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="sm:col-span-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
    {children}
  </p>
);

const PreferenceSelect: React.FC<{
  id: string;
  label: string;
  value: string;
  labels: Record<string, string>;
  onChange: (value: string) => void;
}> = ({ id, label, value, labels, onChange }) => (
  <div>
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={drawerInputClassName}>
      <option value="">Not set</option>
      {Object.entries(labels).map(([key, optionLabel]) => (
        <option key={key} value={key}>
          {optionLabel}
        </option>
      ))}
    </select>
  </div>
);

export const EnquiryTripDetailsForm: React.FC<{ enquiry: AdminEnquiryDetail }> = ({ enquiry }) => {
  const serverForm = toFormState(enquiry);
  const [syncedForm, setSyncedForm] = useState<TripDetailsFormState>(serverForm);
  const [form, setForm] = useState<TripDetailsFormState>(serverForm);
  if (!isSameFormState(serverForm, syncedForm)) {
    setSyncedForm(serverForm);
    if (isSameFormState(form, syncedForm)) {
      setForm(serverForm);
    }
  }
  const [formError, setFormError] = useState<string | null>(null);
  const updateTripDetailsMutation = useUpdateEnquiryTripDetailsMutation();
  const travellerTotal = sumTravellers(form.travellers);
  const fieldId = (name: string) => `trip-${enquiry.id}-${name}`;

  const setField = <K extends keyof TripDetailsFormState>(key: K, value: TripDetailsFormState[K]) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const setGroupCount = (group: TravellerGroupKey, value: string) =>
    setForm((previous) => ({
      ...previous,
      travellers: { ...previous.travellers, [group]: parseGroupCount(value) },
    }));

  const handleSave = async () => {
    const submittedForm = form;
    const budgetPaise = parseBudgetPaise(form.budgetRupees);
    if (travellerTotal < 1) {
      setFormError('Add at least one traveller.');
      return;
    }
    if (budgetPaise === 'invalid') {
      setFormError('Enter the budget as a positive amount in rupees, or leave it empty.');
      return;
    }
    setFormError(null);
    try {
      await updateTripDetailsMutation.mutateAsync({
        id: enquiry.id,
        travelDate: form.travelDate || null,
        returnDate: form.returnDate || null,
        durationPreference: optionKeyOf(DURATION_PREFERENCE_LABELS, form.durationPreference),
        travelMode: optionKeyOf(TRAVEL_MODE_LABELS, form.travelMode),
        itineraryStyle: optionKeyOf(ITINERARY_STYLE_LABELS, form.itineraryStyle),
        travellers: travellerTotal,
        ...form.travellers,
        originCity: textOrNull(form.originCity),
        budgetPaise,
        hotelCategory: textOrNull(form.hotelCategory),
        mealPlan: textOrNull(form.mealPlan),
        pickupPoint: textOrNull(form.pickupPoint),
      });
      setSyncedForm(submittedForm);
      toast.success('Trip details updated successfully!');
    } catch (error: unknown) {
      setFormError(toUserMessage(error));
    }
  };

  return (
    <DrawerSection
      icon={<MapPin className="w-4 h-4 text-blue-600" />}
      title="Trip Details"
      action={
        <button
          type="button"
          disabled={updateTripDetailsMutation.isPending}
          onClick={handleSave}
          className={textActionClassName}
        >
          {updateTripDetailsMutation.isPending ? 'Saving...' : 'Save Trip Details'}
        </button>
      }
    >
      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Update anything agreed with the guest on the call. Guest name, phone and email stay as the guest entered them.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <GroupHeading>Dates</GroupHeading>
        <div>
          <FieldLabel htmlFor={fieldId('travel-date')}>Travel Date</FieldLabel>
          <input
            id={fieldId('travel-date')}
            type="date"
            value={form.travelDate}
            onChange={(e) => setField('travelDate', e.target.value)}
            className={drawerInputClassName}
          />
        </div>
        <div>
          <FieldLabel htmlFor={fieldId('return-date')}>Return Date</FieldLabel>
          <input
            id={fieldId('return-date')}
            type="date"
            value={form.returnDate}
            min={form.travelDate || undefined}
            onChange={(e) => setField('returnDate', e.target.value)}
            className={drawerInputClassName}
          />
        </div>

        <GroupHeading>Travellers · {travellerTotal} in total</GroupHeading>
        <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {TRAVELLER_GROUPS.map((group) => (
            <div key={group.key}>
              <FieldLabel htmlFor={fieldId(group.key)}>
                {group.label} <span className="text-slate-400/80">({group.ageRange})</span>
              </FieldLabel>
              <input
                id={fieldId(group.key)}
                type="number"
                min={0}
                max={MAX_GROUP_COUNT}
                value={form.travellers[group.key]}
                onChange={(e) => setGroupCount(group.key, e.target.value)}
                className={drawerInputClassName}
              />
            </div>
          ))}
        </div>

        <GroupHeading>Trip Preferences</GroupHeading>
        <PreferenceSelect
          id={fieldId('duration')}
          label="Duration"
          value={form.durationPreference}
          labels={DURATION_PREFERENCE_LABELS}
          onChange={(value) => setField('durationPreference', value)}
        />
        <PreferenceSelect
          id={fieldId('travel-mode')}
          label="Travel Mode"
          value={form.travelMode}
          labels={TRAVEL_MODE_LABELS}
          onChange={(value) => setField('travelMode', value)}
        />
        <PreferenceSelect
          id={fieldId('itinerary-style')}
          label="Itinerary Style"
          value={form.itineraryStyle}
          labels={ITINERARY_STYLE_LABELS}
          onChange={(value) => setField('itineraryStyle', value)}
        />
        <div>
          <FieldLabel htmlFor={fieldId('origin-city')}>Starting City</FieldLabel>
          <input
            id={fieldId('origin-city')}
            type="text"
            maxLength={120}
            value={form.originCity}
            onChange={(e) => setField('originCity', e.target.value)}
            placeholder="e.g. Kolkata"
            className={drawerInputClassName}
          />
        </div>
        <div>
          <FieldLabel htmlFor={fieldId('budget')}>Guest Budget (₹)</FieldLabel>
          <input
            id={fieldId('budget')}
            type="number"
            min={0}
            step="any"
            value={form.budgetRupees}
            onChange={(e) => setField('budgetRupees', e.target.value)}
            placeholder="e.g. 60000"
            className={drawerInputClassName}
          />
        </div>

        <GroupHeading>Stay & Transfers</GroupHeading>
        <div>
          <FieldLabel htmlFor={fieldId('hotel')}>Hotel / Stay Category</FieldLabel>
          <input
            id={fieldId('hotel')}
            type="text"
            maxLength={100}
            value={form.hotelCategory}
            onChange={(e) => setField('hotelCategory', e.target.value)}
            placeholder="e.g. 4-Star Luxury Resort"
            className={drawerInputClassName}
          />
        </div>
        <div>
          <FieldLabel htmlFor={fieldId('meal-plan')}>Meal Plan</FieldLabel>
          <input
            id={fieldId('meal-plan')}
            type="text"
            maxLength={100}
            value={form.mealPlan}
            onChange={(e) => setField('mealPlan', e.target.value)}
            placeholder="e.g. MAP (Breakfast & Dinner)"
            className={drawerInputClassName}
          />
        </div>
        <div className="sm:col-span-2">
          <FieldLabel htmlFor={fieldId('pickup')}>Pickup Point / Transfers</FieldLabel>
          <input
            id={fieldId('pickup')}
            type="text"
            maxLength={200}
            value={form.pickupPoint}
            onChange={(e) => setField('pickupPoint', e.target.value)}
            placeholder="e.g. Airport Arrival Terminal"
            className={drawerInputClassName}
          />
        </div>
      </div>

      {formError && (
        <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {formError}
        </p>
      )}
    </DrawerSection>
  );
};
