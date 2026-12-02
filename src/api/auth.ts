import { http } from '../lib/http'

export interface AuthUser {
  id: string
  email: string
  name: string
  image: string | null
  emailVerified: boolean
  hasPassword: boolean
}

export interface AuthConfig {
  passwordSignIn: boolean
  customerSignUp: boolean
  emailCodes: boolean
  google: boolean
}

interface AuthUserResponse {
  data: { user: AuthUser }
}

export const ADMIN_AUTH_PATH = '/auth/admin'

export async function fetchAuthConfig(): Promise<AuthConfig> {
  const res = (await http.get('/auth/config')) as { data: AuthConfig }
  return res.data
}

export async function signInWithPassword(email: string, password: string): Promise<AuthUser> {
  const res = (await http.post(`${ADMIN_AUTH_PATH}/sign-in`, { email, password })) as AuthUserResponse
  return res.data.user
}

export async function requestSignInCode(email: string): Promise<void> {
  await http.post(`${ADMIN_AUTH_PATH}/email-code`, { email })
}

export async function signInWithEmailCode(email: string, code: string): Promise<AuthUser> {
  const res = (await http.post(`${ADMIN_AUTH_PATH}/email-code/verify`, { email, code })) as AuthUserResponse
  return res.data.user
}

export async function signOutAdmin(): Promise<void> {
  await http.post(`${ADMIN_AUTH_PATH}/sign-out`)
}

export async function changeAdminPassword(currentPassword: string, newPassword: string): Promise<AuthUser> {
  const res = (await http.post(`${ADMIN_AUTH_PATH}/password`, { currentPassword, newPassword })) as AuthUserResponse
  return res.data.user
}

export async function requestPasswordReset(email: string): Promise<void> {
  await http.post('/auth/password/forgot', { email })
}

export async function resetPasswordWithCode(email: string, code: string, newPassword: string): Promise<void> {
  await http.post('/auth/password/reset', { email, code, newPassword })
}

export async function requestAdminEmailChange(newEmail: string): Promise<void> {
  await http.post(`${ADMIN_AUTH_PATH}/email/change`, { newEmail })
}

export async function confirmAdminEmailChange(newEmail: string, code: string): Promise<AuthUser> {
  const res = (await http.post(`${ADMIN_AUTH_PATH}/email/change/confirm`, { newEmail, code })) as AuthUserResponse
  return res.data.user
}
