import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound, Mail } from 'lucide-react'
import { z } from 'zod'
import { useAuth } from './use-auth'

const RESEND_COOLDOWN_SECONDS = 30

const emailStepSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Please enter a valid email address'),
})

const codeStepSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code from your email'),
})

type EmailStepValues = z.infer<typeof emailStepSchema>
type CodeStepValues = z.infer<typeof codeStepSchema>

interface EmailCodeSignInFormProps {
  onSignedIn: () => void
  onError: (message: string | null) => void
}

const inputClass = (hasError: boolean) =>
  `w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-colors ${
    hasError
      ? 'border-red-300 dark:border-red-700 focus:ring-red-500/20 focus:border-red-500'
      : 'border-slate-200 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
  }`

const submitButtonClass =
  'w-full mt-2 flex justify-center items-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-60 transition-all cursor-pointer'

const Spinner = () => (
  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
)

export function EmailCodeSignInForm({ onSignedIn, onError }: EmailCodeSignInFormProps) {
  const { sendSignInCode, signInWithCode } = useAuth()
  const [sentToEmail, setSentToEmail] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [isResending, setIsResending] = useState(false)

  const emailForm = useForm<EmailStepValues>({
    resolver: zodResolver(emailStepSchema),
    defaultValues: { email: '' },
  })
  const codeForm = useForm<CodeStepValues>({
    resolver: zodResolver(codeStepSchema),
    defaultValues: { code: '' },
  })

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => {
      setCooldown((current) => Math.max(0, current - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  const requestCode = async (email: string): Promise<boolean> => {
    onError(null)
    const result = await sendSignInCode(email)
    if (!result.success) {
      onError(result.error ?? 'Unable to send a sign-in code.')
      return false
    }
    setCooldown(RESEND_COOLDOWN_SECONDS)
    return true
  }

  const onSendCode = async (values: EmailStepValues) => {
    if (await requestCode(values.email)) {
      setSentToEmail(values.email)
      codeForm.reset({ code: '' })
    }
  }

  const onResendCode = async () => {
    if (!sentToEmail || cooldown > 0) return
    setIsResending(true)
    await requestCode(sentToEmail)
    setIsResending(false)
  }

  const onVerifyCode = async (values: CodeStepValues) => {
    if (!sentToEmail) return
    onError(null)
    const result = await signInWithCode(sentToEmail, values.code)
    if (!result.success) {
      onError(result.error ?? 'Authentication failed')
      return
    }
    onSignedIn()
  }

  const handleChangeEmail = () => {
    onError(null)
    setSentToEmail(null)
    setCooldown(0)
  }

  if (!sentToEmail) {
    const { errors, isSubmitting } = emailForm.formState
    return (
      <form onSubmit={emailForm.handleSubmit(onSendCode)} className="space-y-5" noValidate>
        <div>
          <label
            htmlFor="code-email"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5"
          >
            Admin Email
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Mail className="h-4 w-4" />
            </div>
            <input
              id="code-email"
              type="email"
              autoComplete="email"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.email)}
              {...emailForm.register('email')}
              className={inputClass(Boolean(errors.email))}
              placeholder="admin@krikotrip.com"
            />
          </div>
          {errors.email && (
            <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{errors.email.message}</p>
          )}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          We will email a 6-digit sign-in code to this address.
        </p>
        <button type="submit" disabled={isSubmitting} className={submitButtonClass}>
          {isSubmitting ? <Spinner /> : 'Send Code'}
        </button>
      </form>
    )
  }

  const { errors, isSubmitting } = codeForm.formState
  return (
    <form onSubmit={codeForm.handleSubmit(onVerifyCode)} className="space-y-5" noValidate>
      <div className="rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 p-3 text-xs text-blue-800 dark:text-blue-300">
        If <span className="font-semibold break-all">{sentToEmail}</span> belongs to the admin, a
        6-digit code has been sent. It expires in a few minutes.
      </div>
      <div>
        <label
          htmlFor="code-otp"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5"
        >
          Sign-in Code
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <KeyRound className="h-4 w-4" />
          </div>
          <input
            id="code-otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.code)}
            {...codeForm.register('code')}
            className={`${inputClass(Boolean(errors.code))} tracking-[0.4em] font-mono`}
            placeholder="000000"
          />
        </div>
        {errors.code && (
          <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{errors.code.message}</p>
        )}
      </div>
      <button type="submit" disabled={isSubmitting} className={submitButtonClass}>
        {isSubmitting ? <Spinner /> : 'Verify & Sign In'}
      </button>
      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={handleChangeEmail}
          className="font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          Use a different email
        </button>
        <button
          type="button"
          onClick={() => void onResendCode()}
          disabled={cooldown > 0 || isResending}
          className="font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
        >
          {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
        </button>
      </div>
    </form>
  )
}
