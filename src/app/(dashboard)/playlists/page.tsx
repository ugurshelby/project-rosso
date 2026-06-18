'use client'

import { useState, useCallback } from 'react'
import { ListMusic } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { LikeButton } from '@/components/design/like-button'
import { SaveButton } from '@/components/design/save-button'
import { DownloadButton } from '@/components/design/download-button'
import { DeleteButton } from '@/components/design/delete-button'
import { useToast } from '@/components/ui/toast'

export default function PlaylistsPage() {
  const [liked, setLiked] = useState(false)
  const [saved, setSaved] = useState(false)
  const { toast } = useToast()

  const handleDelete = useCallback(() => {
    let cancelled = false
    const timer = setTimeout(() => {
      if (!cancelled) {
        toast('success', 'Playlist silindi.')
      }
    }, 5000)

    toast('info', 'Playlist siliniyor — 5 sn içinde geri alabilirsin.')

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [toast])

  const handleSave = useCallback(() => {
    setSaved((prev) => !prev)
    toast('success', saved ? 'Kaydetme geri alındı.' : 'Playlist kaydedildi.')
  }, [saved, toast])

  return (
    <>
      <PageHeader title="Playlist'ler" subtitle="Tüm platformlardaki listeler" />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-4)',
          flexWrap: 'wrap',
          padding: 'var(--space-6)',
          marginBottom: 'var(--space-6)',
          background: 'var(--color-bg-elevated)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--color-border)',
        }}
      >
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-tertiary)', marginRight: 'var(--space-2)' }}>
          Aksiyonlar:
        </span>
        <LikeButton liked={liked} onToggle={setLiked} label="Beğen" />
        <SaveButton label="Kaydet" onClick={handleSave} />
        <DownloadButton tooltip="Dışa aktar" label="Dışa aktar" />
        <DeleteButton aria-label="Playlist sil" onClick={handleDelete} />
      </div>

      <EmptyState
        icon={ListMusic}
        title="Henüz playlist yok"
        description="Export yükle ya da bir platform bağla; playlist'lerin burada toplansın."
        action={{ label: 'Platform bağla', href: '/settings/platforms' }}
      />
    </>
  )
}
