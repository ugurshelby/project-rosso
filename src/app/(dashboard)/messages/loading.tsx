import { Skeleton } from '@/components/ui/skeleton'

// Mesajlar sayfası yükleme iskeleti — sohbet listesi satırları.
export default function MessagesLoading() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div>
        <Skeleton height="1.6rem" width="8rem" radius="6px" />
        <Skeleton height="0.8rem" width="14rem" radius="4px" style={{ marginTop: '0.5rem' }} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            style={{
              display: 'flex', gap: 'var(--space-3)', alignItems: 'center',
              padding: 'var(--space-4) 0',
              borderBottom: '1px solid var(--color-border)',
            }}
          >
            <Skeleton height="48px" width="48px" radius="50%" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <Skeleton height="0.9rem" width="35%" radius="4px" />
              <Skeleton height="0.75rem" width="65%" radius="4px" style={{ marginTop: '0.4rem' }} />
            </div>
            <Skeleton height="0.7rem" width="2.5rem" radius="4px" />
          </div>
        ))}
      </div>
    </div>
  )
}
