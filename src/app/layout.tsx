import type { Metadata, Viewport } from "next"
import Image from "next/image"
import { Geist, Geist_Mono } from "next/font/google"
import { Toaster } from "@/components/ui/sonner"
import { photoUrl } from "@/content/photos"
import { getAppearanceContext } from "@/features/settings/appearance"
import { appearanceAttributes } from "@/lib/prefs"
import { THEME_SCRIPT } from "@/lib/theme"
import { cn } from "@/lib/utils"
import "./globals.css"
import "./themes.css"

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

export const metadata: Metadata = {
  title: { default: "TimeTracker", template: "%s · TimeTracker" },
  description: "Plan your days, build habits and see where your time goes.",
  robots: { index: false, follow: false },
  // Opens full screen from the iPhone home screen (needed there for notifications).
  appleWebApp: { capable: true, title: "TimeTracker", statusBarStyle: "default" },
}

export const viewport: Viewport = {
  // Lets the phone design use the whole screen; safe-area padding keeps controls clear of notches.
  // Pinch-zoom stays allowed (WCAG 1.4.4).
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f6fb" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Themes are rendered on the server from saved preferences, so the page paints in the right theme.
  const { appearance, theme, photo } = await getAppearanceContext()
  return (
    <html
      lang="en"
      className={cn(geistSans.variable, geistMono.variable, "h-full antialiased", theme.mode === "dark" && "dark")}
      {...appearanceAttributes(appearance, theme.id)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <div aria-hidden className="app-backdrop">
          {photo && <Image src={photoUrl(photo, 2400)} alt="" fill unoptimized priority className="object-cover" style={{ backgroundColor: photo.color }} />}
        </div>
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  )
}
