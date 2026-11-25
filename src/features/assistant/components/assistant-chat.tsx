"use client"

import { useEffect, useEffectEvent, useRef, useState, useTransition, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Check, Loader2, Mic, MicOff, RotateCcw, SendHorizontal, Undo2, Volume2, VolumeX, X } from "lucide-react"
import { toast } from "sonner"
import { useHaptics, useLayout } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { speak, stopSpeaking } from "@/lib/ambient-sound"
import type { ChatAction, ChatLine } from "@/lib/assistant"
import { cn } from "@/lib/utils"
import { askAssistant, decideAction, undoAction } from "../actions"
import type { ChatState } from "../engine"
import { useSpeechInput } from "./use-speech-input"

const SUGGESTIONS = ["What's on today?", "Add a task to call the bank tomorrow", "How much did I focus this week?", "Mark meditation done"]

const STATUS_TEXT: Record<ChatAction["status"], string> = {
  proposed: "Waiting for you",
  done: "Done",
  declined: "Not done",
  failed: "Didn't work",
  undone: "Undone",
}

type Props = {
  initial: ChatState
  voiceOn: boolean
  /** A question passed in from elsewhere (the Today widget or ⌘K). */
  initialQuery: string | null
  /** Rendered on the server (the "Why this works"-style aside, examples). */
  aside?: ReactNode
}

export function AssistantChat({ initial, voiceOn, initialQuery, aside }: Props) {
  const phone = useLayout() === "phone"
  const router = useRouter()
  const buzz = useHaptics()
  const [chat, setChat] = useState<ChatState>(initial)
  const [draft, setDraft] = useState("")
  const [waiting, setWaiting] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [readAloud, setReadAloud] = useState(false)
  const sentInitial = useRef(false)
  const bottom = useRef<HTMLDivElement>(null)
  const actions = new Map(chat.actions.map((a) => [a.id, a]))

  function apply(result: { ok: true; data: ChatState } | { ok: false; error: string }, spoken = false) {
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    setChat(result.data)
    const last = result.data.lines.at(-1)
    // Spoken questions get spoken answers (or always, with read-aloud on).
    if (last?.role === "assistant" && last.text && (spoken || readAloud)) speak(last.text)
  }

  function send(text: string, spoken = false) {
    const message = text.trim()
    if (!message || pending) return
    stopSpeaking()
    setDraft("")
    setWaiting(message)
    startTransition(async () => {
      try {
        apply(await askAssistant(chat.conversationId, message, spoken), spoken)
      } catch {
        toast.error("Could not reach the server.")
      } finally {
        setWaiting(null)
      }
    })
  }

  function act(run: () => Promise<{ ok: true; data: ChatState } | { ok: false; error: string }>) {
    buzz(8)
    startTransition(async () => {
      try {
        apply(await run())
      } catch {
        toast.error("Could not reach the server.")
      }
    })
  }

  const speech = useSpeechInput((text) => send(text, true))

  // A question handed over in the address (?q=…) is asked once, then the address is tidied.
  const askOnArrival = useEffectEvent((query: string) => {
    router.replace("/assistant", { scroll: false })
    queueMicrotask(() => send(query))
  })
  useEffect(() => {
    if (!initialQuery || sentInitial.current) return
    sentInitial.current = true
    askOnArrival(initialQuery)
  }, [initialQuery])

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end", behavior: "smooth" })
  }, [chat.lines.length, waiting])

  const lines: ChatLine[] = waiting ? [...chat.lines, { role: "user", text: waiting }] : chat.lines
  const big = cn(phone && "h-11")

  const composer = (
    <form
      className={cn("grid gap-2", phone && "glass-surface sticky bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] z-20 rounded-2xl p-2")}
      onSubmit={(e) => {
        e.preventDefault()
        send(draft)
      }}
    >
      {(speech.listening || speech.error) && (
        <p aria-live="polite" className="px-1 text-sm text-muted-foreground">
          {speech.listening ? speech.interim || "Listening…" : speech.error}
        </p>
      )}
      <div className="flex items-end gap-2">
        <Textarea
          aria-label="Ask or tell the assistant"
          placeholder={voiceOn && speech.supported ? "Ask, tell, or tap the mic…" : "Ask or tell…"}
          className="max-h-40 min-h-11 flex-1 resize-none"
          rows={1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              send(draft)
            }
          }}
          disabled={pending && !!waiting}
        />
        {voiceOn && speech.supported && (
          <Button
            type="button"
            variant={speech.listening ? "default" : "outline"}
            size="icon"
            className={cn("shrink-0", phone ? "size-11" : "size-10")}
            aria-pressed={speech.listening}
            aria-label={speech.listening ? "Stop listening" : "Speak"}
            onClick={() => (speech.listening ? speech.stop() : speech.start())}
            disabled={pending}
          >
            {speech.listening ? <MicOff /> : <Mic />}
          </Button>
        )}
        <Button type="submit" size="icon" className={cn("shrink-0", phone ? "size-11" : "size-10")} aria-label="Send" disabled={pending || !draft.trim()}>
          {pending && waiting ? <Loader2 className="animate-spin" /> : <SendHorizontal />}
        </Button>
      </div>
    </form>
  )

  const conversation = (
    <div className="grid content-start gap-4">
      <div role="log" aria-live="polite" aria-label="Conversation" className="grid gap-4">
        {lines.length === 0 && (
          <div className="grid gap-3 py-6">
            <p className="text-sm text-muted-foreground">Ask about your day, or tell it what to change. Every change waits for your OK, and you can undo it after.</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <Button key={s} variant="outline" size="sm" className={cn("rounded-full", big)} onClick={() => send(s)} disabled={pending}>
                  {s}
                </Button>
              ))}
            </div>
          </div>
        )}
        {lines.map((line, i) =>
          line.role === "user" ? (
            <div key={i} className="max-w-[85%] justify-self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground">
              {line.spoken && <Mic aria-label="Spoken" className="mr-1.5 inline size-3.5 opacity-70" />}
              {line.text}
            </div>
          ) : (
            <div key={i} className="grid max-w-[92%] gap-2">
              {line.text && <p className="text-[15px] leading-relaxed whitespace-pre-line">{line.text}</p>}
              {line.actionIds.map((id) => {
                const a = actions.get(id)
                return a ? <ActionCard key={id} action={a} big={big} disabled={pending} onDecide={(ok) => act(() => decideAction(id, ok))} onUndo={() => act(() => undoAction(id))} /> : null
              })}
              {line.actionIds.filter((id) => actions.get(id)?.status === "proposed").length > 1 && (
                <Button
                  size="sm"
                  className={cn("justify-self-start", big)}
                  disabled={pending}
                  onClick={() =>
                    act(async () => {
                      let last: Awaited<ReturnType<typeof decideAction>> = { ok: true, data: chat }
                      for (const id of line.actionIds) if (actions.get(id)?.status === "proposed") last = await decideAction(id, true)
                      return last
                    })
                  }
                >
                  <Check />
                  Confirm all
                </Button>
              )}
            </div>
          ),
        )}
        {pending && waiting && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Thinking…
          </p>
        )}
      </div>
      <div ref={bottom} />
    </div>
  )

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="ghost"
        size="sm"
        className={big}
        aria-pressed={readAloud}
        onClick={() => {
          if (readAloud) stopSpeaking()
          setReadAloud(!readAloud)
        }}
      >
        {readAloud ? <Volume2 /> : <VolumeX />}
        {readAloud ? "Reading replies aloud" : "Read replies aloud"}
      </Button>
      {chat.lines.length > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className={big}
          onClick={() => {
            stopSpeaking()
            setChat({ conversationId: null, lines: [], actions: [] })
          }}
          disabled={pending}
        >
          <RotateCcw />
          New conversation
        </Button>
      )}
    </div>
  )

  if (phone) {
    return (
      <div className="grid gap-4">
        {toolbar}
        {conversation}
        {composer}
      </div>
    )
  }
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="grid max-w-2xl content-start gap-5">
        {toolbar}
        {conversation}
        {composer}
      </div>
      {aside}
    </div>
  )
}

