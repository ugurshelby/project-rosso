/**
 * Sınırlı eşzamanlılık yardımcısı — `Promise.allSettled` ile aynı sözleşme
 * (sıra korunur, hata fırlatmaz), tek fark: aynı anda en fazla `limit` iş.
 *
 * Mood turu 12 mood'u bu havuzla üretir: SQL RPC'leri aynı anda yığılmaz.
 *
 * @param limit 1'den küçük verilirse 1'e yükseltilir (sıralı çalışma).
 */
export async function havuzlaCalistir<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const sonuclar = new Array<PromiseSettledResult<R>>(items.length)
  if (items.length === 0) return sonuclar

  let sonraki = 0

  const isci = async (): Promise<void> => {
    for (;;) {
      const i = sonraki
      sonraki += 1
      if (i >= items.length) return
      try {
        sonuclar[i] = { status: 'fulfilled', value: await fn(items[i]) }
      } catch (reason) {
        sonuclar[i] = { status: 'rejected', reason }
      }
    }
  }

  const isciSayisi = Math.min(Math.max(Math.floor(limit), 1), items.length)
  await Promise.all(Array.from({ length: isciSayisi }, isci))
  return sonuclar
}
