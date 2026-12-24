import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Clock, KeyRound, Lock, Mail, XCircle } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { requestPasswordReset, resetPasswordWithCode } from '../api/auth';
import { useAuth } from '../auth/use-auth';
import {
  AuthErrorAlert,
  AuthField,
  AuthNotice,
  AuthShell,
  ButtonSpinner,
  PasswordVisibilityToggle,
} from '../auth/AuthCard';
import { authInputClass, authSubmitButtonClass, authTextButtonClass } from '../auth/auth-form-styles';
import { ApiError } from '../lib/api-error';

const RESEND_COOLDOWN_SECONDS = 30;
const MIN_PASSWORD_LENGTH = 14;

const PASSWORD_RULES = [
  { label: `${MIN_PASSWORD_LENGTH}+ characters`, test: (value: string) => value.length >= MIN_PASSWORD_LENGTH },
  { label: 'Uppercase (A-Z)', test: (value: string) => /[A-Z]/.test(value) },
  { label: 'Lowercase (a-z)', test: (value: string) => /[a-z]/.test(value) },
  { label: 'Number (0-9)', test: (value: string) => /[0-9]/.test(value) },
  { label: 'Special character (!@#$%^&*)', test: (value: string) => /[^A-Za-z0-9]/.test(value) },
] as const;

const emailStepSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Please enter a valid email address'),
});

type EmailStepValues = z.infer<typeof emailStepSchema>;

