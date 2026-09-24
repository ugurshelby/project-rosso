'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, Music2, Search, X } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import { searchMyTracks } from '@/lib/social/profile-edit-actions'
import styles from './track-prompt-picker.module.css'

/**
 * Şarkı-tipli prompt cevabı seçici ("Utanarak sevdiğim şarkı…").
 * Kullanıcının KENDİ dinleme geçmişinde arar (search_my_tracks RPC).
 * Seçim yapılınca kapaklı bir kart gösterilir; ✕ ile kaldırılır.
 */
export interface TrackChoice {
  trackId: string
  title: string
  artist: string
}

interface Props {
  question: string
  value: TrackChoice | null
  onChange: (choice: TrackChoice | null) => void
}

export function TrackPromptPicker({ question, value, onChange }: Props) {
  const [query, setQuery] = useState('')
  // Sonuçlar hangi sorguya ait? Sorgu değişince eski sonuç render'da elenir,
  // böylece effect içinde senkron setState gerekmez.
  const [hits, setHits] = useState<{ query: string; items: TrackChoice[] } | null>(null)
  const [touched, setTouched] = useState(false)
  // Yarışan isteklerde yalnız en son sorgunun sonucu yazılsın.
  const latest = useRef(0)

  const q = query.trim()
  const active = q.length >= 2
  const results = active && hits?.query === q ? hits.items : []
  const loading = active && hits?.query !== q

  useEffect(() => {
    if (q.length < 2) return

    const seq = ++latest.current
    const timer = setTimeout(async () => {
      const res = await searchMyTracks(q)
      if (seq !== latest.current) return
      setHits({ query: q, items: res.ok ? res.data : [] })
    }, 280)

    return () => clearTimeout(timer)
  }, [q])

  function choose(t: TrackChoice) {
    onChange(t)
    setQuery('')
    setHits(null)
    setTouched(false)
  }

  if (value) {
    return (
      <div className={styles.field}>
        <span className={styles.question}>{question}</span>
        <div className={styles.chosen}>
          <CoverArt kind="track" id={value.trackId} alt="" size={44}
            className={styles.chosenArt}
            fallback={<Music2 size={18} strokeWidth={1.5} aria-hidden />} />
          <span className={styles.chosenText}>
            <strong className={styles.chosenTitle}>{value.title}</strong>
            <span className={styles.chosenArtist}>{value.artist}</span>
          </span>
          <button type="button" className={styles.remove} onClick={() => onChange(null)}
            aria-label="Clear track selection">
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>
      </div>
    )
  }

  const showEmpty = touched && active && !loading && results.length === 0

  return (
    <div className={styles.field}>
      <span className={styles.question}>{question}</span>

      <div className={styles.searchWrap}>
        <Search size={16} strokeWidth={1.5} className={styles.searchIcon} aria-hidden />
        <input name="trackSearch"
          type="search"
          className={styles.search}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setTouched(true) }}
          placeholder="Dinlediklerinde ara…"
          aria-label={question}
        />
        {loading && <Loader2 size={16} className={styles.spin} aria-hidden />}
      </div>

      {results.length > 0 && (
        <ul className={styles.results}>
          {results.map((t) => (
            <li key={t.trackId}>
              <button type="button" className={styles.result} onClick={() => choose(t)}>
                <CoverArt kind="track" id={t.trackId} alt="" size={36} className={styles.resultArt}
                  fallback={<Music2 size={15} strokeWidth={1.5} aria-hidden />} />
                <span className={styles.resultText}>
                  <span className={styles.resultTitle}>{t.title}</span>
                  <span className={styles.resultArtist}>{t.artist}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {showEmpty && (
        <p className={styles.empty}>
          <Music2 size={14} strokeWidth={1.5} aria-hidden /> Dinleme geçmişinde bulunamadı.
        </p>
      )}
    </div>
  )
}
