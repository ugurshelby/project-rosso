import type { ProfileFavorites, Favorite } from '@/lib/profile/queries'

interface FavoritesStripProps {
  favorites: ProfileFavorites
}

const GRADIENTS = [
  'linear-gradient(135deg, #FFB000 0%, #FF5E7E 100%)',
  'linear-gradient(135deg, #7C3AED 0%, #22D3EE 100%)',
  'linear-gradient(135deg, #34D399 0%, #FBBF24 100%)',
]

export function FavoritesStrip({ favorites }: FavoritesStripProps) {
  const items: { kind: string; fav: Favorite | null }[] = [
    { kind: 'Top Şarkı', fav: favorites.topSong },
    { kind: 'Top Sanatçı', fav: favorites.topArtist },
    { kind: 'Top Tür', fav: favorites.topGenre },
  ]

  return (
    <section>
      <h3 className="font-display text-lg font-bold text-(--color-text-primary) mb-3">
        Favoriler
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {items.map((item, i) => (
          <div key={item.kind} className="card flex items-center gap-3 p-4">
            <div
              className="size-12 rounded-(--radius-md) shrink-0"
              style={{ background: GRADIENTS[i] }}
              aria-hidden
            />
            <div className="min-w-0">
              <p className="font-(--font-jetbrains-mono) text-[0.65rem] uppercase tracking-wide text-(--color-text-tertiary)">
                {item.kind}
              </p>
              <p className="font-semibold text-sm text-(--color-text-primary) truncate">
                {item.fav?.label ?? 'Henüz veri yok'}
              </p>
              {item.fav?.sublabel && (
                <p className="text-xs text-(--color-text-secondary) truncate">
                  {item.fav.sublabel}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
