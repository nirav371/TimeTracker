"use client"

import { useRef, useState, type ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { useHaptics } from "@/components/layout/layout-context"
import { cn } from "@/lib/utils"

export type SwipeAction = { label: string; icon: LucideIcon; /** Background of the revealed action. */ color: string; onCommit: () => void }

const COMMIT_AT = 88

/**
 * A list row you can swipe on the phone: right for one action, left for
 * another. Vertical swipes still scroll the list, and a light tap of
 * vibration marks the point where letting go will act. Swiping is a shortcut
 * only; every action must also be reachable from the row's own controls.
 */
export function SwipeRow({
  enabled,
  left,
  right,
  className,
  children,
}: {
  enabled: boolean
  /** Revealed when swiping right. */
  left?: SwipeAction
  /** Revealed when swiping left. */
  right?: SwipeAction
  className?: string
  children: ReactNode
}) {
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const start = useRef<{ x: number; y: number; axis: "x" | "y" | null; armed: boolean } | null>(null)
  const swiped = useRef(false)
  const buzz = useHaptics()

  if (!enabled) return <li className={className}>{children}</li>

  function end() {
    const s = start.current
    start.current = null
    setDragging(false)
    if (s?.axis === "x") {
      if (dx >= COMMIT_AT && left) left.onCommit()
      else if (dx <= -COMMIT_AT && right) right.onCommit()
    }
    setDx(0)
  }

  const action = dx > 0 ? left : dx < 0 ? right : undefined
  const ready = Math.abs(dx) >= COMMIT_AT

  return (
    <li className="relative overflow-hidden">
      {action && (
        <div
          aria-hidden
          className={cn("absolute inset-0 flex items-center gap-2 px-5 text-sm font-medium text-white", dx < 0 && "justify-end")}
          style={{ backgroundColor: action.color, opacity: ready ? 1 : 0.75 }}
        >
          <action.icon className={cn("size-5 transition-transform", ready && "scale-125")} />
          {action.label}
        </div>
      )}
      <div
        className={cn(className, "relative touch-pan-y", (dragging || dx !== 0) && "bg-popover")}
        style={{ transform: dx ? `translateX(${dx}px)` : undefined, transition: dragging ? "none" : "transform 200ms ease-out" }}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return
          start.current = { x: e.clientX, y: e.clientY, axis: null, armed: false }
          swiped.current = false
        }}
        onPointerMove={(e) => {
          const s = start.current
          if (!s) return
          const mx = e.clientX - s.x
          const my = e.clientY - s.y
          if (!s.axis) {
            if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.3) {
              s.axis = "x"
              swiped.current = true
              setDragging(true)
              e.currentTarget.setPointerCapture(e.pointerId)
            } else if (Math.abs(my) > 10) {
              start.current = null // a scroll, not a swipe
              return
            } else return
          }
          const limit = (mx > 0 && !left) || (mx < 0 && !right) ? 0 : 140
          const next = Math.max(-limit, Math.min(limit, mx))
          const armed = Math.abs(next) >= COMMIT_AT
          if (armed !== s.armed) {
            s.armed = armed
            if (armed) buzz(10)
          }
          setDx(next)
        }}
        onPointerUp={end}
        onPointerCancel={() => {
          start.current = null
          setDragging(false)
          setDx(0)
        }}
        onClickCapture={(e) => {
          // A swipe that ends over a button must not also press it.
          if (swiped.current) {
            e.preventDefault()
            e.stopPropagation()
            swiped.current = false
          }
        }}
      >
        {children}
      </div>
    </li>
  )
}
