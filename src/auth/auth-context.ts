import { createContext } from 'react'
import type { AdminUser } from '../api/admin'

export interface SignInResult {
  success: boolean
  error?: string
}

export interface AuthContextValue {
  adminUser: AdminUser | null
  isLoading: boolean
  isAuthenticated: boolean
  emailCodesEnabled: boolean
  signIn: (email: string, password: string) => Promise<SignInResult>
  sendSignInCode: (email: string) => Promise<SignInResult>
  signInWithCode: (email: string, code: string) => Promise<SignInResult>
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
