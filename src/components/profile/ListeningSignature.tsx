import type { PeakHour, Streak } from '@/lib/profile/queries'

interface ListeningSignatureProps {
  discoveryScore: number
  peakHour: PeakHour | null
  streak: Streak
}

function formatHour(hour: number): string {
  const h = hour.toString().padStart(2, '0')
  return `${h}:00`
}

export function ListeningSignature({
  discoveryScore,
  peakHour,
  streak,
}: ListeningSignatureProps) {
  return (
    <section>
      <h3 className="font-display text-lg font-bold text-(--color-text-primary) mb-3">
        Dinleme İmzan
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Discovery Score donut */}
        <div className="card flex flex-col items-center justify-center gap-3 p-5">
          <div
            role="img"
            aria-label={`Keşif skoru: ${discoveryScore} / 100`}
            className="relative size-28 rounded-full grid place-items-center"
            style={{
              background: `conic-gradient(var(--color-accent) ${discoveryScore * 3.6}deg, var(--color-border) 0deg)`,
            }}
          >
            <div className="size-20 rounded-full bg-(--color-bg) grid place-items-center">
              <span className="font-display text-2xl font-bold text-(--color-text-primary)">
                {discoveryScore}
              </span>
            </div>
          </div>
          <p className="font-(--font-jetbrains-mono) text-[0.65rem] uppercase tracking-wide text-(--color-text-tertiary)">
            Keşif Skoru
          </p>
        </div>

        {/* Peak Listening */}
        <SignatureStat
          label="En Yoğun Saat"
          value={peakHour ? formatHour(peakHour.hour) : '—'}
          sub={peakHour ? `${peakHour.playCount.toLocaleString('tr-TR')} çalma` : 'Veri yok'}
        />

        {/* Longest Streak */}
        <SignatureStat
          label="En Uzun Seri"
          value={`${streak.longestDays} gün`}
          sub="ardışık dinleme"
        />
      </div>
    </section>
  )
}

function SignatureStat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-1 p-5 text-center">
      <span className="font-display text-3xl font-bold text-(--color-text-primary)">{value}</span>
      <span className="text-xs text-(--color-text-secondary)">{sub}</span>
      <span className="font-(--font-jetbrains-mono) text-[0.65rem] uppercase tracking-wide text-(--color-text-tertiary) mt-1">
        {label}
      </span>
    </div>
  )
}
