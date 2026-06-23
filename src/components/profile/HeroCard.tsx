import { LivingAvatar, type Mood } from './LivingAvatar'
import type { ListeningStats } from '@/lib/profile/queries'

interface HeroCardProps {
  displayName: string
  handle: string
  memberSince: string | null
  archetype: string
  mood: Mood
  dominantGenre?: string | null
  stats: ListeningStats
}

export function HeroCard({
  displayName,
  handle,
  memberSince,
  archetype,
  mood,
  dominantGenre,
  stats,
}: HeroCardProps) {
  return (
    <section className="card flex flex-col md:flex-row items-center gap-8 p-6 md:p-8">
      <div className="shrink-0 pb-8 md:pb-0">
        <LivingAvatar mood={mood} genre={dominantGenre} liveliness={1.4} showMemphis />
      </div>

      <div className="flex-1 text-center md:text-left">
        <p className="font-(--font-jetbrains-mono) text-xs tracking-wide text-(--color-accent)">
          {archetype}
        </p>
        <h2 className="font-display text-3xl font-extrabold text-(--color-text-primary) mt-1">
          {displayName}
        </h2>
        <p className="font-(--font-jetbrains-mono) text-sm text-(--color-text-secondary) mt-0.5">
          {handle}
          {memberSince ? ` · ${memberSince}’den beri` : ''}
        </p>

        {/* Mini stat strip */}
        <dl className="grid grid-cols-3 gap-4 mt-6">
          <Stat label="Bu ay (dk)" value={stats.minutesThisMonth.toLocaleString('tr-TR')} />
          <Stat label="Vault şarkı" value={stats.vaultTracks.toLocaleString('tr-TR')} />
          <Stat label="Gece yarısı" value={`%${stats.afterMidnightPct}`} />
        </dl>
      </div>
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dd className="font-display text-2xl font-bold text-(--color-text-primary)">{value}</dd>
      <dt className="font-(--font-jetbrains-mono) text-[0.65rem] tracking-wide text-(--color-text-tertiary) mt-0.5">
        {label}
      </dt>
    </div>
  )
}
