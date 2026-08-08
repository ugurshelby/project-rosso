import { Skeleton } from '@/components/ui/skeleton'

// Sohbet yükleme iskeleti — üst bar + mesaj balonları + mesaj kutusu.
export default function ChatLoading() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', minHeight: '60dvh' }}>
      {/* Üst bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        <Skeleton height="40px" width="40px" radius="50%" />
        <div>
          <Skeleton height="0.9rem" width="7rem" radius="4px" />
          <Skeleton height="0.7rem" width="5rem" radius="4px" style={{ marginTop: '0.3rem' }} />
        </div>
      </div>

      {/* Mesaj balonları */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', paddingTop: 'var(--space-4)' }}>
        {[60, 45, 70, 40, 55].map((w, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: i % 2 ? 'flex-end' : 'flex-start' }}>
            <Skeleton height="2.25rem" width={`${w}%`} radius="14px" />
          </div>
        ))}
      </div>

      {/* Mesaj kutusu */}
      <Skeleton height="48px" width="100%" radius="12px" />
    </div>
  )
}
