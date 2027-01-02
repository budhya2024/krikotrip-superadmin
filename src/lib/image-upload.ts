import { ApiError, isNetworkError, isTimeoutError, toUserMessage } from './api-error'

const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024

const SUPPORTED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

const SUPPORTED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif']

const SUPPORTED_IMAGE_TYPES = 'JPG, PNG, WebP or GIF'

export const IMAGE_UPLOAD_ACCEPT = [...SUPPORTED_IMAGE_MIME_TYPES, ...SUPPORTED_IMAGE_EXTENSIONS].join(',')

export const IMAGE_UPLOAD_HINT = `${SUPPORTED_IMAGE_TYPES}, up to 10 MB`

const TOO_LARGE_MESSAGE = 'This image is larger than 10 MB. Please choose a smaller image.'

const RATE_LIMITED_MESSAGE =
  "You've uploaded a lot of images in the last hour. Please wait a few minutes and try again."

const SERVER_PROBLEM_MESSAGE = "The image couldn't be saved right now. Please try again in a minute."

const TIMEOUT_MESSAGE =
  'The upload took too long, which usually means a slow internet connection. Please try again or choose a smaller image.'

const OFFLINE_MESSAGE =
  'The upload stopped because the internet connection was lost. Please check your connection and try again.'

const isSvgFile = (file: File): boolean =>
  file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')

const isUnsupportedType = (file: File): boolean =>
  file.type !== '' && !SUPPORTED_IMAGE_MIME_TYPES.includes(file.type)

export const findImageFileProblem = (file: File): string | null => {
  if (isSvgFile(file)) {
    return `SVG drawings can't be uploaded. Please choose a ${SUPPORTED_IMAGE_TYPES} image instead.`
  }
  if (isUnsupportedType(file)) {
    return `This type of file can't be uploaded. Please choose a ${SUPPORTED_IMAGE_TYPES} image.`
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return TOO_LARGE_MESSAGE
  }
  return null
}

const isServerProblem = (error: unknown): boolean => error instanceof ApiError && error.statusCode >= 500

const isRateLimited = (error: unknown): boolean => error instanceof ApiError && error.statusCode === 429

export const isRetryableUploadError = (error: unknown): boolean =>
  isServerProblem(error) || isRateLimited(error) || isTimeoutError(error) || isNetworkError(error)

export const toImageUploadMessage = (error: unknown): string => {
  if (error instanceof ApiError && error.statusCode === 413) return TOO_LARGE_MESSAGE
  if (isRateLimited(error)) return RATE_LIMITED_MESSAGE
  if (isServerProblem(error)) return SERVER_PROBLEM_MESSAGE
  if (isTimeoutError(error)) return TIMEOUT_MESSAGE
  if (isNetworkError(error)) return OFFLINE_MESSAGE
  return toUserMessage(error)
}
