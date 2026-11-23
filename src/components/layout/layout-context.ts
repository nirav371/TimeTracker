"use client"

import { createContext, useContext } from "react"
import type { Layout } from "@/lib/layout"

// The current design for UI primitives (dialogs become bottom sheets on the
// phone). Its own module so primitives can read it without importing the
// shell, which itself imports them. Desktop outside the app shell.
export const LayoutContext = createContext<Layout>("desktop")

export function useLayout(): Layout {
  return useContext(LayoutContext)
}

// Light vibrations on the phone (check-offs, swipes, a finished timer).
// Off when switched off in Settings or when the device can't vibrate.
export const HapticsContext = createContext(false)

export type Buzz = (pattern?: number | number[]) => void

export function useHaptics(): Buzz {
  const on = useContext(HapticsContext)
  return (pattern = 12) => {
    if (on && typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(pattern)
  }
}
