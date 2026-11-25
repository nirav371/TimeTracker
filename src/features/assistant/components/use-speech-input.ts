"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"

// Speech to text with the browser's own recognition (Web Speech API). Chrome
// and Edge send the audio to their speech service to turn it into text; Safari
// may do it on the device. Nothing is recorded by TimeTracker itself.

type Recognition = {
  lang: string
  interimResults: boolean
  continuous: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onend: (() => void) | null
  onerror: ((event: { error: string }) => void) | null
}

function recognitionClass(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

const noop = () => () => {}

export function useSpeechInput(onFinal: (text: string) => void) {
  // Known only in the browser; false while rendering on the server.
  const supported = useSyncExternalStore(noop, () => recognitionClass() !== null, () => false)
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState("")
  const [error, setError] = useState<string | null>(null)
  const recognition = useRef<Recognition | null>(null)
  const latest = useRef(onFinal)
  useEffect(() => {
    latest.current = onFinal
  })
  useEffect(() => () => recognition.current?.abort(), [])

  function start() {
    const Klass = recognitionClass()
    if (!Klass || listening) return
    const r = new Klass()
    r.lang = navigator.language || "en-GB"
    r.interimResults = true
    r.continuous = false
    let finalText = ""
    r.onresult = (event) => {
      let heard = ""
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) finalText += result[0].transcript
        else heard += result[0].transcript
      }
      setInterim(finalText + heard)
    }
    r.onerror = (event) => {
      setError(event.error === "not-allowed" || event.error === "service-not-allowed" ? "Microphone access was blocked. Allow it in the browser's site settings." : event.error === "no-speech" ? "I didn't hear anything." : "Speech recognition stopped.")
    }
    r.onend = () => {
      setListening(false)
      setInterim("")
      recognition.current = null
      if (finalText.trim()) latest.current(finalText.trim())
    }
    recognition.current = r
    setError(null)
    setListening(true)
    r.start()
  }

  function stop() {
    recognition.current?.stop()
  }

  return { supported, listening, interim, error, start, stop }
}
