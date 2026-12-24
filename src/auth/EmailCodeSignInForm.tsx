import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, Mail } from 'lucide-react';
import { z } from 'zod';
import { useAuth } from './use-auth';
import { AuthField, AuthNotice, ButtonSpinner } from './AuthCard';
import { authInputClass, authSubmitButtonClass, authTextButtonClass } from './auth-form-styles';

const RESEND_COOLDOWN_SECONDS = 30;

const emailStepSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Please enter a valid email address'),
});

const codeStepSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code from your email'),
});

type EmailStepValues = z.infer<typeof emailStepSchema>;
type CodeStepValues = z.infer<typeof codeStepSchema>;

interface EmailCodeSignInFormProps {
  onSignedIn: () => void;
  onError: (message: string | null) => void;
}

export function EmailCodeSignInForm({ onSignedIn, onError }: EmailCodeSignInFormProps) {
  const { sendSignInCode, signInWithCode } = useAuth();
  const [sentToEmail, setSentToEmail] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);

  const emailForm = useForm<EmailStepValues>({
    resolver: zodResolver(emailStepSchema),
    defaultValues: { email: '' },
  });
  const codeForm = useForm<CodeStepValues>({
    resolver: zodResolver(codeStepSchema),
    defaultValues: { code: '' },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((current) => Math.max(0, current - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const requestCode = async (email: string): Promise<boolean> => {
    onError(null);
    const result = await sendSignInCode(email);
    if (!result.success) {
      onError(result.error ?? 'Unable to send a sign-in code.');
      return false;
    }
    setCooldown(RESEND_COOLDOWN_SECONDS);
    return true;
  };

  const onSendCode = async (values: EmailStepValues) => {
    if (await requestCode(values.email)) {
      setSentToEmail(values.email);
      codeForm.reset({ code: '' });
    }
  };

  const onResendCode = async () => {
    if (!sentToEmail || cooldown > 0) return;
    setIsResending(true);
    await requestCode(sentToEmail);
    setIsResending(false);
  };

  const onVerifyCode = async (values: CodeStepValues) => {
    if (!sentToEmail) return;
    onError(null);
    const result = await signInWithCode(sentToEmail, values.code);
    if (!result.success) {
      onError(result.error ?? 'Authentication failed');
      return;
    }
    onSignedIn();
  };

  const handleChangeEmail = () => {
    onError(null);
    setSentToEmail(null);
    setCooldown(0);
  };

  if (!sentToEmail) {
    const { errors, isSubmitting } = emailForm.formState;
    return (
      <form onSubmit={emailForm.handleSubmit(onSendCode)} className="space-y-5" noValidate>
        <AuthField id="code-email" label="Admin Email" icon={<Mail />} error={errors.email?.message}>
          <input
            id="code-email"
            type="email"
            autoComplete="email"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.email)}
            {...emailForm.register('email')}
            className={authInputClass(Boolean(errors.email))}
            placeholder="admin@krikotrip.com"
          />
        </AuthField>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          We will email a 6-digit sign-in code to this address.
        </p>
        <button type="submit" disabled={isSubmitting} className={authSubmitButtonClass}>
          {isSubmitting ? <ButtonSpinner /> : 'Send Code'}
        </button>
      </form>
    );
  }

  const { errors, isSubmitting } = codeForm.formState;
  return (
    <form onSubmit={codeForm.handleSubmit(onVerifyCode)} className="space-y-5" noValidate>
      <AuthNotice>
        If <span className="font-semibold break-all">{sentToEmail}</span> belongs to the admin, a
        6-digit code has been sent. It expires in a few minutes.
      </AuthNotice>
      <AuthField id="code-otp" label="Sign-in Code" icon={<KeyRound />} error={errors.code?.message}>
        <input
          id="code-otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.code)}
          {...codeForm.register('code')}
          className={`${authInputClass(Boolean(errors.code))} tracking-[0.4em] font-mono`}
          placeholder="000000"
        />
      </AuthField>
      <button type="submit" disabled={isSubmitting} className={authSubmitButtonClass}>
        {isSubmitting ? <ButtonSpinner /> : 'Verify & Sign In'}
      </button>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={handleChangeEmail}
          className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          Use a different email
        </button>
        <button
          type="button"
          onClick={() => void onResendCode()}
          disabled={cooldown > 0 || isResending}
          className={authTextButtonClass}
        >
          {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
        </button>
      </div>
    </form>
  );
}
