'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const CONFIRM_PHRASE = 'HESABIMI SİL'

export function DeleteAccount() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const canDelete = password.length > 0 && confirm === CONFIRM_PHRASE

  async function handleDelete() {
    if (!canDelete) return
    setError(null)
    setLoading(true)

    const res = await fetch('/api/account/delete', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password, confirm }),
    }).catch(() => null)

    if (!res) {
      setError('Bağlantı hatası — tekrar dene.')
      setLoading(false)
      return
    }
    if (res.status === 403) {
      setError('Şifre hatalı.')
      setLoading(false)
      return
    }
    if (!res.ok) {
      setError('Hesap silinemedi — tekrar dene.')
      setLoading(false)
      return
    }

    // Silindi → çıkış yapıldı, login'e yönlendir.
    router.replace('/login')
    router.refresh()
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium text-(--color-text-primary)">
          Hesabı sil
        </p>
        <p className="text-xs text-(--color-text-secondary) mt-0.5">
          Hesabın ve tüm verin (dinlemeler, playlist&apos;ler, bağlantılar,
          yüklediğin dosyalar) kalıcı olarak silinir. Bu işlem geri alınamaz.
        </p>
      </div>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-sm font-medium text-(--color-error) border border-(--color-error) rounded-(--radius-md) px-3 py-1.5 hover:bg-(--color-error) hover:text-white transition-colors"
        >
          Hesabı sil
        </button>
      ) : (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hesap silme onayı"
          className="border border-(--color-error) rounded-(--radius-md) p-4 space-y-3"
        >
          <p className="text-sm text-(--color-text-primary)">
            Onaylamak için şifreni gir ve aşağıya{' '}
            <code className="font-(--font-geist-mono)">{CONFIRM_PHRASE}</code> yaz.
          </p>

          <input
            type="password"
            autoComplete="current-password"
            placeholder="Şifren"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full text-sm rounded-(--radius-md) border border-(--color-border) bg-transparent px-3 py-2 text-(--color-text-primary)"
          />
          <input
            type="text"
            placeholder={CONFIRM_PHRASE}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full text-sm rounded-(--radius-md) border border-(--color-border) bg-transparent px-3 py-2 text-(--color-text-primary)"
          />

          {error && (
            <p role="alert" className="text-xs text-(--color-error)">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDelete}
              disabled={!canDelete || loading}
              className="text-sm font-medium text-white bg-(--color-error) rounded-(--radius-md) px-3 py-1.5 disabled:opacity-50"
            >
              {loading ? 'Siliniyor…' : 'Kalıcı olarak sil'}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                setError(null)
                setPassword('')
                setConfirm('')
              }}
              disabled={loading}
              className="text-sm text-(--color-text-secondary) px-3 py-1.5"
            >
              Vazgeç
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
