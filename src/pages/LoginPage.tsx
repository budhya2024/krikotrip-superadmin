import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../auth/use-auth';
import { EmailCodeSignInForm } from '../auth/EmailCodeSignInForm';
import {
  AuthErrorAlert,
  AuthField,
  AuthShell,
  AuthTabs,
  ButtonSpinner,
  PasswordVisibilityToggle,
} from '../auth/AuthCard';
import { authInputClass, authSubmitButtonClass, authTextButtonClass } from '../auth/auth-form-styles';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

type SignInMethod = 'password' | 'code';

const SIGN_IN_METHODS = [
  { value: 'password', label: 'Password' },
  { value: 'code', label: 'Email code' },
] as const satisfies readonly { value: SignInMethod; label: string }[];

const getSafeRedirect = (redirectParam: string | null) =>
  redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//') ? redirectParam : '/';

export function LoginPage() {
  const { signIn, isAuthenticated, isLoading, emailCodesEnabled } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [method, setMethod] = useState<SignInMethod>('password');
  const activeMethod: SignInMethod = emailCodesEnabled ? method : 'password';
  const safeRedirect = getSafeRedirect(searchParams.get('redirect'));

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      navigate(safeRedirect, { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, safeRedirect]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const handleMethodChange = (next: SignInMethod) => {
    setAuthError(null);
    setMethod(next);
  };

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    const result = await signIn(values.email, values.password);
    if (!result.success) {
      setAuthError(result.error ?? 'Authentication failed');
      return;
    }
    navigate(safeRedirect, { replace: true });
  };

  return (
    <AuthShell
      icon={<ShieldCheck className="w-5 h-5" />}
      title="Super Admin Portal"
      subtitle="Sign in to manage tours, enquiries, and platform operations."
      tabs={
        emailCodesEnabled && (
          <AuthTabs
            label="Sign-in method"
            options={SIGN_IN_METHODS}
            value={method}
            onChange={handleMethodChange}
          />
        )
      }
    >
      {authError && <AuthErrorAlert message={authError} />}

      {activeMethod === 'code' ? (
        <EmailCodeSignInForm
          onSignedIn={() => navigate(safeRedirect, { replace: true })}
          onError={setAuthError}
        />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <AuthField id="email" label="Admin Email" icon={<Mail />} error={errors.email?.message}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
              className={authInputClass(Boolean(errors.email))}
              placeholder="admin@krikotrip.com"
            />
          </AuthField>

          <AuthField
            id="password"
            label="Password"
            icon={<Lock />}
            error={errors.password?.message}
            labelAction={
              emailCodesEnabled && (
                <Link to="/forgot-password" className={authTextButtonClass}>
                  Forgot password?
                </Link>
              )
            }
          >
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.password)}
              {...register('password')}
              className={authInputClass(Boolean(errors.password), 'pr-10')}
              placeholder="••••••••••••"
            />
            <PasswordVisibilityToggle isVisible={showPassword} onToggle={() => setShowPassword(!showPassword)} />
          </AuthField>

          <button type="submit" disabled={isSubmitting} className={authSubmitButtonClass}>
            {isSubmitting ? <ButtonSpinner /> : 'Sign In'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
