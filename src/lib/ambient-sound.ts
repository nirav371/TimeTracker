// Soft nature sounds for the routine player, made live with the Web Audio
// API: no audio files to download. Natural sounds lower stress and lift mood
// (Buxton et al. 2021). Kept quiet and faded in and out; browser only.

export type AmbientKind = "water" | "birds" | "wind"
export const AMBIENT_ORDER: readonly AmbientKind[] = ["water", "birds", "wind"]

const FADE = 0.8
const LEVEL = 0.6

function noiseBuffer(ctx: AudioContext, seconds = 2): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  // Brown-ish noise: white noise, gently low-passed, so it sounds soft.
  let last = 0
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    data[i] = last * 3.5
  }
  return buffer
}

export class AmbientSound {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private bed: { gain: GainNode; stop: () => void } | null = null

  /** Call from a tap or key press: browsers only allow sound after one. */
  unlock() {
    if (typeof window === "undefined") return
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!Ctx) return
      this.ctx = new Ctx()
      this.master = this.ctx.createGain()
      this.master.gain.value = LEVEL
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === "suspended") void this.ctx.resume()
  }

  /** Crossfades to a new nature sound. */
  play(kind: AmbientKind) {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    this.stopBed()
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE)
    gain.connect(this.master)
    const stops: (() => void)[] = []

    const source = ctx.createBufferSource()
    source.buffer = noiseBuffer(ctx)
    source.loop = true
    const filter = ctx.createBiquadFilter()
    const bedGain = ctx.createGain()
    source.connect(filter).connect(bedGain).connect(gain)

    // A slow wobble makes noise sound like moving water or air.
    const lfo = ctx.createOscillator()
    const lfoDepth = ctx.createGain()
    lfo.connect(lfoDepth)

    if (kind === "water") {
      filter.type = "bandpass"
      filter.frequency.value = 900
      filter.Q.value = 0.6
      bedGain.gain.value = 0.09
      lfo.frequency.value = 0.35
      lfoDepth.gain.value = 0.03
      lfoDepth.connect(bedGain.gain)
    } else if (kind === "wind") {
      filter.type = "bandpass"
      filter.frequency.value = 500
      filter.Q.value = 1.2
      bedGain.gain.value = 0.08
      lfo.frequency.value = 0.08
      lfoDepth.gain.value = 300
      lfoDepth.connect(filter.frequency)
    } else {
      // Birds: a faint leafy bed with occasional chirps.
      filter.type = "highpass"
      filter.frequency.value = 2500
      bedGain.gain.value = 0.015
      lfo.frequency.value = 0.2
      lfoDepth.gain.value = 0.005
      lfoDepth.connect(bedGain.gain)
      let timer: ReturnType<typeof setTimeout>
      const chirp = () => {
        const t = ctx.currentTime
        const osc = ctx.createOscillator()
        const env = ctx.createGain()
        const base = 2600 + Math.random() * 1400
        osc.frequency.setValueAtTime(base, t)
        osc.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.4), t + 0.08)
        osc.frequency.exponentialRampToValueAtTime(base * 0.9, t + 0.16)
        env.gain.setValueAtTime(0, t)
        env.gain.linearRampToValueAtTime(0.025, t + 0.02)
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
        osc.connect(env).connect(gain)
        osc.start(t)
        osc.stop(t + 0.2)
        timer = setTimeout(chirp, 900 + Math.random() * 2600)
      }
      timer = setTimeout(chirp, 600)
      stops.push(() => clearTimeout(timer))
    }

    source.start()
    lfo.start()
    stops.push(() => {
      source.stop()
      lfo.stop()
    })
    this.bed = { gain, stop: () => stops.forEach((s) => s()) }
  }

  private stopBed() {
    const ctx = this.ctx
    const bed = this.bed
    if (!ctx || !bed) return
    this.bed = null
    bed.gain.gain.cancelScheduledValues(ctx.currentTime)
    bed.gain.gain.setValueAtTime(bed.gain.gain.value, ctx.currentTime)
    bed.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + FADE)
    setTimeout(() => {
      bed.stop()
      bed.gain.disconnect()
    }, FADE * 1000 + 50)
  }

  /** A soft two-note bell between steps. */
  chime() {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const t = ctx.currentTime
    for (const [freq, level] of [
      [880, 0.12],
      [1318.5, 0.06],
    ] as const) {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = "sine"
      osc.frequency.value = freq
      env.gain.setValueAtTime(0, t)
      env.gain.linearRampToValueAtTime(level, t + 0.01)
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.6)
      osc.connect(env).connect(this.master)
      osc.start(t)
      osc.stop(t + 1.7)
    }
  }

  stop() {
    this.stopBed()
  }

  close() {
    this.stopBed()
    const ctx = this.ctx
    this.ctx = null
    this.master = null
    if (ctx) setTimeout(() => void ctx.close(), FADE * 1000 + 100)
  }
}

/** Reads a step aloud, if the browser can. Cancels anything still being said. */
export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 0.95
  u.pitch = 1
  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel()
}
