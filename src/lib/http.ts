import axios, { type InternalAxiosRequestConfig } from 'axios'
import { env } from '../config/env'
import { ApiError } from './api-error'
import { notifySessionExpired } from './session-events'

interface ExtendedAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

const apiBaseUrl = `${env.VITE_API_URL}/api/v1`
const refreshPath = '/auth/admin/refresh'

export const http = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 15_000,
})

const refreshClient = axios.create({ baseURL: apiBaseUrl, withCredentials: true, timeout: 15_000 })

let refreshInFlight: Promise<boolean> | null = null

const refreshAdminSession = (): Promise<boolean> => {
  refreshInFlight ??= refreshClient
    .post(refreshPath)
    .then(() => true)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null
    })
  return refreshInFlight
}

const isAuthEndpoint = (url: string | undefined): boolean => Boolean(url?.startsWith('/auth/'))

http.interceptors.response.use(
  (response) => {
    if (response.data && typeof response.data === 'object' && 'data' in response.data) {
      return response.data
    }
    return response
  },
  async (error: unknown) => {
    if (axios.isAxiosError(error) && error.response) {
      const originalRequest = error.config as ExtendedAxiosRequestConfig | undefined

      if (
        error.response.status === 401 &&
        originalRequest &&
        !originalRequest._retry &&
        !isAuthEndpoint(originalRequest.url)
      ) {
        originalRequest._retry = true
        if (await refreshAdminSession()) {
          return http(originalRequest)
        }
        notifySessionExpired()
      }

      const errorBody = error.response.data?.error
      if (errorBody && typeof errorBody === 'object') {
        throw new ApiError(error.response.status, {
          code: errorBody.code ?? 'UNKNOWN_ERROR',
          message: errorBody.message ?? error.message,
          details: errorBody.details,
          requestId: errorBody.requestId,
        })
      }
      throw new ApiError(error.response.status, {
        code: 'HTTP_ERROR',
        message: error.message,
      })
    }
    throw error
  },
)
