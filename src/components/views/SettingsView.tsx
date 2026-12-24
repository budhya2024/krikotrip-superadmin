import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  Bell,
  Building,
  CheckCircle,
  Eye,
  EyeOff,
  Globe,
  ImageIcon,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Moon,
  Save,
  Share2,
  Shield,
  Sun,
  User,
  type LucideIcon,
} from 'lucide-react';
import type { ThemeMode } from '../../types';
import { useTheme } from '../../context/use-theme';
import { useAuth } from '../../auth/use-auth';
import { ApiError, toUserMessage } from '../../lib/api-error';
import {
  changeAdminPassword,
  confirmAdminEmailChange,
  requestAdminEmailChange,
} from '../../api/auth';
import { updateAdminProfile, type AdminUser } from '../../api/admin';
import { uploadAdminImage } from '../../api/media';
import {
  useAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
  type AdminSettings,
  type HomeStatItem,
  type LoyaltyConfig,
  type LoyaltyTierConfig,
  type UpdateAdminSettingsInput,
} from '../../api/settings';
import { ErrorState, LoadingState } from '../common/StateViews';
import brandLogo from '../../assets/images/brand-logo.png';

type SettingsTab = 'profile-security' | 'appearance' | 'agency' | 'loyalty';

type FieldTone = 'default' | 'inset' | 'locked';

interface FormStatus {
  tone: 'success' | 'error';
  message: string;
}

interface SelectOption {
  value: string;
  label: string;
}

interface PasswordRule {
  label: string;
  error: string;
  isMet: (password: string, confirmation: string) => boolean;
}

interface ThemeOption {
  mode: ThemeMode;
  title: string;
  description: string;
  icon: LucideIcon;
  iconClass: string;
  activeCardClass: string;
  activeBadgeClass: string;
  descriptionClass: string;
  preview: { frame: string; bar: string; accent: string; field: string; fieldLine: string };
}

type AgencyToggleKey = 'emailNotifications' | 'autoApproveVerified';

interface AgencyFormState {
  agencyName: string;
  tagline: string;
  contactEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  address: string;
  mapEmbedUrl: string;
  currency: string;
  timezone: string;
  emailNotifications: boolean;
  autoApproveVerified: boolean;
  socialLinks: Record<string, string>;
  homeStats: HomeStatItem[];
}

interface TierCard {
  tier: LoyaltyTierConfig['tier'];
  title: string;
  badge: string;
  note: string;
  isLocked: boolean;
}

const SUCCESS_NOTICE_MS = 3000;
const ADMIN_PASSWORD_MIN_LENGTH = 14;
const ADMIN_PASSWORD_MAX_LENGTH = 128;
const AVATAR_MAX_BYTES = 10 * 1024 * 1024;
const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const settingsTabs: ReadonlyArray<{ id: SettingsTab; label: string; icon: LucideIcon }> = [
  { id: 'profile-security', label: 'Profile & Password', icon: User },
  { id: 'appearance', label: 'Theme & Logo', icon: Sun },
  { id: 'agency', label: 'Agency & Currency', icon: Building },
  { id: 'loyalty', label: 'Loyalty & Tiers', icon: Award },
];

const fieldBaseClass = 'w-full p-2.5 text-xs sm:text-sm rounded-[4px] border outline-none';

const fieldToneClasses: Record<FieldTone, string> = {
  default: 'bg-slate-50 border-slate-200 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white',
  inset: 'bg-white border-slate-200 text-slate-900 dark:bg-slate-900 dark:border-slate-700 dark:text-white',
  locked:
    'opacity-70 cursor-not-allowed bg-slate-100 border-slate-200 text-slate-500 dark:bg-slate-800/50 dark:border-slate-700 dark:text-slate-400',
};

const passwordInputClass =
  'w-full pr-10 pl-3 py-2 text-xs sm:text-sm rounded-[4px] border outline-none bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:focus:border-blue-500';

const primaryButtonClass =
  'flex items-center gap-2 rounded-[4px] text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed';

const linkButtonClass =
  'text-xs font-semibold hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline';

const avatarFrameClass = 'w-16 h-16 rounded-full ring-4 ring-blue-500/20 shrink-0';

const roleLabels: Record<AdminUser['role'], string> = {
  super_admin: 'Super Admin',
};

const passwordRules: readonly PasswordRule[] = [
  {
    label: `Minimum ${ADMIN_PASSWORD_MIN_LENGTH} characters long`,
    error: `New password must be at least ${ADMIN_PASSWORD_MIN_LENGTH} characters long.`,
    isMet: (password) => password.length >= ADMIN_PASSWORD_MIN_LENGTH,
  },
  {
    label: 'Includes a lowercase letter',
    error: 'New password must include a lowercase letter.',
    isMet: (password) => /[a-z]/.test(password),
  },
  {
    label: 'Includes an uppercase letter',
    error: 'New password must include an uppercase letter.',
    isMet: (password) => /[A-Z]/.test(password),
  },
  {
    label: 'Includes a number',
    error: 'New password must include a number.',
    isMet: (password) => /[0-9]/.test(password),
  },
  {
    label: 'Includes a special character',
    error: 'New password must include a special character.',
    isMet: (password) => /[^a-zA-Z0-9]/.test(password),
  },
  {
    label: 'Passwords match',
    error: 'New password and confirmation password do not match.',
    isMet: (password, confirmation) => password !== '' && password === confirmation,
  },
];

