"use client"

import dynamic from "next/dynamic"

// The timer restores itself from localStorage, so it only renders in the browser.
export const FocusTimerLoader = dynamic(() => import("./focus-timer"), {
  ssr: false,
  loading: () => <div className="mx-auto h-[26rem] w-full max-w-md animate-pulse rounded-2xl bg-muted/50" />,
})
