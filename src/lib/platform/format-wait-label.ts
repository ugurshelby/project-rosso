/** Spotify cooldown / rate-limit sürelerini kullanıcıya okunur biçimde yazar. */
export function formatWaitLabel(seconds: number): string {
  if (seconds < 90) return `${seconds} saniye`
  const mins = Math.round(seconds / 60)
  if (mins < 90) return `${mins} dakika`
  return `${Math.round(mins / 60)} saat`
}