const themeOptions: readonly ThemeOption[] = [
  {
    mode: 'light',
    title: 'Light Theme',
    description: 'Clean crisp white and royal blue palette, ideal for daylight hours.',
    icon: Sun,
    iconClass: 'text-amber-500',
    activeCardClass: 'border-blue-600 bg-blue-50/50 shadow-xs',
    activeBadgeClass: 'text-blue-600 bg-blue-100',
    descriptionClass: 'text-slate-500',
    preview: {
      frame: 'bg-white border-slate-200',
      bar: 'bg-slate-200',
      accent: 'bg-blue-600',
      field: 'bg-slate-50 border-slate-100',
      fieldLine: 'bg-slate-300',
    },
  },
  {
    mode: 'dark',
    title: 'Dark Theme',
    description: 'Deep midnight slate and glowing blue accents, easy on the eyes in low light.',
    icon: Moon,
    iconClass: 'text-blue-400',
    activeCardClass: 'border-blue-500 bg-slate-800/80 shadow-xs',
    activeBadgeClass: 'text-blue-400 bg-blue-950 border border-blue-800',
    descriptionClass: 'text-slate-400',
    preview: {
      frame: 'bg-slate-900 border-slate-700',
      bar: 'bg-slate-700',
      accent: 'bg-blue-500',
      field: 'bg-slate-800 border-slate-700',
      fieldLine: 'bg-slate-600',
    },
  },
];

const currencyOptions: readonly SelectOption[] = [
  { value: 'INR', label: 'INR (₹) - Indian Rupee' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (€)' },
  { value: 'GBP', label: 'GBP (£)' },
  { value: 'AED', label: 'AED (د.إ)' },
];

const timezoneOptions: readonly SelectOption[] = [
  { value: 'Asia/Kolkata', label: 'UTC+5:30 (India Standard)' },
  { value: 'America/New_York', label: 'UTC-5 (Eastern Time)' },
  { value: 'Europe/London', label: 'UTC+0 (London, GMT)' },
  { value: 'Europe/Paris', label: 'UTC+1 (Central European)' },
  { value: 'Asia/Dubai', label: 'UTC+4 (Dubai)' },
];

const socialLinkFields: ReadonlyArray<{ platform: string; label: string; placeholder: string }> = [
  { platform: 'facebook', label: 'Facebook URL', placeholder: 'https://facebook.com/krikotrip' },
  { platform: 'instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/krikotrip' },
  { platform: 'youtube', label: 'YouTube Channel URL', placeholder: 'https://youtube.com/@krikotrip' },
  { platform: 'pinterest', label: 'Pinterest URL', placeholder: 'https://pinterest.com/krikotrip' },
];

const agencyToggles: ReadonlyArray<{ key: AgencyToggleKey; title: string; description: string }> = [
  {
    key: 'emailNotifications',
    title: 'Admin Email Notifications',
    description: 'Email the support address whenever a new booking enquiry or callback request arrives.',
  },
  {
    key: 'autoApproveVerified',
    title: 'Auto-Approve Verified Reviews',
    description: 'Automatically approve and publish reviews submitted by customers with verified completed bookings.',
  },
];

const defaultLoyaltyConfig: LoyaltyConfig = {
  pointValuePaise: 100,
  earnPercent: 1,
  redeemMaxPercentOfOrder: 100,
  tiers: [
    { tier: 'silver_explorer', minLifetimePoints: 0 },
    { tier: 'gold_explorer', minLifetimePoints: 1000 },
    { tier: 'platinum_elite', minLifetimePoints: 5000 },
  ],
  signupBonusPoints: 0,
};

const tierCards: readonly TierCard[] = [
  {
    tier: 'silver_explorer',
    title: 'Silver Explorer',
    badge: 'Default',
    note: 'Entry-level tier assigned upon customer account creation.',
    isLocked: true,
  },
  {
    tier: 'gold_explorer',
    title: 'Gold Explorer',
    badge: 'Tier 2',
    note: 'Unlocked after accumulating threshold lifetime points.',
    isLocked: false,
  },
  {
    tier: 'platinum_elite',
    title: 'Platinum Elite',
    badge: 'Top Tier',
    note: 'Premium recognition for top-spending frequent travelers.',
    isLocked: false,
  },
];

const authErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof ApiError && error.message ? error.message : fallback;

const withCurrentOption = (options: readonly SelectOption[], current: string): readonly SelectOption[] =>
  current === '' || options.some((option) => option.value === current)
    ? options
    : [...options, { value: current, label: current }];

const avatarFileProblem = (file: File): string | null => {
  if (!AVATAR_MIME_TYPES.includes(file.type)) return 'Choose a JPG, PNG or WebP image.';
  if (file.size > AVATAR_MAX_BYTES) return 'Avatar photo exceeds 10MB limit.';
  return null;
};

const readNumber = (raw: string, fallback: number): number => {
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toAgencyForm = (settings: AdminSettings): AgencyFormState => ({
  agencyName: settings.agencyName,
  tagline: settings.tagline ?? '',
  contactEmail: settings.contactEmail,
  supportPhone: settings.supportPhone,
  whatsappNumber: settings.whatsappNumber ?? '',
  address: settings.address ?? '',
  mapEmbedUrl: settings.mapEmbedUrl ?? '',
  currency: settings.currency,
  timezone: settings.timezone,
  emailNotifications: settings.emailNotifications,
  autoApproveVerified: settings.reviewConfig.autoApproveVerified,
  socialLinks: settings.socialLinks,
  homeStats: settings.homeStats,
});

const toAgencyUpdate = (form: AgencyFormState): UpdateAdminSettingsInput => ({
  agencyName: form.agencyName,
  tagline: form.tagline.trim() || null,
  contactEmail: form.contactEmail,
  supportPhone: form.supportPhone,
  whatsappNumber: form.whatsappNumber.trim() || null,
  address: form.address.trim() || null,
  mapEmbedUrl: form.mapEmbedUrl.trim() || null,
  currency: form.currency,
  timezone: form.timezone,
  emailNotifications: form.emailNotifications,
  reviewConfig: { autoApproveVerified: form.autoApproveVerified },
  socialLinks: form.socialLinks,
  homeStats: form.homeStats,
});

const toLoyaltyForm = (config: LoyaltyConfig): LoyaltyConfig => ({
  pointValuePaise:
    typeof config.pointValuePaise === 'number' ? config.pointValuePaise : defaultLoyaltyConfig.pointValuePaise,
  earnPercent: typeof config.earnPercent === 'number' ? config.earnPercent : defaultLoyaltyConfig.earnPercent,
  redeemMaxPercentOfOrder:
    typeof config.redeemMaxPercentOfOrder === 'number'
      ? config.redeemMaxPercentOfOrder
      : defaultLoyaltyConfig.redeemMaxPercentOfOrder,
  tiers:
    Array.isArray(config.tiers) && config.tiers.length === tierCards.length ? config.tiers : defaultLoyaltyConfig.tiers,
  signupBonusPoints:
    typeof config.signupBonusPoints === 'number' ? config.signupBonusPoints : defaultLoyaltyConfig.signupBonusPoints,
});

const useFormStatus = () => {
  const [status, setStatus] = useState<FormStatus | null>(null);
  const hideTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(hideTimerRef.current), []);

  const show = (next: FormStatus | null) => {
    window.clearTimeout(hideTimerRef.current);
    setStatus(next);
    if (next?.tone === 'success') {
      hideTimerRef.current = window.setTimeout(() => setStatus(null), SUCCESS_NOTICE_MS);
    }
  };

  return {
    status,
    showSuccess: (message: string) => show({ tone: 'success', message }),
    showError: (message: string) => show({ tone: 'error', message }),
    clearStatus: () => show(null),
  };
};

const StatusNotice = ({ status }: { status: FormStatus | null }) => {
  if (!status) return null;
  const isError = status.tone === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`p-3.5 rounded-[4px] border flex items-center gap-2.5 text-xs font-semibold ${isError
        ? 'bg-rose-50 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
        : 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800'
        }`}
    >
      {isError ? (
        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
      ) : (
        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
      )}
      <span>{status.message}</span>
    </div>
  );
};