const resetStepSchema = z
  .object({
    otp: z.string().trim().min(4, 'Verification code is required'),
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number')
      .regex(/[^A-Za-z0-9]/, 'Password must contain at least one symbol'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetStepValues = z.infer<typeof resetStepSchema>;

const describeResetError = (error: unknown): string => {
  if (!(error instanceof ApiError)) return 'Unable to reset password. Please check your connection.';
  if (error.statusCode === 401) return 'Invalid or expired verification code.';
  if (error.statusCode === 429) return 'Too many attempts. Please try again later.';
  return error.message || 'Failed to reset password.';
};

const PasswordRuleChecklist = ({ password }: { password: string }) => (
  <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px] font-medium">
    {PASSWORD_RULES.map((rule, index) => {
      const passed = rule.test(password);
      return (
        <div
          key={rule.label}
          className={`flex items-center gap-1.5 ${index === PASSWORD_RULES.length - 1 ? 'col-span-2' : ''} ${
            passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
          }`}
        >
          {passed ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
          <span>{rule.label}</span>
        </div>
      );
    })}
  </div>
);

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { emailCodesEnabled, isLoading: isAuthLoading } = useAuth();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((current) => Math.max(0, current - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const emailForm = useForm<EmailStepValues>({
    resolver: zodResolver(emailStepSchema),
    defaultValues: { email: '' },
  });

  const resetForm = useForm<ResetStepValues>({
    resolver: zodResolver(resetStepSchema),
    defaultValues: { otp: '', password: '', confirmPassword: '' },
  });

  const newPassword = useWatch({ control: resetForm.control, name: 'password' }) || '';

  const onSendOtp = async (values: EmailStepValues) => {
    setAuthError(null);
    await requestPasswordReset(values.email).catch(() => undefined);
    setSubmittedEmail(values.email);
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
  };

  const onResendOtp = async () => {
    if (resendCooldown > 0 || !submittedEmail) return;
    setAuthError(null);
    try {
      await requestPasswordReset(submittedEmail);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      toast.info('Verification code resent if account exists.');
    } catch {
      setAuthError('Failed to resend code. Please try again.');
    }
  };

  const onResetPassword = async (values: ResetStepValues) => {
    if (!submittedEmail) return;
    setAuthError(null);
    try {
      await resetPasswordWithCode(submittedEmail, values.otp, values.password);
      toast.success('Password updated successfully. Please sign in.');
      navigate('/login');
    } catch (error: unknown) {
      setAuthError(describeResetError(error));
    }
  };

  if (!isAuthLoading && !emailCodesEnabled) {
    return <Navigate to="/login" replace />;
  }

  const emailErrors = emailForm.formState.errors;
  const resetErrors = resetForm.formState.errors;
  const isSendingCode = emailForm.formState.isSubmitting;
  const isResetting = resetForm.formState.isSubmitting;

  return (
    <AuthShell
      icon={<KeyRound className="w-5 h-5" />}
      title="Reset Admin Password"
      subtitle={
        submittedEmail
          ? 'Enter the code sent to your email and set a new secure password.'
          : 'Enter your registered email address to receive a verification code.'
      }
    >
      {authError && <AuthErrorAlert message={authError} />}

      {submittedEmail === null ? (
        <form onSubmit={emailForm.handleSubmit(onSendOtp)} className="space-y-5" noValidate>
          <AuthField id="email" label="Admin Email" icon={<Mail />} error={emailErrors.email?.message}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              disabled={isSendingCode}
              aria-invalid={Boolean(emailErrors.email)}
              {...emailForm.register('email')}
              className={authInputClass(Boolean(emailErrors.email))}
              placeholder="admin@krikotrip.com"
            />
          </AuthField>

          <button type="submit" disabled={isSendingCode} className={authSubmitButtonClass}>
            {isSendingCode ? <ButtonSpinner /> : 'Send Verification Code'}
          </button>
        </form>
      ) : (
        <form onSubmit={resetForm.handleSubmit(onResetPassword)} className="space-y-5" noValidate>
          <AuthNotice>
            <div className="flex items-center justify-between gap-3">
              <span className="truncate">{submittedEmail}</span>
              <button type="button" onClick={() => setSubmittedEmail(null)} className={authTextButtonClass}>
                Change
              </button>
            </div>
          </AuthNotice>

          <AuthField
            id="otp"
            label="Verification Code"
            icon={<KeyRound />}
            error={resetErrors.otp?.message}
            labelAction={
              <button
                type="button"
                disabled={resendCooldown > 0}
                onClick={() => void onResendOtp()}
                className={authTextButtonClass}
              >
                {resendCooldown > 0 ? (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Resend in {resendCooldown}s
                  </span>
                ) : (
                  'Resend Code'
                )}
              </button>
            }
          >
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              disabled={isResetting}
              aria-invalid={Boolean(resetErrors.otp)}
              {...resetForm.register('otp')}
              className={`${authInputClass(Boolean(resetErrors.otp))} font-mono tracking-widest`}
              placeholder="123456"
            />
          </AuthField>

          <div>
            <AuthField id="password" label="New Password" icon={<Lock />} error={resetErrors.password?.message}>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                disabled={isResetting}
                aria-invalid={Boolean(resetErrors.password)}
                {...resetForm.register('password')}
                className={authInputClass(Boolean(resetErrors.password), 'pr-10')}
                placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
              />
              <PasswordVisibilityToggle isVisible={showPassword} onToggle={() => setShowPassword(!showPassword)} />
            </AuthField>
            <PasswordRuleChecklist password={newPassword} />
          </div>

          <AuthField
            id="confirmPassword"
            label="Confirm Password"
            icon={<Lock />}
            error={resetErrors.confirmPassword?.message}
          >
            <input
              id="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              disabled={isResetting}
              aria-invalid={Boolean(resetErrors.confirmPassword)}
              {...resetForm.register('confirmPassword')}
              className={authInputClass(Boolean(resetErrors.confirmPassword), 'pr-10')}
              placeholder="Repeat new password"
            />
            <PasswordVisibilityToggle
              isVisible={showConfirmPassword}
              onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
            />
          </AuthField>

          <button type="submit" disabled={isResetting} className={authSubmitButtonClass}>
            {isResetting ? <ButtonSpinner /> : 'Update Password'}
          </button>
        </form>
      )}

      <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to sign in
        </Link>
      </div>
    </AuthShell>
  );
}
