"use client"

import { useEffect } from "react"

/**
 * Keeps the screen on while `active` (Screen Wake Lock), so the phone doesn't
 * dim mid-session. Released when it stops; taken again if you
 * come back to the tab. Browsers without it just behave as before.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return
    let lock: WakeLockSentinel | null = null
    let cancelled = false
    const acquire = async () => {
      try {
        const next = await navigator.wakeLock.request("screen")
        if (cancelled) {
          void next.release()
          return
        }
        lock = next
        // The browser drops the lock when the tab is hidden; take it again on return.
        next.addEventListener("release", () => {
          if (lock === next) lock = null
        })
      } catch {
        // Denied (battery saver, hidden tab): the timer still works.
      }
    }
    const onVisible = () => {
      if (document.visibilityState === "visible" && !lock) void acquire()
    }
    void acquire()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      cancelled = true
      document.removeEventListener("visibilitychange", onVisible)
      void lock?.release()
    }
  }, [active])
}
