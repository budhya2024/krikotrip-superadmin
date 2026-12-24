import { useTheme } from '../../context/use-theme';
import { TRIP_FACT_FIELDS, type TripFactsForm } from './trip-facts';

interface TripFactsFieldsProps {
  value: TripFactsForm;
  onChange: (next: TripFactsForm) => void;
}

export function TripFactsFields({ value, onChange }: TripFactsFieldsProps) {
  const { theme } = useTheme();
  const inputClassName = `w-full p-2 text-xs rounded-[4px] border outline-none ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`;

  return (
    <div className="p-4 rounded-[4px] border border-slate-200 dark:border-slate-800 space-y-3">
      <h4 className="font-semibold text-xs uppercase tracking-wider text-slate-500">Trip Facts</h4>
      <p className="text-[11px] text-slate-500">
        These show in the facts box on the package page. Leave a field empty to hide it.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {TRIP_FACT_FIELDS.map(({ key, label, placeholder }) => (
          <div key={key}>
            <label htmlFor={`trip-fact-${key}`} className="block text-xs font-medium text-slate-500 mb-1">
              {label}
            </label>
            <input
              id={`trip-fact-${key}`}
              type="text"
              value={value[key]}
              onChange={(e) => onChange({ ...value, [key]: e.target.value })}
              placeholder={placeholder}
              className={inputClassName}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
