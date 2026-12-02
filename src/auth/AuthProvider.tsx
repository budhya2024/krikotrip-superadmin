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
import {
  fetchAuthConfig,
  requestSignInCode,
  signInWithEmailCode,
  signInWithPassword,
  signOutAdmin,
} from '../api/auth'
import { ApiError } from '../lib/api-error'
import { env } from '../config/env'
import { queryClient } from '../lib/query-client'
import { onSessionExpired } from '../lib/session-events'
import { AuthContext, type SignInResult } from './auth-context'

const IDLE_WARNING_TOAST_ID = 'idle-warning-toast'
const CONNECTION_ERROR = 'Unable to reach the server. Please try again.'
const TOO_MANY_ATTEMPTS = 'Too many attempts. Please try again later.'

const describeSignInError = (error: unknown, invalidMessage: string): string => {
  if (!(error instanceof ApiError)) return CONNECTION_ERROR
  if (error.statusCode === 429) return TOO_MANY_ATTEMPTS
  if (error.statusCode === 401) return invalidMessage
  if (error.statusCode === 403) {
    return error.message === 'Super admin access required'
      ? 'This account is not authorized to access the admin panel.'
      : error.message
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

  const [emailCodesEnabled, setEmailCodesEnabled] = useState(false)

  const clearLocalSession = useCallback(() => {
    queryClient.clear()
    setAdminUser(null)
    toast.dismiss(IDLE_WARNING_TOAST_ID)
  }, [])

  const refreshSession = useCallback(async () => {
    try {
      setAdminUser(await fetchAdminSession())
    } catch (err: unknown) {
      if (err instanceof ApiError && err.statusCode === 401) {
        setAdminUser(null)
      }
      throw err
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      await signOutAdmin()
    } catch (err: unknown) {
      void err
    } finally {
      clearLocalSession()
      navigate('/login')
    }
  }, [clearLocalSession, navigate])

  const completeAdminSignIn = useCallback(async (): Promise<SignInResult> => {
    try {
      setAdminUser(await fetchAdminSession())
      lastActivityRef.current = Date.now()
      warningShownRef.current = false
      return { success: true }
    } catch {
      await signOutAdmin().catch(() => undefined)
      setAdminUser(null)
      return { success: false, error: 'Unable to verify administrator access.' }
    }
  }, [])

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      try {
        await signInWithPassword(email, password)
      } catch (error: unknown) {
        return { success: false, error: describeSignInError(error, 'Invalid email or password.') }
      }
      return completeAdminSignIn()
    },
    [completeAdminSignIn],
  )

  const sendSignInCode = useCallback(async (email: string): Promise<SignInResult> => {
    try {
      await requestSignInCode(email)
      return { success: true }
    } catch (error: unknown) {
      return { success: false, error: describeSignInError(error, 'Unable to send a code right now.') }
    }
  }, [])

  const signInWithCode = useCallback(
    async (email: string, code: string): Promise<SignInResult> => {
      try {
        await signInWithEmailCode(email, code)
      } catch (error: unknown) {
        return {
          success: false,
          error: describeSignInError(error, 'Invalid or expired code. Check the latest email and try again.'),
        }
      }
      return completeAdminSignIn()
    },
    [completeAdminSignIn],
  )

  useEffect(() => onSessionExpired(clearLocalSession), [clearLocalSession])

  useEffect(() => {
    let isMounted = true

    async function initSession() {
      const [config, session] = await Promise.allSettled([fetchAuthConfig(), fetchAdminSession()])
      if (!isMounted) return
      setEmailCodesEnabled(config.status === 'fulfilled' && config.value.emailCodes)
      if (session.status === 'fulfilled') {
        setAdminUser(session.value)
        lastActivityRef.current = Date.now()
      } else {
        setAdminUser(null)
      }
      setIsLoading(false)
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
        emailCodesEnabled,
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
