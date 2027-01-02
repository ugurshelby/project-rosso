import { Skeleton } from '@/components/ui/skeleton'

/** Data — iki bölümlü iskelet (bağlantı kartı + ZIP yükleme ve kapalı rehber). */
export default function DataLoading() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '40px', padding: '8px 0' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <Skeleton height="0.75rem" width="4rem" radius="4px" />
        <Skeleton height="2rem" width="12rem" radius="8px" />
      </div>

      {/* Bağlantı bölümü */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Skeleton height="0.875rem" width="11rem" radius="4px" />
        <Skeleton height="5.5rem" width="100%" radius="6px" />
      </div>

      {/* ZIP yükleme + kapalı rehber çubuğu */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Skeleton height="0.875rem" width="12rem" radius="4px" />
        <Skeleton height="11rem" width="100%" radius="12px" />
        <Skeleton height="2.75rem" width="100%" radius="6px" />
      </div>
    </div>
  )
}
