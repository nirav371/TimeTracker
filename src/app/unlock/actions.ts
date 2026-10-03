"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { GATE_COOKIE, GATE_MAX_AGE, expectedToken, safeEqual } from "@/lib/gate"

export type UnlockState = { error: string | null }

export async function unlock(_prev: UnlockState, formData: FormData): Promise<UnlockState> {
  const passcode = String(formData.get("passcode") ?? "")
  const expected = process.env.APP_PASSCODE
  const token = await expectedToken()
  if (!expected || !token) return { error: "APP_PASSCODE and COOKIE_SECRET are not configured on the server." }

  if (!(await safeEqual(passcode, expected))) {
    await new Promise((r) => setTimeout(r, 800)) // slow down guessing
    return { error: "Wrong passcode." }
  }

  const jar = await cookies()
  jar.set(GATE_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GATE_MAX_AGE,
  })
  redirect("/today")
}

export async function lock() {
  const jar = await cookies()
  jar.delete(GATE_COOKIE)
  redirect("/unlock")
}
