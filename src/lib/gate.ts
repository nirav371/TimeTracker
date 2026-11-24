// A single-passcode gate, not an account system. The cookie holds an HMAC of
// the passcode keyed by COOKIE_SECRET, so changing either value signs every
// device out. Uses Web Crypto so it runs anywhere Next.js runs.

export const GATE_COOKIE = "tt_gate"
export const GATE_MAX_AGE = 60 * 60 * 24 * 365

const encoder = new TextEncoder()

export function gateConfigured(): boolean {
  return Boolean(process.env.APP_PASSCODE && process.env.COOKIE_SECRET)
}

/** Local development without a passcode stays open; production never does. */
export function gateDisabled(): boolean {
  return !gateConfigured() && process.env.NODE_ENV !== "production"
}

async function hmacHex(key: string, message: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey("raw", encoder.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(message))
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("")
}

export async function expectedToken(): Promise<string | null> {
  const { APP_PASSCODE, COOKIE_SECRET } = process.env
  if (!APP_PASSCODE || !COOKIE_SECRET) return null
  return hmacHex(COOKIE_SECRET, `gate:v1:${APP_PASSCODE}`)
}

/** Constant-time comparison of two strings via their HMACs. */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  // An empty secret (the gate is off in local development) would be a zero-length HMAC key, which Web Crypto rejects.
  const key = process.env.COOKIE_SECRET || "compare"
  const [ha, hb] = await Promise.all([hmacHex(key, a), hmacHex(key, b)])
  let diff = 0
  for (let i = 0; i < ha.length; i++) diff |= ha.charCodeAt(i) ^ hb.charCodeAt(i)
  return diff === 0
}

export async function isUnlocked(cookieValue: string | undefined): Promise<boolean> {
  if (gateDisabled()) return true
  const expected = await expectedToken()
  if (!expected || !cookieValue) return false
  return safeEqual(cookieValue, expected)
}
