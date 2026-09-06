const NF = new Intl.NumberFormat('en-US')

export function formatDate(iso: string | null): string | null {
  if (!iso) return null
  return new Date(iso).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** Dakikayı insan diline çevirir: 565 → "9s 25dk". */
export function formatMinutes(mins: number): string {
  if (mins < 60) return `${NF.format(mins)} dk`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${NF.format(h)} saat` : `${NF.format(h)}s ${m}dk`
}
