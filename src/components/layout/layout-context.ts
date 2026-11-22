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