interface SettingsCardProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  aside?: ReactNode;
  spacing?: 'roomy' | 'snug';
  children: ReactNode;
}

const SettingsCard = ({ icon: Icon, title, subtitle, aside, spacing = 'roomy', children }: SettingsCardProps) => (
  <div
    className={`p-5 rounded-[4px] border ${spacing === 'roomy' ? 'space-y-5' : 'space-y-4'} bg-white border-slate-200 text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-white`}
  >
    <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-2.5">
        <Icon className="w-5 h-5 text-blue-600" />
        <div>
          <h3 className="font-semibold text-base">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>
      {aside}
    </div>
    {children}
  </div>
);

interface InsetCardProps {
  title: string;
  badge?: string;
  footnote?: string;
  children: ReactNode;
}

const InsetCard = ({ title, badge, footnote, children }: InsetCardProps) => (
  <div className="p-4 rounded-[4px] border bg-slate-50 border-slate-200 dark:bg-slate-800/60 dark:border-slate-700">
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</span>
      {badge && (
        <span className="text-xs px-2 py-0.5 rounded-[4px] bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-medium">
          {badge}
        </span>
      )}
    </div>
    {children}
    {footnote && <p className="text-xs text-slate-500 mt-2.5">{footnote}</p>}
  </div>
);

const FieldLabel = ({ htmlFor, text }: { htmlFor: string; text: string }) => (
  <label htmlFor={htmlFor} className="block font-semibold mb-1 text-slate-700 dark:text-slate-300 text-xs">
    {text}
  </label>
);

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  label: string;
  hint?: string;
  tone?: FieldTone;
  containerClassName?: string;
}

const TextField = ({ label, hint, tone = 'default', containerClassName, ...inputProps }: TextFieldProps) => {
  const id = useId();
  return (
    <div className={containerClassName}>
      <FieldLabel htmlFor={id} text={label} />
      <input {...inputProps} id={id} className={`${fieldBaseClass} ${fieldToneClasses[tone]}`} />
      {hint && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{hint}</p>}
    </div>
  );
};

