import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { fetchAdminSession, type AdminUser } from '../api/admin'
import { ApiError } from '../lib/api-error'
import { env } from '../config/env'
import { clearAccessToken } from '../lib/access-token'
import { authClient, runAuthCall, type AuthClientError } from '../lib/auth-client'
import { queryClient } from '../lib/query-client'
import { AuthContext, type SignInResult } from './auth-context'

const IDLE_WARNING_TOAST_ID = 'idle-warning-toast'
const CONNECTION_ERROR = 'Unable to connect to authentication server.'
const TOO_MANY_ATTEMPTS = 'Too many attempts. Please try again later.'

const errorText = (error: AuthClientError): string => error.message?.toLowerCase() ?? ''

const isRateLimited = (error: AuthClientError): boolean => {
  const message = errorText(error)
  return error.status === 429 || message.includes('too many') || message.includes('rate limit')
}

const describePasswordSignInError = (error: AuthClientError): string => {
  const message = errorText(error)
  if (isRateLimited(error)) return TOO_MANY_ATTEMPTS
  if (message.includes('not verified')) return 'Your email address has not been verified.'
  if (message.includes('invalid') || message.includes('credential') || message.includes('password')) {
    return 'Invalid email or password.'
  }
  return error.message || 'Failed to sign in. Please try again.'
}

const describeCodeSignInError = (error: AuthClientError): string => {
  const message = errorText(error)
  if (isRateLimited(error)) return TOO_MANY_ATTEMPTS
  if (message.includes('expired')) return 'This code has expired. Request a new one.'
  if (message.includes('invalid') || message.includes('otp') || message.includes('code')) {
    return 'Invalid code. Check the latest email and try again.'
  }
  return error.message || 'Failed to sign in. Please try again.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()

  const lastActivityRef = useRef<number>(0)
  const warningShownRef = useRef<boolean>(false)

  useEffect(() => {
    lastActivityRef.current = Date.now()
  }, [])

  const refreshSession = useCallback(async () => {
    try {
      const user = await fetchAdminSession()
      setAdminUser(user)
    } catch (err: unknown) {
      if (err instanceof ApiError && err.statusCode === 401) {
        clearAccessToken()
        setAdminUser(null)
      }
      throw err
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      await authClient.signOut()
    } catch (err: unknown) {
      void err
    } finally {
      clearAccessToken()
      queryClient.clear()
      setAdminUser(null)
      toast.dismiss(IDLE_WARNING_TOAST_ID)
      navigate('/login')
    }
  }, [navigate])

  const completeAdminSignIn = useCallback(async (): Promise<SignInResult> => {
    try {
      const user = await fetchAdminSession()
      setAdminUser(user)
      lastActivityRef.current = Date.now()
      warningShownRef.current = false
      return { success: true }
    } catch (sessionErr: unknown) {
      await authClient.signOut()
      clearAccessToken()
      setAdminUser(null)
      if (sessionErr instanceof ApiError && sessionErr.statusCode === 403) {
        return {
          success: false,
          error: 'This account is not authorized to access the admin panel.',
        }
      }
      return { success: false, error: 'Unable to verify administrator access.' }
    }
  }, [])

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      try {
        const { error } = await runAuthCall(() => authClient.signIn.email({ email, password }))
        if (error) {
          return { success: false, error: describePasswordSignInError(error) }
        }
        return await completeAdminSignIn()
      } catch {
        return { success: false, error: CONNECTION_ERROR }
      }
    },
    [completeAdminSignIn],
  )

  const sendSignInCode = useCallback(async (email: string): Promise<SignInResult> => {
    try {
      const { error } = await runAuthCall(() =>
        authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' }),
      )
      if (error && isRateLimited(error)) {
        return { success: false, error: TOO_MANY_ATTEMPTS }
      }
      return { success: true }
    } catch {
      return { success: false, error: CONNECTION_ERROR }
    }
  }, [])

  const signInWithCode = useCallback(
    async (email: string, code: string): Promise<SignInResult> => {
      try {
        const { error } = await runAuthCall(() => authClient.signIn.emailOtp({ email, otp: code }))
        if (error) {
          return { success: false, error: describeCodeSignInError(error) }
        }
        return await completeAdminSignIn()
      } catch {
        return { success: false, error: CONNECTION_ERROR }
      }
    },
    [completeAdminSignIn],
  )

  useEffect(() => {
    let isMounted = true

    async function initSession() {
      try {
        const sessionRes = await authClient.getSession()
        if (sessionRes?.data?.user) {
          const user = await fetchAdminSession()
          if (isMounted) {
            setAdminUser(user)
            lastActivityRef.current = Date.now()
          }
        } else {
          if (isMounted) {
            setAdminUser(null)
          }
        }
      } catch {
        if (isMounted) {
          clearAccessToken()
          setAdminUser(null)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void initSession()

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (!adminUser) {
      return
    }

    const resetActivity = () => {
      lastActivityRef.current = Date.now()
      if (warningShownRef.current) {
        warningShownRef.current = false
        toast.dismiss(IDLE_WARNING_TOAST_ID)
      }
    }

    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart']
    for (const event of events) {
      window.addEventListener(event, resetActivity, { passive: true })
    }

    const timeoutMs = env.VITE_IDLE_TIMEOUT_MINUTES * 60 * 1000
    const warningLeadMs = 60 * 1000

    const interval = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current

      if (elapsed >= timeoutMs) {
        toast.dismiss(IDLE_WARNING_TOAST_ID)
        toast.error('Session expired due to inactivity. Please sign in again.')
        void signOut()
      } else if (elapsed >= timeoutMs - warningLeadMs && !warningShownRef.current) {
        warningShownRef.current = true
        toast.warning('Session expiring in 1 minute due to inactivity.', {
          id: IDLE_WARNING_TOAST_ID,
          duration: warningLeadMs,
        })
      }
    }, 5000)

    return () => {
      for (const event of events) {
        window.removeEventListener(event, resetActivity)
      }
      clearInterval(interval)
      toast.dismiss(IDLE_WARNING_TOAST_ID)
    }
  }, [adminUser, signOut])

  const isAuthenticated = adminUser !== null

  return (
    <AuthContext.Provider
      value={{
        adminUser,
        isLoading,
        isAuthenticated,
        signIn,
        sendSignInCode,
        signInWithCode,
        signOut,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
