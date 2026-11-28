import type { NavigationKey } from '../types'

export const TAB_PARAM = 'tab'
export const FOCUS_PARAM = 'focus'

const validNavigationKeys: readonly NavigationKey[] = [
  'dashboard',
  'home-page',
  'manage-tours',
  'booking-enquiries',
  'customers',
  'vendors',
  'reviews',
  'blog',
  'gallery',
  'contact',
  'newsletter',
  'chatbot',
  'settings',
]

export const isValidNavigationKey = (key: unknown): key is NavigationKey =>
  typeof key === 'string' && (validNavigationKeys as readonly string[]).includes(key)