interface SelectFieldProps {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
}

const SelectField = ({ label, value, options, onChange }: SelectFieldProps) => {
  const id = useId();
  return (
    <div>
      <FieldLabel htmlFor={id} text={label} />
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${fieldBaseClass} ${fieldToneClasses.default}`}
      >
        {withCurrentOption(options, value).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: 'current-password' | 'new-password';
  widthClass?: string;
}

const PasswordField = ({ label, value, onChange, placeholder, autoComplete, widthClass = '' }: PasswordFieldProps) => {
  const id = useId();
  const [isVisible, setIsVisible] = useState(false);
  return (
    <div>
      <FieldLabel htmlFor={id} text={label} />
      <div className={`relative ${widthClass}`}>
        <input
          id={id}
          type={isVisible ? 'text' : 'password'}
          required
          maxLength={ADMIN_PASSWORD_MAX_LENGTH}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={passwordInputClass}
        />
        <button
          type="button"
          onClick={() => setIsVisible(!isVisible)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          title={isVisible ? 'Hide password' : 'Show password'}
          aria-label={isVisible ? 'Hide password' : 'Show password'}
        >
          {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};

interface ToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const ToggleRow = ({ title, description, checked, onChange }: ToggleRowProps) => (
  <label className="flex items-start gap-3 p-3 rounded-[4px] bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      className="w-4 h-4 mt-0.5 shrink-0 accent-blue-600 cursor-pointer"
    />
    <span className="space-y-1">
      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">{title}</span>
      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">{description}</span>
    </span>
  </label>
);

interface SubmitButtonProps {
  icon: LucideIcon;
  label: string;
  sizeClass: string;
  isPending?: boolean;
  disabled?: boolean;
}

const SubmitButton = ({ icon: Icon, label, sizeClass, isPending = false, disabled = false }: SubmitButtonProps) => (
  <button type="submit" disabled={isPending || disabled} className={`${primaryButtonClass} ${sizeClass}`}>
    {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
    <span>{label}</span>
  </button>
);

interface AvatarRowProps {
  name: string;
  avatarUrl: string | null;
  uploadProgress: number | null;
  isBusy: boolean;
  onSelect: (file: File) => void;
  onRemove: () => void;
}

const AvatarRow = ({ name, avatarUrl, uploadProgress, isBusy, onSelect, onRemove }: AvatarRowProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) onSelect(file);
  };

  return (
    <div className="flex items-center gap-4 p-3 rounded-[4px] bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
      <div className="relative shrink-0">
        {avatarUrl ? (
          <img src={avatarUrl} alt={name} className={`${avatarFrameClass} object-cover`} />
        ) : (
          <div className={`${avatarFrameClass} bg-blue-600 text-white text-xl font-bold flex items-center justify-center`}>
            {(name.trim() || 'A').charAt(0).toUpperCase()}
          </div>
        )}
        {uploadProgress !== null && (
          <div className="absolute inset-0 rounded-full bg-slate-950/60 flex items-center justify-center text-[11px] font-semibold text-white">
            {uploadProgress}%
          </div>
        )}
      </div>
      <div className="space-y-1">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">Profile Avatar Photo</span>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Displayed in the top navigation bar and sidebar. JPG, PNG or WebP up to 10MB.
        </p>
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            className={`${linkButtonClass} text-blue-600`}
          >
            {avatarUrl ? 'Change Photo' : 'Upload Photo'}
          </button>
          {avatarUrl && (
            <button type="button" disabled={isBusy} onClick={onRemove} className={`${linkButtonClass} text-rose-600`}>
              Remove Photo
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept={AVATAR_MIME_TYPES.join(',')}
          className="hidden"
          onChange={handleFileChange}
        />
      </div>
    </div>
  );
};

interface ProfileCardProps {
  adminUser: AdminUser;
  refreshSession: () => Promise<void>;
}

const ProfileCard = ({ adminUser, refreshSession }: ProfileCardProps) => {
  const [name, setName] = useState(adminUser.name);
  const [phone, setPhone] = useState(adminUser.phone ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isRemovingAvatar, setIsRemovingAvatar] = useState(false);
  const { status, showSuccess, showError, clearStatus } = useFormStatus();

  const updateAvatar = async (avatarMediaId: string | null, successMessage: string) => {
    await updateAdminProfile({ avatarMediaId });
    await refreshSession();
    showSuccess(successMessage);
  };

  const handleAvatarSelected = async (file: File) => {
    const problem = avatarFileProblem(file);
    if (problem) {
      showError(problem);
      return;
    }
    clearStatus();
    setUploadProgress(0);
    try {
      const uploaded = await uploadAdminImage(file, 'avatar', setUploadProgress);
      await updateAvatar(uploaded.id, 'Profile photo updated successfully!');
    } catch (error: unknown) {
      showError(toUserMessage(error));
    } finally {
      setUploadProgress(null);
    }
  };

  const handleAvatarRemove = async () => {
    clearStatus();
    setIsRemovingAvatar(true);
    try {
      await updateAvatar(null, 'Profile photo removed successfully!');
    } catch (error: unknown) {
      showError(toUserMessage(error));
    } finally {
      setIsRemovingAvatar(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearStatus();
    setIsSaving(true);
    const profileChanges = { name: name.trim(), phone: phone.trim() || null };
    try {
      await updateAdminProfile(profileChanges);
      await refreshSession();
      showSuccess('Admin profile changes saved successfully!');
    } catch (error: unknown) {
      showError(toUserMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SettingsCard
      icon={User}
      title="Super Administrator Profile"
      subtitle="Master account credentials for KrikoTrip management"
      aside={
        <span className="text-xs font-semibold px-2.5 py-1 rounded-[4px] bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
          Super Administrator
        </span>
      }
    >
      <StatusNotice status={status} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <AvatarRow
          name={name}
          avatarUrl={adminUser.avatarUrl}
          uploadProgress={uploadProgress}
          isBusy={uploadProgress !== null || isRemovingAvatar}
          onSelect={(file) => void handleAvatarSelected(file)}
          onRemove={() => void handleAvatarRemove()}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <TextField
            label="Admin Full Name"
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <TextField label="Primary Login Email" type="email" tone="locked" disabled value={adminUser.email} />
          <TextField
            label="Direct Phone Number"
            type="tel"
            maxLength={20}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
          <TextField label="Security Access Role" tone="locked" disabled value={roleLabels[adminUser.role]} />
        </div>

        <div className="flex justify-end pt-2">
          <SubmitButton icon={Save} label="Save Profile" sizeClass="px-5 py-2" isPending={isSaving} />
        </div>
      </form>
    </SettingsCard>
  );
};

const PasswordCard = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const { status, showSuccess, showError, clearStatus } = useFormStatus();

  const ruleChecks = passwordRules.map((rule) => ({
    ...rule,
    isSatisfied: rule.isMet(newPassword, confirmPassword),
  }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentPassword) {
      showError('Please enter your current admin password.');
      return;
    }
    const unmetRule = ruleChecks.find((rule) => !rule.isSatisfied);
    if (unmetRule) {
      showError(unmetRule.error);
      return;
    }
    clearStatus();
    setIsSaving(true);
    try {
      await changeAdminPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showSuccess('Admin password updated successfully! Future logins will require your new password.');
    } catch (error: unknown) {
      showError(
        error instanceof ApiError && error.statusCode === 401
          ? 'Current password is incorrect.'
          : authErrorMessage(error, 'Unable to update password. Please try again.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SettingsCard
      icon={Lock}
      title="Change Admin Password"
      subtitle="Ensure your account is using a long, random password to stay secure"
      aside={
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold">
          <KeyRound className="w-4 h-4 text-amber-500" />
          <span>Argon2id Hashed</span>
        </div>
      }
    >
      <StatusNotice status={status} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <PasswordField
          label="Current Password *"
          value={currentPassword}
          onChange={setCurrentPassword}
          placeholder="Enter current password"
          autoComplete="current-password"
          widthClass="max-w-md"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <PasswordField
            label="New Password *"
            value={newPassword}
            onChange={setNewPassword}
            placeholder={`At least ${ADMIN_PASSWORD_MIN_LENGTH} characters`}
            autoComplete="new-password"
          />
          <PasswordField
            label="Confirm New Password *"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Repeat new password"
            autoComplete="new-password"
          />
        </div>

        <div className="p-3 rounded-[4px] bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1 text-[11px] text-slate-500">
          <div className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-blue-600" />
            <span>Password Security Guidelines:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">
            {ruleChecks.map((rule) => (
              <span key={rule.label} className={rule.isSatisfied ? 'text-emerald-600 font-semibold' : ''}>
                • {rule.label} {rule.isSatisfied ? '✓' : ''}
              </span>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <SubmitButton icon={KeyRound} label="Update Password" sizeClass="px-5 py-2.5" isPending={isSaving} />
        </div>
      </form>
    </SettingsCard>
  );
};

const EmailChangeCard = () => {
  const { adminUser, emailCodesEnabled, refreshSession } = useAuth();
  const [newEmail, setNewEmail] = useState('');
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<FormStatus | null>(null);

  const resetEmailChange = () => {
    setPendingEmail(null);
    setCode('');
    setNewEmail('');
  };

  const confirmChange = async (email: string) => {
    try {
      const user = await confirmAdminEmailChange(email, code.trim());
      await refreshSession();
      resetEmailChange();
      setStatus({ tone: 'success', message: `Your admin email is now ${user.email}.` });
    } catch (error: unknown) {
      setStatus({ tone: 'error', message: authErrorMessage(error, 'Invalid or expired code. Please try again.') });
    }
  };

  const requestChange = async () => {
    const targetEmail = newEmail.trim().toLowerCase();
    if (!targetEmail.includes('@')) {
      setStatus({ tone: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    if (targetEmail === adminUser?.email.toLowerCase()) {
      setStatus({ tone: 'error', message: 'New email cannot be the same as your current email.' });
      return;
    }
    try {
      await requestAdminEmailChange(targetEmail);
      setPendingEmail(targetEmail);
      setStatus({
        tone: 'success',
        message: `We sent a 6-digit code to ${targetEmail}. Enter it below to confirm the change.`,
      });
    } catch (error: unknown) {
      setStatus({
        tone: 'error',
        message: authErrorMessage(error, 'Unable to send the confirmation code. Please try again.'),
      });
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    setIsSubmitting(true);
    await (pendingEmail ? confirmChange(pendingEmail) : requestChange());
    setIsSubmitting(false);
  };

  return (
    <SettingsCard
      icon={Mail}
      title="Change Admin Email"
      subtitle={
        emailCodesEnabled ? 'Confirm the new address with a code sent to it' : 'Available once email delivery is set up'
      }
    >
      <StatusNotice status={status} />

      {emailCodesEnabled && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <TextField
            label="New Admin Email Address *"
            type="email"
            required
            placeholder="new-admin@krikotrips.com"
            tone={pendingEmail ? 'locked' : 'default'}
            disabled={pendingEmail !== null}
            value={pendingEmail ?? newEmail}
            onChange={(event) => setNewEmail(event.target.value)}
            hint="The change takes effect only after you enter the code sent to the new address."
            containerClassName="max-w-md"
          />

          {pendingEmail && (
            <div className="flex items-end gap-3">
              <TextField
                label="Confirmation Code *"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
                containerClassName="w-40"
              />
              <button type="button" onClick={resetEmailChange} className={`${linkButtonClass} text-blue-600 pb-3`}>
                Use a different email
              </button>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <SubmitButton
              icon={Mail}
              label={pendingEmail ? 'Confirm Email Change' : 'Send Confirmation Code'}
              sizeClass="px-5 py-2"
              isPending={isSubmitting}
              disabled={pendingEmail ? code.length !== 6 : !newEmail}
            />
          </div>
        </form>
      )}
    </SettingsCard>
  );
};

const ProfileSecurityTab = () => {
  const { adminUser, refreshSession } = useAuth();
  return (
    <div className="space-y-6">
      {adminUser && <ProfileCard adminUser={adminUser} refreshSession={refreshSession} />}
      <PasswordCard />
      <EmailChangeCard />
    </div>
  );
};

const ThemeOptionCard = ({ option, isActive, onSelect }: { option: ThemeOption; isActive: boolean; onSelect: () => void }) => {
  const Icon = option.icon;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`p-4 rounded-[4px] border-2 text-left cursor-pointer transition-all ${isActive ? option.activeCardClass : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
        }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${option.iconClass}`} />
          <span className="font-semibold text-sm">{option.title}</span>
        </div>
        {isActive ? (
          <span className={`text-xs font-bold px-2 py-0.5 rounded-[4px] ${option.activeBadgeClass}`}>Active</span>
        ) : (
          <span className="text-xs text-slate-400">Click to Select</span>
        )}
      </div>

      <div className={`p-3 rounded-[4px] border space-y-2 mb-2 ${option.preview.frame}`}>
        <div className="flex items-center justify-between">
          <span className={`w-16 h-2.5 rounded-full block ${option.preview.bar}`} />
          <span className={`w-6 h-2.5 rounded-full block ${option.preview.accent}`} />
        </div>
        <div className={`w-full h-8 rounded-[4px] border flex items-center px-2 ${option.preview.field}`}>
          <span className={`w-20 h-2 rounded-full ${option.preview.fieldLine}`} />
        </div>
      </div>

      <p className={`text-xs ${option.descriptionClass}`}>{option.description}</p>
    </button>
  );
};

const AppearanceTab = () => {
  const { theme, setTheme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="space-y-6">
      <SettingsCard
        icon={Sun}
        title="Appearance & Interface Theme"
        subtitle="Switch between Light and Dark interface colors across the entire super admin portal"
        aside={
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={toggleTheme}
            className="flex items-center gap-2.5 p-1.5 px-3 cursor-pointer transition-colors"
            title="Toggle Dark / Light Theme"
          >
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${isDark ? 'bg-blue-600' : 'bg-amber-400'
                }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${isDark ? 'translate-x-4' : 'translate-x-0'
                  }`}
              />
            </span>
            <span className="text-xs font-semibold">{isDark ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {themeOptions.map((option) => (
            <ThemeOptionCard
              key={option.mode}
              option={option}
              isActive={theme === option.mode}
              onSelect={() => setTheme(option.mode)}
            />
          ))}
        </div>
      </SettingsCard>

      <SettingsCard
        icon={ImageIcon}
        title="Brand Graphics & Assets"
        subtitle="Official logo active across the portal"
        spacing="snug"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InsetCard
            title="Main Agency Logo"
            badge="1777 × 524 PNG"
            footnote="Applied in Super Admin navigation sidebar header and public views."
          >
            <div className="bg-white dark:bg-slate-900 rounded-[4px] p-4 border border-slate-200 dark:border-slate-700 flex items-center justify-center min-h-[90px]">
              <img src={brandLogo} alt="KrikoTrip Official Logo" className="max-h-12 w-auto object-contain" />
            </div>
          </InsetCard>
        </div>
      </SettingsCard>
    </div>
  );
};

