import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const setThemeMock = vi.fn()
let currentResolved = 'light'

vi.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: currentResolved, setTheme: setThemeMock }),
}))

import { ThemeToggle } from './theme-toggle'

beforeEach(() => {
  setThemeMock.mockClear()
  currentResolved = 'light'
})

describe('ThemeToggle', () => {
  it('açık temada koyu temaya geçiş etiketini gösterir', () => {
    render(<ThemeToggle />)
    expect(
      screen.getByRole('button', { name: 'Koyu temaya geç' })
    ).toBeInTheDocument()
  })

  it('tıklayınca dark temaya geçer', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)
    await user.click(screen.getByRole('button'))
    expect(setThemeMock).toHaveBeenCalledWith('dark')
  })

  it('koyu temada açık temaya geçer', async () => {
    currentResolved = 'dark'
    const user = userEvent.setup()
    render(<ThemeToggle />)
    await user.click(screen.getByRole('button', { name: 'Açık temaya geç' }))
    expect(setThemeMock).toHaveBeenCalledWith('light')
  })
})
