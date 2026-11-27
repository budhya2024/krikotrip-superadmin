import { createAuthClient } from '@neon/auth'
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters'
import { AUTH_PROXY_PATH } from '../config/env'

export interface AuthTokenResponse {
  data?: {
    token: string
  } | null
  error?: unknown
}

export interface SendVerificationOtpInput {
  email: string
  type: 'sign-in' | 'change-email' | 'email-verification' | 'forget-password'
}

export interface ResetPasswordInput {
  email: string
  otp: string
  password: string
}

export interface AuthSessionData {
  user: {
    id: string
    email: string
    name: string
  }
  session: {
    id: string
    userId: string
    token?: string
  }
}

export interface AuthClientError {
  message?: string
  status?: number
  code?: string
}

export interface SignInResponse {
  data?: AuthSessionData | null
  error?: AuthClientError | null
}

export interface NeonAuthClient {
  signIn: {
    email: (params: { email: string; password: string }) => Promise<SignInResponse>
    emailOtp: (params: { email: string; otp: string }) => Promise<SignInResponse>
  }
  signOut: () => Promise<void>
  getSession: () => Promise<{
    data?: AuthSessionData | null
    error?: unknown
  }>
  token: () => Promise<AuthTokenResponse>
  emailOtp: {
    sendVerificationOtp: (params: SendVerificationOtpInput) => Promise<{
      data?: unknown
      error?: AuthClientError | null
    }>
    resetPassword: (params: ResetPasswordInput) => Promise<{
      data?: unknown
      error?: AuthClientError | null
    }>
  }
  updateUser: (params: { name?: string }) => Promise<{
    data?: unknown
    error?: AuthClientError | null
  }>
  changeEmail: (params: {
    newEmail: string
    callbackURL?: string
  }) => Promise<{
    data?: unknown
    error?: AuthClientError | null
  }>
  changePassword: (params: {
    currentPassword: string
    newPassword: string
    revokeOtherSessions?: boolean
  }) => Promise<{
    data?: unknown
    error?: AuthClientError | null
  }>
}

const authBaseUrl = new URL(AUTH_PROXY_PATH, window.location.origin).toString()

export const authClient = createAuthClient(authBaseUrl, {
  adapter: BetterAuthReactAdapter(),
}) as unknown as NeonAuthClient

export const readAuthError = (error: unknown): AuthClientError | null => {
  if (typeof error !== 'object' || error === null || !('status' in error) || typeof error.status !== 'number') {
    return null
  }
  return {
    status: error.status,
    ...('message' in error && typeof error.message === 'string' ? { message: error.message } : {}),
    ...('code' in error && typeof error.code === 'string' ? { code: error.code } : {}),
  }
}

export async function runAuthCall<T>(
  call: () => Promise<T>,
): Promise<T | { data: null; error: AuthClientError }> {
  try {
    return await call()
  } catch (error: unknown) {
    const authError = readAuthError(error)
    if (authError) {
      return { data: null, error: authError }
    }
    throw error
  }
}
