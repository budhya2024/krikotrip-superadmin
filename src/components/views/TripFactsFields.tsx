import { useTheme } from '../../context/use-theme';
import { TRIP_FACT_FIELDS, type TripFactsForm } from './trip-facts';

interface TripFactsFieldsProps {
  value: TripFactsForm;
  onChange: (next: TripFactsForm) => void;
}

export function TripFactsFields({ value, onChange }: TripFactsFieldsProps) {
  const { theme } = useTheme();
  const inputClassName = `w-full p-2.5 text-sm rounded-[4px] border outline-none ${
    theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
  }`;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Trip Facts</h3>
        <p className="text-xs text-slate-500">
          These show in the facts box on the package page. Leave a field empty to hide it.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {TRIP_FACT_FIELDS.map(({ key, label, placeholder }) => (
          <div key={key}>
            <label
              htmlFor={`trip-fact-${key}`}
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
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
