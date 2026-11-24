import { NextResponse, type NextRequest } from "next/server"
import { GATE_COOKIE, isUnlocked } from "@/lib/gate"

export async function proxy(request: NextRequest) {
  if (await isUnlocked(request.cookies.get(GATE_COOKIE)?.value)) return NextResponse.next()

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Locked" }, { status: 401 })
  }
  const url = request.nextUrl.clone()
  url.pathname = "/unlock"
  url.search = ""
  return NextResponse.redirect(url)
}

export const config = {
  // Everything except the unlock page, static assets, the service worker and
  // the notification dispatcher (which checks its own secret).
  matcher: ["/((?!unlock|_next/static|_next/image|favicon.ico|icon|apple-icon|badge|manifest|sw.js|api/notifications/dispatch).*)"],
}
