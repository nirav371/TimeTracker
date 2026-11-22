"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { useLayout } from "@/components/layout/layout-context"
import { XIcon } from "lucide-react"

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

// On the phone design a dialog is a bottom sheet: it rises from the bottom
// within thumb reach, scrolls when tall, keeps its footer (Save) in view, and
// closes with a swipe down on its handle. The close button stays for keyboard
// and screen-reader users.
const SHEET_CLOSE_DISTANCE = 96

function SheetHandle({ popupRef, closeRef }: { popupRef: React.RefObject<HTMLDivElement | null>; closeRef: React.RefObject<HTMLButtonElement | null> }) {
  const start = React.useRef<{ y: number; id: number } | null>(null)

  function move(dy: number) {
    const popup = popupRef.current
    if (!popup) return
    popup.style.transition = "none"
    popup.style.transform = `translateY(${Math.max(0, dy)}px)`
  }

  function end(dy: number) {
    const popup = popupRef.current
    start.current = null
    if (!popup) return
    popup.style.transition = ""
    popup.style.transform = ""
    if (dy > SHEET_CLOSE_DISTANCE) closeRef.current?.click()
  }

  return (
    <div
      aria-hidden
      className="-mx-4 -mt-2 flex h-7 cursor-grab touch-none items-center justify-center"
      onPointerDown={(e) => {
        start.current = { y: e.clientY, id: e.pointerId }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => start.current && move(e.clientY - start.current.y)}
      onPointerUp={(e) => start.current && end(e.clientY - start.current.y)}
      onPointerCancel={() => end(0)}
    >
      <span className="h-1.5 w-10 rounded-full bg-foreground/25" />
    </div>
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  sheet,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
  /** Bottom sheet; defaults to on in the phone design. */
  sheet?: boolean
}) {
  const layout = useLayout()
  const asSheet = sheet ?? layout === "phone"
  const popupRef = React.useRef<HTMLDivElement | null>(null)
  const closeRef = React.useRef<HTMLButtonElement | null>(null)
  return (
    <DialogPortal>
      <DialogOverlay className={cn(asSheet && "bg-black/40")} />
      <DialogPrimitive.Popup
        ref={popupRef}
        data-slot="dialog-content"
        data-sheet={asSheet || undefined}
        className={cn(
          asSheet
            ? "group/sheet fixed inset-x-0 bottom-0 z-50 mx-auto grid max-h-[92dvh] w-full max-w-lg content-start gap-4 overflow-y-auto overscroll-contain rounded-t-2xl bg-popover px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] text-sm text-popover-foreground ring-1 ring-foreground/10 outline-none glass-surface transition-transform duration-200 data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:slide-out-to-bottom"
            : "fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 glass-surface rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          // Desktop widths ("sm:max-w-md") don't apply to a full-width sheet.
          asSheet && typeof className === "string" ? className.replace(/\bsm:max-w-\S+/g, "") : className
        )}
        {...props}
      >
        {asSheet && <SheetHandle popupRef={popupRef} closeRef={closeRef} />}
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            ref={closeRef}
            data-slot="dialog-close"
            render={
              <Button
                variant="ghost"
                className={cn("absolute right-2", asSheet ? "top-3 size-11" : "top-2")}
                size="icon-sm"
              />
            }
          >
            <XIcon
            />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
        // In a sheet the footer sticks to the bottom so Save is always in reach.
        "group-data-[sheet]/sheet:sticky group-data-[sheet]/sheet:bottom-[calc(-1*max(1rem,env(safe-area-inset-bottom)))] group-data-[sheet]/sheet:-mb-[max(1rem,env(safe-area-inset-bottom))] group-data-[sheet]/sheet:flex-col-reverse group-data-[sheet]/sheet:rounded-none group-data-[sheet]/sheet:bg-popover group-data-[sheet]/sheet:pb-[max(1rem,env(safe-area-inset-bottom))] group-data-[sheet]/sheet:*:h-11",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "font-heading text-base leading-none font-medium",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