const AdminSettingsGate = ({ children }: { children: (settings: AdminSettings) => ReactNode }) => {
  const { data, isPending, error, refetch } = useAdminSettingsQuery();
  if (isPending) return <LoadingState message="Loading settings..." />;
  if (!data) {
    return <ErrorState title="Failed to load settings" message={toUserMessage(error)} onRetry={() => void refetch()} />;
  }
  return children(data);
};

const AgencySettingsForm = ({ settings }: { settings: AdminSettings }) => {
  const [form, setForm] = useState<AgencyFormState>(() => toAgencyForm(settings));
  const updateSettings = useUpdateAdminSettingsMutation();
  const { status, showSuccess, showError, clearStatus } = useFormStatus();

  const updateField = <Key extends keyof AgencyFormState>(key: Key, value: AgencyFormState[Key]) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const updateSocialLink = (platform: string, url: string) =>
    setForm((previous) => ({ ...previous, socialLinks: { ...previous.socialLinks, [platform]: url } }));

  const updateHomeStat = (index: number, field: 'label' | 'value', text: string) =>
    setForm((previous) => ({
      ...previous,
      homeStats: previous.homeStats.map((stat, statIndex) => (statIndex === index ? { ...stat, [field]: text } : stat)),
    }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearStatus();
    try {
      await updateSettings.mutateAsync(toAgencyUpdate(form));
      showSuccess('Agency profile and currency settings updated successfully!');
    } catch (error: unknown) {
      showError(toUserMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <StatusNotice status={status} />

      <SettingsCard
        icon={Building}
        title="Travel Agency Profile"
        subtitle="Company information for vouchers, invoices, and guest communications"
        spacing="snug"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <TextField
            label="Agency Brand Name"
            required
            maxLength={100}
            value={form.agencyName}
            onChange={(event) => updateField('agencyName', event.target.value)}
          />
          <TextField
            label="Tagline"
            maxLength={200}
            value={form.tagline}
            onChange={(event) => updateField('tagline', event.target.value)}
          />
          <TextField
            label="Support Email"
            type="email"
            required
            value={form.contactEmail}
            onChange={(event) => updateField('contactEmail', event.target.value)}
          />
          <TextField
            label="Official Phone"
            type="tel"
            required
            value={form.supportPhone}
            onChange={(event) => updateField('supportPhone', event.target.value)}
          />
          <TextField
            label="WhatsApp Number"
            type="tel"
            placeholder="+91 8250338715"
            value={form.whatsappNumber}
            onChange={(event) => updateField('whatsappNumber', event.target.value)}
          />
          <TextField
            label="Google Maps Embed URL"
            type="url"
            placeholder="https://www.google.com/maps/embed?pb=..."
            value={form.mapEmbedUrl}
            onChange={(event) => updateField('mapEmbedUrl', event.target.value)}
          />
        </div>

        <TextField
          label="Headquarters Address"
          maxLength={500}
          value={form.address}
          onChange={(event) => updateField('address', event.target.value)}
        />
      </SettingsCard>

      <SettingsCard
        icon={Globe}
        title="Currency & Timezone"
        subtitle="Default financial currency and agency operating hours"
        spacing="snug"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <SelectField
            label="Primary Currency"
            value={form.currency}
            options={currencyOptions}
            onChange={(value) => updateField('currency', value)}
          />
          <SelectField
            label="Timezone"
            value={form.timezone}
            options={timezoneOptions}
            onChange={(value) => updateField('timezone', value)}
          />
        </div>
      </SettingsCard>

      <SettingsCard
        icon={Bell}
        title="Automation & Notification Preferences"
        subtitle="Control admin enquiry alerts and automatic review approval"
        spacing="snug"
      >
        <div className="space-y-3">
          {agencyToggles.map((toggle) => (
            <ToggleRow
              key={toggle.key}
              title={toggle.title}
              description={toggle.description}
              checked={form[toggle.key]}
              onChange={(checked) => updateField(toggle.key, checked)}
            />
          ))}
        </div>
      </SettingsCard>

      <SettingsCard
        icon={Share2}
        title="Social Media Profiles"
        subtitle="Public social account URLs linked across the site footer and customer touchpoints"
        spacing="snug"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {socialLinkFields.map((field) => (
            <TextField
              key={field.platform}
              label={field.label}
              type="url"
              placeholder={field.placeholder}
              value={form.socialLinks[field.platform] ?? ''}
              onChange={(event) => updateSocialLink(field.platform, event.target.value)}
            />
          ))}
        </div>
      </SettingsCard>

      <SettingsCard
        icon={BarChart3}
        title="Homepage Statistics Bar"
        subtitle="4 trust metrics displayed prominently below the homepage search banner"
        spacing="snug"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {form.homeStats.map((stat, index) => (
            <InsetCard key={index} title={`Metric #${index + 1}`}>
              <div className="grid grid-cols-2 gap-2">
                <TextField
                  label="Display Value"
                  tone="inset"
                  required
                  maxLength={20}
                  placeholder="e.g. 1000+"
                  value={stat.value}
                  onChange={(event) => updateHomeStat(index, 'value', event.target.value)}
                />
                <TextField
                  label="Label Title"
                  tone="inset"
                  required
                  maxLength={40}
                  placeholder="e.g. Tour Completed"
                  value={stat.label}
                  onChange={(event) => updateHomeStat(index, 'label', event.target.value)}
                />
              </div>
            </InsetCard>
          ))}
        </div>
      </SettingsCard>

      <div className="flex justify-end">
        <SubmitButton
          icon={Save}
          label="Save Agency Settings"
          sizeClass="px-6 py-2.5"
          isPending={updateSettings.isPending}
        />
      </div>
    </form>
  );
};

const LoyaltySettingsForm = ({ settings }: { settings: AdminSettings }) => {
  const [config, setConfig] = useState<LoyaltyConfig>(() => toLoyaltyForm(settings.loyaltyConfig));
  const updateSettings = useUpdateAdminSettingsMutation();
  const { status, showSuccess, showError, clearStatus } = useFormStatus();

  const updateConfig = (changes: Partial<LoyaltyConfig>) => setConfig((previous) => ({ ...previous, ...changes }));

  const updateTierThreshold = (tier: LoyaltyTierConfig['tier'], points: number) =>
    setConfig((previous) => ({
      ...previous,
      tiers: previous.tiers.map((entry) => (entry.tier === tier ? { ...entry, minLifetimePoints: points } : entry)),
    }));

  const tierThreshold = (tier: LoyaltyTierConfig['tier']): number =>
    config.tiers.find((entry) => entry.tier === tier)?.minLifetimePoints ?? 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearStatus();
    try {
      await updateSettings.mutateAsync({ loyaltyConfig: config });
      showSuccess('Loyalty program rules, earn rates, and membership tiers updated successfully!');
    } catch (error: unknown) {
      showError(toUserMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <StatusNotice status={status} />

      <SettingsCard
        icon={Award}
        title="Point Valuation & Earning Rules"
        subtitle="Configure point redemption monetary value and automated earnings for completed trips"
        spacing="snug"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <TextField
            label="1 Point Value (₹) *"
            type="number"
            step="0.01"
            min="0.01"
            required
            value={config.pointValuePaise / 100}
            onChange={(event) =>
              updateConfig({ pointValuePaise: Math.max(1, Math.round(readNumber(event.target.value, 0) * 100)) })
            }
            hint={`Monetary value in rupees per loyalty point (${config.pointValuePaise} paise).`}
          />
          <TextField
            label="Earn Rate (%) *"
            type="number"
            step="0.1"
            min="0"
            max="100"
            required
            value={config.earnPercent}
            onChange={(event) => updateConfig({ earnPercent: readNumber(event.target.value, 0) })}
            hint="Percentage of completed booking final price credited as points."
          />
          <TextField
            label="Max Order Redemption (%) *"
            type="number"
            step="1"
            min="1"
            max="100"
            required
            value={config.redeemMaxPercentOfOrder}
            onChange={(event) =>
              updateConfig({
                redeemMaxPercentOfOrder: Math.min(100, Math.max(1, Math.round(readNumber(event.target.value, 100)))),
              })
            }
            hint="Maximum percentage of an order price that can be paid via points."
          />
        </div>

        <TextField
          label="Sign-up Bonus Points"
          type="number"
          step="1"
          min="0"
          value={config.signupBonusPoints}
          onChange={(event) =>
            updateConfig({ signupBonusPoints: Math.max(0, Math.round(readNumber(event.target.value, 0))) })
          }
          hint="Bonus points credited automatically when a new customer verifies their account."
          containerClassName="max-w-xs"
        />
      </SettingsCard>

      <SettingsCard
        icon={Shield}
        title="Membership Tier Thresholds"
        subtitle="Minimum lifetime points required to attain Silver, Gold, and Platinum status"
        spacing="snug"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {tierCards.map((card) => (
            <InsetCard key={card.tier} title={card.title} badge={card.badge} footnote={card.note}>
              <TextField
                label="Minimum Lifetime Points"
                type="number"
                min={card.isLocked ? undefined : '1'}
                required={!card.isLocked}
                disabled={card.isLocked}
                tone={card.isLocked ? 'locked' : 'inset'}
                value={tierThreshold(card.tier)}
                onChange={(event) => updateTierThreshold(card.tier, Math.round(readNumber(event.target.value, 0)))}
              />
            </InsetCard>
          ))}
        </div>
      </SettingsCard>

      <div className="flex justify-end">
        <SubmitButton
          icon={Save}
          label="Save Loyalty Settings"
          sizeClass="px-6 py-2.5"
          isPending={updateSettings.isPending}
        />
      </div>
    </form>
  );
};

export const SettingsView = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile-security');

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Settings & Admin Profile
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage your Super Admin credentials, password security, interface theme, and travel agency configurations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-[4px] border shrink-0 bg-slate-100 border-slate-200 dark:bg-slate-900 dark:border-slate-800">
          {settingsTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-semibold transition-all cursor-pointer ${activeTab === id
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'profile-security' && <ProfileSecurityTab />}
      {activeTab === 'appearance' && <AppearanceTab />}
      {activeTab === 'agency' && (
        <AdminSettingsGate>{(settings) => <AgencySettingsForm settings={settings} />}</AdminSettingsGate>
      )}
      {activeTab === 'loyalty' && (
        <AdminSettingsGate>{(settings) => <LoyaltySettingsForm settings={settings} />}</AdminSettingsGate>
      )}
    </div>
  );
};
