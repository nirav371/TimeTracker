import type { MetadataRoute } from "next"

// Makes TimeTracker installable: on the home screen or dock it opens like an
// app, and on iPhone and iPad installing it is what allows notifications.

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TimeTracker",
    short_name: "TimeTracker",
    description: "Plan your days, build habits and see where your time goes.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    background_color: "#143826",
    theme_color: "#143826",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Today", url: "/today" },
      { name: "Focus", url: "/focus" },
      { name: "Capture", url: "/inbox" },
    ],
  }
}
