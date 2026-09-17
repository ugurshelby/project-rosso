/**
 * Micro-Tactile & Acoustic Engine for Musical Journey.
 *
 * Requirements:
 * 1. Web Audio low-frequency oscillator (55Hz) strictly opt-in and bound to
 *    an explicit initial user tap.
 * 2. Android Chrome haptic pulse: navigator.vibrate(8) when crossing annual chapter boundaries.
 * 3. 60fps compositor safety — zero main thread blocking.
 */

class JourneyAudioEngine {
  private ctx: AudioContext | null = null
  private osc: OscillatorNode | null = null
  private gainNode: GainNode | null = null
  private filterNode: BiquadFilterNode | null = null
  private isEnabled = false

  public get enabled(): boolean {
    return this.isEnabled
  }

  /**
   * Initializes audio context and sub-bass drone ONLY upon an explicit user gesture.
   */
  public async enable(): Promise<boolean> {
    if (typeof window === 'undefined') return false

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return false

      if (!this.ctx) {
        this.ctx = new AudioCtx({ latencyHint: 'interactive' })
      }

      if (this.ctx.state === 'suspended') {
        await this.ctx.resume()
      }

      if (!this.osc) {
        // 55Hz (A1) low-frequency fundamental
        this.osc = this.ctx.createOscillator()
        this.osc.type = 'sine'
        this.osc.frequency.setValueAtTime(55, this.ctx.currentTime)

        // Biquad low-pass filter to keep sound warm and deeply acoustic
        this.filterNode = this.ctx.createBiquadFilter()
        this.filterNode.type = 'lowpass'
        this.filterNode.frequency.setValueAtTime(110, this.ctx.currentTime)
        this.filterNode.Q.setValueAtTime(1.5, this.ctx.currentTime)

        // Subdued gain envelope (ambient sub-resonance)
        this.gainNode = this.ctx.createGain()
        this.gainNode.gain.setValueAtTime(0.0001, this.ctx.currentTime)
        // Gentle ramp up to subtle audible level
        this.gainNode.gain.exponentialRampToValueAtTime(0.025, this.ctx.currentTime + 1.2)

        this.osc.connect(this.filterNode)
        this.filterNode.connect(this.gainNode)
        this.gainNode.connect(this.ctx.destination)

        this.osc.start()
      } else if (this.gainNode) {
        this.gainNode.gain.cancelScheduledValues(this.ctx.currentTime)
        this.gainNode.gain.exponentialRampToValueAtTime(0.025, this.ctx.currentTime + 0.3)
      }

      this.isEnabled = true
      return true
    } catch (err) {
      console.warn('JourneyAudioEngine: Failed to activate audio context', err)
      this.isEnabled = false
      return false
    }
  }

  /**
   * Mutes and pauses the oscillator.
   */
  public disable(): void {
    if (!this.ctx || !this.gainNode) {
      this.isEnabled = false
      return
    }

    try {
      const now = this.ctx.currentTime
      this.gainNode.gain.cancelScheduledValues(now)
      this.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.3)
      this.isEnabled = false
    } catch {
      this.isEnabled = false
    }
  }

  /**
   * Toggle acoustic state.
   */
  public async toggle(): Promise<boolean> {
    if (this.isEnabled) {
      this.disable()
      return false
    }
    return this.enable()
  }

  /**
   * Triggers tactile sub-harmonic boundary pulse (55Hz -> 68Hz -> 55Hz swell).
   */
  public pulseBoundary(intensity = 1.0): void {
    // 1. Android Chrome Haptic Feedback (8ms micro-pulse)
    triggerChapterHaptic()

    // 2. Web Audio acoustic pulse (only if user explicitly opted in)
    if (!this.isEnabled || !this.ctx || !this.osc || !this.gainNode) return

    try {
      const now = this.ctx.currentTime
      const targetGain = Math.min(0.09, 0.03 + 0.05 * intensity)

      // Frequency swell
      this.osc.frequency.cancelScheduledValues(now)
      this.osc.frequency.setValueAtTime(55, now)
      this.osc.frequency.linearRampToValueAtTime(68, now + 0.08)
      this.osc.frequency.linearRampToValueAtTime(55, now + 0.22)

      // Gain swell
      this.gainNode.gain.cancelScheduledValues(now)
      this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, now)
      this.gainNode.gain.linearRampToValueAtTime(targetGain, now + 0.07)
      this.gainNode.gain.exponentialRampToValueAtTime(0.025, now + 0.35)
    } catch {}
  }
}

let lastHapticTimestamp = 0

/**
 * Kullanıcı sayfayla en az bir kez etkileşime girdi mi?
 *
 * ⚠ 2026-09-17: `navigator.vibrate()`, sayfada HENÜZ bir kullanıcı jesti
 * olmadan çağrılırsa Chrome isteği reddedip konsola hata basar — ve bu bir
 * exception DEĞİL, dönüş değeri `false` olduğu için try/catch onu yakalamaz.
 * Journey sayfası kaydırma sırasında bölüm sınırı geçildiğinde titreşim
 * istediği için, ilk tıklama/tuş öncesi kaydırmada konsol hatayla doluyordu.
 *
 * Titreşim zaten yalnızca gerçek dokunuşun ardından anlamlı; ilk jeste kadar
 * sessizce atlamak hem doğru davranış hem de gürültüyü kaynağında kesiyor.
 */
let kullaniciEtkilesti = false
if (typeof window !== 'undefined') {
  const isaretle = () => {
    kullaniciEtkilesti = true
  }
  window.addEventListener('pointerdown', isaretle, { once: true, passive: true })
  window.addEventListener('keydown', isaretle, { once: true, passive: true })
  window.addEventListener('touchstart', isaretle, { once: true, passive: true })
}

/**
 * Android Chrome micro-tactile vibration (8ms).
 * Safe against non-supporting browsers, desktop environments, or permission rejections.
 * Throttled with a 200ms cooldown to avoid spamming the Android motor during rapid chrono-scrubbing.
 */
export function triggerChapterHaptic(): void {
  if (typeof window === 'undefined') return
  if (!kullaniciEtkilesti) return

  const now = Date.now()
  if (now - lastHapticTimestamp < 200) return
  lastHapticTimestamp = now

  if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(8)
    } catch {}
  }
}

export const journeyAudio = new JourneyAudioEngine()
