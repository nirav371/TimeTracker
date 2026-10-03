import Link from "next/link"
import { cn } from "@/lib/utils"

/** Tab-like links that keep state in the URL, so pages stay server-rendered. */
export function SegmentLinks({ items, className }: { items: { href: string; label: React.ReactNode; active: boolean }[]; className?: string }) {
  return (
    <nav className={cn("inline-flex rounded-lg bg-muted p-[3px]", className)}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "rounded-md px-3 py-1 text-sm font-medium whitespace-nowrap text-foreground/60 transition-colors hover:text-foreground",
            item.active && "bg-background text-foreground shadow-sm",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
