'use client'

import { useMemo, useState } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import {
  INTEREST_CATEGORIES, searchInterests, interestLabel,
  type InterestItem,
} from '@/lib/social/profile-constants'
import styles from './interest-picker.module.css'

/**
 * İlgi alanı seçici — kategorik akordiyon + arama.
 * Arama yazılırken kategoriler gizlenir, düz sonuç listesi gösterilir.
 * Seçilenler her zaman en üstte bir şerit hâlinde durur (kaç kaldığı görünür).
 */
interface Props {
  selected: string[]
  max?: number
  onChange: (keys: string[]) => void
}

export function InterestPicker({ selected, max = 12, onChange }: Props) {
  const [query, setQuery] = useState('')
  // İlk kategori açık başlar; diğerleri kapalı (bilgi yoğunluğunu düşürür).
  const [open, setOpen] = useState<Set<string>>(new Set([INTEREST_CATEGORIES[0].key]))

  const results = useMemo(() => searchInterests(query), [query])
  const searching = query.trim().length > 0
  const full = selected.length >= max

  function toggle(key: string) {
    if (selected.includes(key)) onChange(selected.filter((k) => k !== key))
    else if (!full) onChange([...selected, key])
  }

  function toggleCategory(key: string) {
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className={styles.root}>
      {/* Arama */}
      <div className={styles.searchWrap}>
        <Search size={16} strokeWidth={1.5} className={styles.searchIcon} aria-hidden />
        <input name="interestSearch"
          type="search"
          className={styles.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search interests… (tennis, coffee, vinyl)"
          aria-label="Search interests"
        />
        {searching && (
          <button type="button" className={styles.clear} onClick={() => setQuery('')} aria-label="Clear search">
            <X size={15} strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Seçilenler şeridi */}
      <div className={styles.selectedBar}>
        <span className={styles.counter} aria-live="polite">{selected.length}/{max} seçildi</span>
        {selected.length > 0 && (
          <ul className={styles.selectedList}>
            {selected.map((key) => {
              const it = interestLabel(key)
              return (
                <li key={key}>
                  <button type="button" className={styles.selectedChip} onClick={() => toggle(key)}
                    aria-label={`${it.label} seçimini kaldır`}>
                    <span aria-hidden>{it.emoji}</span> {it.label}
                    <X size={12} strokeWidth={2} aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Arama sonuçları */}
      {searching ? (
        results.length === 0 ? (
          <p className={styles.empty}>“{query}” için sonuç yok.</p>
        ) : (
          <ul className={styles.chips}>
            {results.map((it) => (
              <Chip key={it.key} item={it} active={selected.includes(it.key)}
                disabled={full && !selected.includes(it.key)} onToggle={toggle} />
            ))}
          </ul>
        )
      ) : (
        /* Kategorik akordiyon */
        <div className={styles.categories}>
          {INTEREST_CATEGORIES.map((cat) => {
            const isOpen = open.has(cat.key)
            const chosen = cat.items.filter((i) => selected.includes(i.key)).length
            return (
              <section key={cat.key} className={styles.category}>
                <button type="button" className={styles.catHeader}
                  onClick={() => toggleCategory(cat.key)} aria-expanded={isOpen}>
                  <span className={styles.catEmoji} aria-hidden>{cat.emoji}</span>
                  <span className={styles.catLabel}>{cat.label}</span>
                  {chosen > 0 && <span className={styles.catBadge}>{chosen}</span>}
                  <ChevronDown size={16} strokeWidth={1.5} aria-hidden
                    className={`${styles.catChevron} ${isOpen ? styles.catChevronOpen : ''}`} />
                </button>
                {isOpen && (
                  <ul className={styles.chips}>
                    {cat.items.map((it) => (
                      <Chip key={it.key} item={it} active={selected.includes(it.key)}
                        disabled={full && !selected.includes(it.key)} onToggle={toggle} />
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Chip({ item, active, disabled, onToggle }: {
  item: InterestItem
  active: boolean
  disabled: boolean
  onToggle: (key: string) => void
}) {
  return (
    <li>
      <button
        type="button"
        className={`${styles.chip} ${active ? styles.chipActive : ''}`}
        onClick={() => onToggle(item.key)}
        aria-pressed={active}
        disabled={disabled}
        title={disabled ? 'You’ve hit the selection limit' : undefined}
      >
        <span aria-hidden>{item.emoji}</span> {item.label}
        {active && <Check size={13} strokeWidth={2} aria-hidden />}
      </button>
    </li>
  )
}
