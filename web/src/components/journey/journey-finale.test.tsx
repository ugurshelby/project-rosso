import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { I18nProvider } from '@/lib/i18n/provider'
import { journey } from '@/lib/i18n/messages/en/journey'

import { JourneyFinale } from './journey-finale'

/** Test yardımcısı: bileşen `useT()` gerektirir — İngilizce sözlükle sarmalanır. */
function renderWithI18n(ui: ReactNode) {
  return render(
    <I18nProvider locale="en" messages={{ journey } as never}>
      {ui}
    </I18nProvider>,
  )
}

// ---------------------------------------------------------------------------
// Journey kapanış sahnesi. Sözleşmeler:
//   1. İki satırlık sabit kapanış her zaman çizilir.
//   2. Yıl aralığı yalnız iki farklı yıl varsa gösterilir.
//   3. "Back to start" tetikleyicisi çalışır.
// ---------------------------------------------------------------------------

describe('JourneyFinale', () => {
  it('iki satırlık kapanışı çizer', () => {
    renderWithI18n(<JourneyFinale onRestart={() => {}} />)
    expect(screen.getByText(/Every listen is a new line/)).toBeInTheDocument()
    expect(screen.getByText('The story goes on')).toBeInTheDocument()
  })

  it('tek yıllık aralıkta yıl satırını göstermez', () => {
    const { rerender } = renderWithI18n(<JourneyFinale startYear={2026} endYear={2026} onRestart={() => {}} />)
    expect(screen.queryByLabelText(/From .* to /)).not.toBeInTheDocument()
    rerender(
      <I18nProvider locale="en" messages={{ journey } as never}>
        <JourneyFinale startYear={2017} endYear={2026} onRestart={() => {}} />
      </I18nProvider>,
    )
    expect(screen.getByLabelText('From 2017 to 2026')).toBeInTheDocument()
  })

  it('"Back to start" geri çağrıyı tetikler', () => {
    const onRestart = vi.fn()
    renderWithI18n(<JourneyFinale onRestart={onRestart} />)
    fireEvent.click(screen.getByRole('button', { name: 'Back to the start' }))
    expect(onRestart).toHaveBeenCalledTimes(1)
  })
})
