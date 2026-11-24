import { dispatchNudges } from "@/features/notifications/dispatch"
import { safeEqual } from "@/lib/gate"

// Called every few minutes by a scheduler (Supabase cron; see
// docs/notifications.md) with `Authorization: Bearer <CRON_SECRET>`.
// It sits outside the passcode gate, so the secret is its only key.
// Add ?dry=1 to see what would be sent without sending it.

async function handle(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return Response.json({ error: "CRON_SECRET is not set." }, { status: 503 })
  if (!(await safeEqual(request.headers.get("authorization") ?? "", `Bearer ${secret}`))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }
  const dry = new URL(request.url).searchParams.get("dry") === "1"
  return Response.json(await dispatchNudges(new Date(), { dry }))
}

// POST from Supabase cron; GET for Vercel Cron, which only sends GETs.
export const POST = handle
export const GET = handle
