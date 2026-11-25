import { getTheme, SYSTEM_THEMES, type ThemeDef } from "@/lib/themes"
import { cn } from "@/lib/utils"

// Small preview cards for the theme pickers (Settings › Appearance and the
// welcome). Decorative: the label next to each card names the theme.

export function ThemePreview({ theme, className }: { theme: ThemeDef; className?: string }) {
  const p = theme.preview
  return (
    <div
      aria-hidden
      // Each theme's real scene (themes.css); Nature's is a photo, so it gets a hint of one.
      className={cn("relative h-24 overflow-hidden rounded-lg", theme.backdrop !== "photo" && `scene-${theme.id}`, className)}
      style={
        theme.backdrop === "photo"
          ? { backgroundColor: p.background, backgroundImage: `radial-gradient(120% 90% at 15% 0%, ${p.glow}66, transparent 60%), linear-gradient(180deg, #1e3a2a, #0f1f17)` }
          : undefined
      }
    >
      <div
        className="absolute inset-x-3 top-3 bottom-3 z-10 flex gap-2 rounded-md p-2"
        style={{ background: p.panel, border: `1px solid ${theme.mode === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)"}`, backdropFilter: theme.glass ? "blur(6px)" : undefined }}
      >
        <div className="w-1/4 space-y-1.5">
          <div className="h-1.5 w-full rounded-full" style={{ background: p.text, opacity: 0.7 }} />
          <div className="h-1.5 w-3/4 rounded-full" style={{ background: p.text, opacity: 0.35 }} />
          <div className="h-1.5 w-2/3 rounded-full" style={{ background: p.text, opacity: 0.35 }} />
        </div>
        <div className="flex-1 space-y-1.5">
          <div className="h-2 w-1/2 rounded-full" style={{ background: p.text, opacity: 0.85 }} />
          <div className="h-6 rounded" style={{ background: p.glow, opacity: 0.85 }} />
          <div className="h-1.5 w-5/6 rounded-full" style={{ background: p.text, opacity: 0.3 }} />
        </div>
      </div>
    </div>
  )
}

/** "Match my device": Daylight and Midnight side by side. */
export function SystemPreview({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("grid h-24 grid-cols-2 overflow-hidden rounded-lg", className)}>
      <ThemePreview theme={getTheme(SYSTEM_THEMES.light)} className="h-full rounded-none" />
      <ThemePreview theme={getTheme(SYSTEM_THEMES.dark)} className="h-full rounded-none" />
    </div>
  )
}
