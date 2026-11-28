import { Skeleton } from '@/components/ui/skeleton'

/** Albüm detay — 1:1 kapak + başlık + stat bento + parça listesi iskeleti (kural-performans §4.2). */
export default function AlbumLoading() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', padding: '8px 0' }}>
      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <Skeleton height="200px" width="200px" radius="16px" style={{ flexShrink: 0 }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minWidth: '220px' }}>
          <Skeleton height="0.75rem" width="4rem" radius="4px" />
          <Skeleton height="2.25rem" width="70%" radius="8px" />
          <Skeleton height="1rem" width="12rem" radius="4px" />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '16px' }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} height="5rem" radius="12px" />
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <Skeleton height="0.9rem" width="9rem" radius="4px" />
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <Skeleton height="44px" width="44px" radius="8px" style={{ flexShrink: 0 }} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <Skeleton height="0.85rem" width={`${68 - i * 4}%`} radius="4px" />
              <Skeleton height="0.65rem" width="28%" radius="4px" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