function ActionCard({ action, big, disabled, onDecide, onUndo }: { action: ChatAction; big: string; disabled: boolean; onDecide: (ok: boolean) => void; onUndo: () => void }) {
  const tone = action.status === "done" ? "ring-emerald-500/40" : action.status === "failed" ? "ring-destructive/40" : action.status === "proposed" ? "ring-primary/40" : "ring-foreground/10"
  return (
    <div className={cn("grid gap-2 rounded-xl bg-card/70 p-3 ring-1", tone)}>
      <div className="grid gap-0.5">
        <p className="text-xs text-muted-foreground">
          {action.title} · <span className={cn(action.status === "failed" && "text-destructive")}>{STATUS_TEXT[action.status]}</span>
        </p>
        <p className={cn("text-sm font-medium", (action.status === "declined" || action.status === "undone") && "text-muted-foreground line-through")}>{action.summary}</p>
        {action.error && action.status === "failed" && <p className="text-xs text-destructive">{action.error}</p>}
      </div>
      {action.status === "proposed" && (
        <div className="flex gap-2">
          <Button size="sm" className={big} disabled={disabled} onClick={() => onDecide(true)}>
            <Check />
            Confirm
          </Button>
          <Button size="sm" variant="outline" className={big} disabled={disabled} onClick={() => onDecide(false)}>
            <X />
            Cancel
          </Button>
        </div>
      )}
      {action.undoable && (
        <Button size="sm" variant="ghost" className={cn("justify-self-start", big)} disabled={disabled} onClick={onUndo}>
          <Undo2 />
          Undo
        </Button>
      )}
    </div>
  )
}
