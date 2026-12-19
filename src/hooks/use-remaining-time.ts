import { useEffect, useState } from 'react'

const TICK_MS = 1000

export function useRemainingTime(until: string, active: boolean): number {
  const deadline = new Date(until).getTime()
  const [now, setNow] = useState(() => Date.now())
  const remaining = active ? Math.max(0, deadline - now) : 0
  const isRunning = remaining > 0

  useEffect(() => {
    if (!isRunning) return
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [isRunning])

  return remaining
}
