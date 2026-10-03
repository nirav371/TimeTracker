"use client"

import { useSyncExternalStore } from "react"

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 15_000)
  return () => clearInterval(timer)
}

const minuteNow = () => Math.floor(Date.now() / 60_000)

/**
 * The current time, rounded down to the minute and refreshed while mounted.
 * Null during server rendering so markup never depends on the server clock.
 */
export function useNow(): Date | null {
  const minute = useSyncExternalStore(subscribe, minuteNow, () => null)
  return minute === null ? null : new Date(minute * 60_000)
}
