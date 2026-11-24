"use client"

import { useSyncExternalStore } from "react"

// One shared ticker for every clock on the page, so two timers showing the
// same entry never disagree by a second.
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | null = null

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  timer ??= setInterval(() => listeners.forEach((l) => l()), 1000)
  return () => {
    listeners.delete(onChange)
    if (listeners.size === 0 && timer) {
      clearInterval(timer)
      timer = null
    }
  }
}

const secondNow = () => Math.floor(Date.now() / 1000)

/**
 * The current time in whole seconds, ticking every second while mounted (for
 * a running timer). Null during server rendering, so markup never depends on
 * the server clock.
 */
export function useSeconds(): number | null {
  return useSyncExternalStore(subscribe, secondNow, () => null)
}
