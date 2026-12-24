import React from 'react';
import { Eye, EyeOff, ShieldAlert } from 'lucide-react';
import brandLogo from '../assets/images/brand-logo.png';

interface AuthShellProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  tabs?: React.ReactNode;
  children: React.ReactNode;
}

export const AuthShell: React.FC<AuthShellProps> = ({ icon, title, subtitle, tabs, children }) => (
  <div className="min-h-screen flex flex-col justify-center py-12 px-4 bg-slate-100/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
    <div className="w-full max-w-md mx-auto">
      <div className="flex justify-center mb-6">
        <img src={brandLogo} alt="KrikoTrip" className="h-10 w-auto object-contain" />
      </div>

      <div className="w-full rounded-[4px] border shadow-xs overflow-hidden bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <div className="px-5 py-4 border-b flex items-center gap-3 border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/90">
          <div className="w-10 h-10 rounded-[4px] bg-blue-600 text-white flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">{title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>

        {tabs}

        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  </div>
);

interface AuthTabOption<T extends string> {
  value: T;
  label: string;
}

interface AuthTabsProps<T extends string> {
  label: string;
  options: readonly AuthTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export const AuthTabs = <T extends string>({ label, options, value, onChange }: AuthTabsProps<T>) => (
  <div
    role="tablist"
    aria-label={label}
    className="flex items-center gap-1 px-5 border-b border-slate-200 dark:border-slate-800 select-none bg-slate-50/50 dark:bg-slate-900/50 text-xs font-semibold"
  >
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        role="tab"
        aria-selected={value === option.value}
        onClick={() => onChange(option.value)}
        className={`px-4 py-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${value === option.value
          ? 'border-blue-600 text-blue-600 dark:text-blue-400'
          : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export const AuthErrorAlert: React.FC<{ message: string }> = ({ message }) => (
  <div
    role="alert"
    className="mb-5 p-3 rounded-[4px] border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2"
  >
    <ShieldAlert className="w-4 h-4 shrink-0" />
    <span>{message}</span>
  </div>
);

export const AuthNotice: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="p-3 rounded-[4px] border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-xs text-blue-800 dark:text-blue-300">
    {children}
  </div>
);

interface AuthFieldProps {
  id: string;
  label: string;
  icon: React.ReactNode;
  error?: string;
  labelAction?: React.ReactNode;
  children: React.ReactNode;
}

export const AuthField: React.FC<AuthFieldProps> = ({ id, label, icon, error, labelAction, children }) => (
  <div>
    <div className="flex items-center justify-between mb-1.5">
      <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </label>
      {labelAction}
    </div>
    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 [&>svg]:w-4 [&>svg]:h-4">
        {icon}
      </div>
      {children}
    </div>
    {error && <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
  </div>
);

interface PasswordVisibilityToggleProps {
  isVisible: boolean;
  onToggle: () => void;
}

export const PasswordVisibilityToggle: React.FC<PasswordVisibilityToggleProps> = ({ isVisible, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-label={isVisible ? 'Hide password' : 'Show password'}
    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
  >
    {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
  </button>
);

export const ButtonSpinner: React.FC = () => (
  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
);
