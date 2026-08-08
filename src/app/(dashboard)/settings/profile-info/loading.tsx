import { Skeleton } from '@/components/ui/skeleton'

// Kişisel bilgiler sihirbazı yükleme iskeleti.
export default function ProfileInfoLoading() {
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
      <Skeleton height="0.85rem" width="5rem" radius="4px" />
      <Skeleton height="1.6rem" width="12rem" radius="6px" style={{ marginTop: '1rem' }} />
      <Skeleton height="0.8rem" width="80%" radius="4px" style={{ marginTop: '0.5rem' }} />

      <div
        style={{
          marginTop: 'var(--space-6)', padding: 'var(--space-5)',
          border: '1px solid var(--color-border)', borderRadius: 'var(--radius-xl)',
          background: 'var(--color-surface)', minHeight: 460,
          display: 'flex', flexDirection: 'column', gap: 'var(--space-4)',
        }}
      >
        <Skeleton height="4px" width="100%" radius="999px" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Skeleton height="40px" width="40px" radius="50%" />
          <Skeleton height="0.7rem" width="5rem" radius="4px" />
          <Skeleton height="1.5rem" width="3rem" radius="6px" />
        </div>
        <Skeleton height="1.4rem" width="60%" radius="6px" style={{ marginTop: '0.5rem' }} />
        <Skeleton height="0.8rem" width="85%" radius="4px" />
        <Skeleton height="44px" width="100%" radius="10px" style={{ marginTop: '0.75rem' }} />
        <div style={{ flex: 1 }} />
        <Skeleton height="48px" width="100%" radius="10px" />
      </div>
    </div>
  )
}
