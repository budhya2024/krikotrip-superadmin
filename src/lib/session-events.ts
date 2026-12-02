type SessionExpiredListener = () => void

const listeners = new Set<SessionExpiredListener>()

export const onSessionExpired = (listener: SessionExpiredListener): (() => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const notifySessionExpired = (): void => {
  for (const listener of listeners) {
    listener()
  }
}
