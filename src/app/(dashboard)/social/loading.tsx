import { Skeleton } from '@/components/ui/skeleton'

// Keşif sayfası yükleme iskeleti — eşleşme kartları + öneri ızgarası yerini tutar.
export default function DiscoverLoading() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
      <div>
        <Skeleton height="1.6rem" width="9rem" radius="6px" />
        <Skeleton height="0.8rem" width="16rem" radius="4px" style={{ marginTop: '0.5rem' }} />
      </div>

      {/* Günlük eşleşmeler */}
      <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            style={{
              display: 'flex', gap: 'var(--space-4)', alignItems: 'center',
              padding: 'var(--space-4)', border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-xl)', background: 'var(--color-surface)',
            }}
          >
            <Skeleton height="72px" width="72px" radius="50%" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <Skeleton height="1rem" width="45%" radius="4px" />
              <Skeleton height="0.75rem" width="30%" radius="4px" style={{ marginTop: '0.4rem' }} />
              <Skeleton height="0.75rem" width="60%" radius="4px" style={{ marginTop: '0.6rem' }} />
            </div>
          </div>
        ))}
      </div>

      {/* Öneriler */}
      <div>
        <Skeleton height="0.7rem" width="6rem" radius="4px" />
        <div
          style={{
            display: 'grid', gap: 'var(--space-4)', marginTop: 'var(--space-4)',
            gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
          }}
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i}>
              <Skeleton height="160px" width="100%" radius="12px" />
              <Skeleton height="0.85rem" width="70%" radius="4px" style={{ marginTop: '0.5rem' }} />
              <Skeleton height="0.7rem" width="45%" radius="4px" style={{ marginTop: '0.3rem' }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
