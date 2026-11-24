// TimeTracker's service worker. It shows the nudges sent with Web Push and
// opens the right page when one is tapped. Nothing is cached: the app needs
// its server anyway, and stale plans would be worse than none.

self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))

/** Only paths inside the app are opened. */
function safePath(url) {
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "/today"
}

self.addEventListener("push", (event) => {
  let data
  try {
    data = event.data ? event.data.json() : null
  } catch {
    data = { title: "TimeTracker", body: event.data.text() }
  }
  if (!data) return
  const nudge = { title: String(data.title || "TimeTracker"), body: String(data.body || ""), url: safePath(data.url), tag: String(data.tag || "nudge"), kind: String(data.kind || "") }

  event.waitUntil(
    (async () => {
      // With the app open and in front, a quiet in-app note is enough.
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
      const front = windows.find((w) => w.focused && w.visibilityState === "visible")
      if (front) {
        front.postMessage({ type: "tt:nudge", nudge })
        return
      }
      await self.registration.showNotification(nudge.title, {
        body: nudge.body,
        tag: nudge.tag,
        icon: "/icon-192.png",
        badge: "/badge-96.png",
        data: { url: nudge.url },
      })
    })(),
  )
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const url = new URL(safePath(event.notification.data && event.notification.data.url), self.location.origin).href
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin)
      if (open) {
        await open.focus()
        open.postMessage({ type: "tt:open", url })
        return
      }
      await self.clients.openWindow(url)
    })(),
  )
})
