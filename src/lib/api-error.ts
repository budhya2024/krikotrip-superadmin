import { AxiosError, isAxiosError } from 'axios'

export interface ApiErrorPayload {
  code: string
  message: string
  details?: unknown
  requestId?: string
}

export class ApiError extends Error {
  readonly code: string
  readonly details?: unknown
  readonly requestId?: string
  readonly statusCode: number

  constructor(statusCode: number, payload: ApiErrorPayload) {
    super(payload.message)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.code = payload.code
    this.details = payload.details
    this.requestId = payload.requestId
  }
}

const humanizeField = (field: string): string =>
  field.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (first) => first.toUpperCase())

const firstFieldError = (details: unknown): string | null => {
  if (typeof details !== 'object' || details === null || !('fieldErrors' in details)) {
    return null
  }
  const { fieldErrors } = details
  if (typeof fieldErrors !== 'object' || fieldErrors === null) {
    return null
  }
  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (Array.isArray(messages) && typeof messages[0] === 'string') {
      return `${humanizeField(field)}: ${messages[0]}`
    }
  }
  return null
}

export const isTimeoutError = (error: unknown): boolean =>
  isAxiosError(error) && (error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT)

export const isNetworkError = (error: unknown): boolean =>
  isAxiosError(error) && error.code === AxiosError.ERR_NETWORK

export const toUserMessage = (error: unknown): string => {
  if (error instanceof ApiError) {
    const fieldMessage = firstFieldError(error.details)
    if (fieldMessage && (error.code === 'BAD_REQUEST' || error.code === 'VALIDATION_FAILED')) {
      return fieldMessage
    }
    switch (error.code) {
      case 'UNAUTHENTICATED':
        return 'Your session has expired. Please sign in again.'
      case 'FORBIDDEN':
        return error.message || 'You do not have permission to perform this action.'
      case 'NOT_FOUND':
        return 'The requested record was not found.'
      case 'CONFLICT':
        return error.message || 'A conflicting change was detected. Please refresh and try again.'
      case 'RATE_LIMITED':
        return 'Too many requests. Please wait a moment and try again.'
      case 'VALIDATION_FAILED':
        return error.message || 'Please check your inputs and try again.'
      case 'SERVICE_UNAVAILABLE':
        return 'The service is temporarily unavailable. Please try again shortly.'
      case 'HTTP_ERROR':
        return error.statusCode >= 500
          ? 'The server is not responding right now. Please try again in a minute.'
          : 'Something went wrong. Please try again.'
      default:
        return error.message || 'An unexpected error occurred.'
    }
  }
  if (isTimeoutError(error)) {
    return 'The request took too long. Check your internet connection and try again.'
  }
  if (isNetworkError(error)) {
    return 'Could not reach the server. Check your internet connection and try again.'
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'An unexpected error occurred.'
}
