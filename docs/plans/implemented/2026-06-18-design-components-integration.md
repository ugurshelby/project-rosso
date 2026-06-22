# Design Components Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate all 25 design-components into the Next.js App Router project under `src/components/design/`, with styled-components SSR support, Google Fonts, and Rosso design token alignment.

**Architecture:** Task 1 installs the styled-components SSR registry and Google Fonts in `app/layout.tsx`. Tasks 2–7 migrate each component category to TypeScript under `src/components/design/`, replacing static colors with Rosso CSS tokens, adding `'use client'`, and preserving all animation/easing/shadow values. The existing `src/components/ui/toggle.tsx` (already derived from `on-off-button`) is the canonical pattern — all styled-components conversions follow it exactly.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript 5, styled-components 6 (already in package.json), next/font/google, Tailwind CSS 4

## Global Constraints

- `styled-components` is already in `package.json` (`^6.4.2`) — do NOT re-install or change versions
- Every component file that uses `styled-components` MUST have `'use client'` as its first line
- File output path: `src/components/design/<component-name>/index.tsx` — no styles.ts split (styled-components handles it inline)
- Color replacement rule: replace opaque background colors with Rosso CSS custom properties ONLY for background/text/border; preserve functional/semantic colors (error red `#EF4444`/`#d65563`, success green, platform brand colors, animation effect colors like the sun/moon toggle's yellow/blue sky)
- Animation rule: all `transition`, `animation`, `transform`, `easing`, `box-shadow`, `blur` values MUST be preserved verbatim from the source JSX
- Accessibility: every interactive component must have `aria-label` or visible label — check existing JSX and add where missing
- TypeScript: every component exports a named interface for its props; no `any`
- `@types/styled-components` is already in devDependencies — no install needed
- The existing `src/components/ui/toggle.tsx` ALREADY implements `on-off-button` — Task 2 must NOT re-create it; it should only be noted/exported from the design index
- `design-components/404-screen` will NOT be integrated (design.md §4 prohibits infinite CRT static animations; `src/app/not-found.tsx` already has the compliant version)
- `night-moon-background` will NOT be integrated as a standalone page-level component — it may be used as a decorative sub-component only behind `prefers-reduced-motion` guard
- Commit after each task

---

## File Structure

**New files to create:**
```
src/lib/styled-registry.tsx              ← SSR FlushEffect for styled-components
src/components/design/index.ts           ← barrel export for all design components
src/components/design/hamburger-menu/index.tsx
src/components/design/animated-checkbox/index.tsx
src/components/design/animated-sphere/index.tsx
src/components/design/cassette-loader/index.tsx
src/components/design/matrix-loader/index.tsx
src/components/design/night-moon/index.tsx
src/components/design/colour-picker/index.tsx
src/components/design/credit-card/index.tsx
src/components/design/delete-button/index.tsx
src/components/design/download-button/index.tsx
src/components/design/like-button/index.tsx
src/components/design/login-button/index.tsx
src/components/design/save-button/index.tsx
src/components/design/unlock-pro-button/index.tsx
src/components/design/wave-input/index.tsx
src/components/design/accept-cookies/index.tsx
src/components/design/error-card/index.tsx
src/components/design/payment-screen/index.tsx
src/components/design/profile-avatar/index.tsx
src/components/design/sign-in-form/index.tsx
src/components/design/subscription-card/index.tsx
src/components/design/light-dark-toggle/index.tsx  ← re-export of ui/toggle for completeness
```

**Modified files:**
```
src/app/layout.tsx                       ← add StyledRegistry + Google Fonts
```

---

### Task 1: styled-components SSR Registry + Google Fonts

**Files:**
- Create: `src/lib/styled-registry.tsx`
- Modify: `src/app/layout.tsx`

**Interfaces:**
- Produces: `StyledRegistry` component — `({ children }: { children: React.ReactNode }) => JSX.Element`

- [ ] **Step 1: Create the SSR registry file**

Create `src/lib/styled-registry.tsx` with this exact content:

```tsx
'use client'

import React, { useState } from 'react'
import { useServerInsertedHTML } from 'next/navigation'
import { ServerStyleSheet, StyleSheetManager } from 'styled-components'

export function StyledRegistry({ children }: { children: React.ReactNode }) {
  const [styledComponentsStyleSheet] = useState(() => new ServerStyleSheet())

  useServerInsertedHTML(() => {
    const styles = styledComponentsStyleSheet.getStyleElement()
    styledComponentsStyleSheet.instance.clearTag()
    return <>{styles}</>
  })

  if (typeof window !== 'undefined') return <>{children}</>

  return (
    <StyleSheetManager sheet={styledComponentsStyleSheet.instance}>
      {children}
    </StyleSheetManager>
  )
}
```

- [ ] **Step 2: Update `src/app/layout.tsx`**

Replace the file with:

```tsx
import type { Metadata } from 'next'
import { Geist, Geist_Mono, Bangers, Bebas_Neue, Montserrat } from 'next/font/google'
import { ThemeProvider } from '@/components/theme/theme-provider'
import { StyledRegistry } from '@/lib/styled-registry'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const bangers = Bangers({
  variable: '--font-bangers',
  weight: '400',
  subsets: ['latin'],
})

const bebasNeue = Bebas_Neue({
  variable: '--font-bebas-neue',
  weight: '400',
  subsets: ['latin'],
})

const montserrat = Montserrat({
  variable: '--font-montserrat',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Rosso',
  description:
    'Spotify, YouTube Music ve Apple Music arası müzik kütüphaneni taşı; dinleme istatistiklerini ve kişisel recap\'ini gör.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${bangers.variable} ${bebasNeue.variable} ${montserrat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <StyledRegistry>
          <ThemeProvider>{children}</ThemeProvider>
        </StyledRegistry>
      </body>
    </html>
  )
}
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npm run type-check`
Expected: zero errors

- [ ] **Step 4: Commit**

```bash
git add src/lib/styled-registry.tsx src/app/layout.tsx
git commit -m "feat: styled-components SSR registry + Google Fonts (Bangers, Bebas Neue, Montserrat)"
```

---

### Task 2: Navigation — HamburgerMenu

**Files:**
- Create: `src/components/design/hamburger-menu/index.tsx`
- Source: `design-components/hamburger-menu-expander-button/hamburger-menu-expander-button.jsx`

**Interfaces:**
- Consumes: `StyledRegistry` from Task 1 (already in layout — no import needed)
- Produces: `HamburgerMenu` — `({ isOpen, onToggle }: HamburgerMenuProps) => JSX.Element`

**Notes on source JSX:**
- Original uses uncontrolled `<input type="checkbox">` — must be converted to controlled with `isOpen` + `onToggle` props
- Bar color is `rgb(253, 255, 243)` (near-white) — replace with `var(--color-text-inverse)` for dark surfaces, keep as-is for the styled-components CSS (it's a UI functional color)
- All transforms/transitions preserved verbatim

- [ ] **Step 1: Create `src/components/design/hamburger-menu/index.tsx`**

```tsx
'use client'

import styled from 'styled-components'

export interface HamburgerMenuProps {
  isOpen: boolean
  onToggle: () => void
  'aria-label'?: string
}

export function HamburgerMenu({
  isOpen,
  onToggle,
  'aria-label': ariaLabel = 'Menüyü aç/kapat',
}: HamburgerMenuProps) {
  return (
    <StyledWrapper>
      <div>
        <input
          id="hamburger-checkbox"
          type="checkbox"
          checked={isOpen}
          onChange={onToggle}
          aria-label={ariaLabel}
        />
        <label className="toggle" htmlFor="hamburger-checkbox">
          <div id="bar1" className="bars" />
          <div id="bar2" className="bars" />
          <div id="bar3" className="bars" />
        </label>
      </div>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  #hamburger-checkbox {
    display: none;
  }

  .toggle {
    position: relative;
    width: 40px;
    height: 40px;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    transition-duration: .3s;
  }

  .bars {
    width: 100%;
    height: 4px;
    background-color: var(--color-text-inverse);
    border-radius: 5px;
    transition-duration: .3s;
  }

  #hamburger-checkbox:checked + .toggle #bar2 {
    transform: translateY(14px) rotate(60deg);
    margin-left: 0;
    transform-origin: right;
    transition-duration: .3s;
    z-index: 2;
  }

  #hamburger-checkbox:checked + .toggle #bar1 {
    transform: translateY(28px) rotate(-60deg);
    transition-duration: .3s;
    transform-origin: left;
    z-index: 1;
  }

  #hamburger-checkbox:checked + .toggle {
    transform: rotate(-90deg);
  }
`
```

- [ ] **Step 2: Run type-check**

Run: `npm run type-check`
Expected: zero errors

- [ ] **Step 3: Commit**

```bash
git add src/components/design/hamburger-menu/index.tsx
git commit -m "feat: design/HamburgerMenu — controlled hamburger toggle"
```

---

### Task 3: Effects — AnimatedCheckbox, AnimatedSphere, CassetteLoader, MatrixLoader, NightMoon

**Files:**
- Create: `src/components/design/animated-checkbox/index.tsx`
- Create: `src/components/design/animated-sphere/index.tsx`
- Create: `src/components/design/cassette-loader/index.tsx`
- Create: `src/components/design/matrix-loader/index.tsx`
- Create: `src/components/design/night-moon/index.tsx`
- Sources: respective JSX files in `design-components/`

**Interfaces:**
- `AnimatedCheckbox`: `({ checked, onChange, label }: AnimatedCheckboxProps) => JSX.Element`
- `AnimatedSphere`: `() => JSX.Element`
- `CassetteLoader`: `() => JSX.Element`
- `MatrixLoader`: `() => JSX.Element`
- `NightMoon`: `() => JSX.Element` — full-bleed background, requires `@media (prefers-reduced-motion: reduce)` guard that disables all animations

**Color rules:**
- `AnimatedCheckbox`: neon glow colors (cyan/electric) are FUNCTIONAL animation colors — preserve them
- `AnimatedSphere`: `--color-one: #ffbf48`, `--color-two: #be4a1d` are FUNCTIONAL animation colors — preserve
- `CassetteLoader`: all retro orange/yellow/cream are FUNCTIONAL — preserve
- `MatrixLoader`: green matrix tones are FUNCTIONAL — preserve
- `NightMoon`: sky/star colors are FUNCTIONAL — preserve; add `@media (prefers-reduced-motion: reduce)` rule

- [ ] **Step 1: Create `src/components/design/animated-checkbox/index.tsx`**

Read the full source first: `design-components/animated-checkbox/animated-checkbox.jsx`

Convert to TypeScript with controlled props:

```tsx
'use client'

import styled from 'styled-components'

export interface AnimatedCheckboxProps {
  checked?: boolean
  onChange?: (checked: boolean) => void
  label?: string
}

export function AnimatedCheckbox({
  checked,
  onChange,
  label = 'Checkbox',
}: AnimatedCheckboxProps) {
  return (
    <StyledWrapper>
      <label className="neon-checkbox">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange?.(e.target.checked)}
          aria-label={label}
        />
        {/* paste the full inner JSX from the source file verbatim */}
        <div className="neon-checkbox__frame">
          <div className="neon-checkbox__box">
            <div className="neon-checkbox__check-container">
              <svg viewBox="0 0 24 24" className="neon-checkbox__check">
                <path d="M3,12.5l7,7L21,5" />
              </svg>
            </div>
            <div className="neon-checkbox__glow" />
            <div className="neon-checkbox__borders">
              <span /><span /><span /><span />
            </div>
          </div>
          <div className="neon-checkbox__effects">
            <div className="neon-checkbox__particles">
              <span /><span /><span /><span />
              <span /><span /><span /><span />
              <span /><span /><span /><span />
            </div>
            <div className="neon-checkbox__rings">
              <div className="ring" />
              <div className="ring" />
              <div className="ring" />
            </div>
            <div className="neon-checkbox__sparks">
              <span /><span /><span /><span />
              <span /><span /><span /><span />
            </div>
          </div>
        </div>
      </label>
    </StyledWrapper>
  )
}

// IMPLEMENTER NOTE: copy the FULL StyledWrapper CSS from
// design-components/animated-checkbox/animated-checkbox.jsx verbatim.
// Do NOT summarize or omit any CSS rules.
const StyledWrapper = styled.div``
```

**IMPLEMENTER:** After writing this skeleton, open `design-components/animated-checkbox/animated-checkbox.jsx`, copy the complete `StyledWrapper` CSS string verbatim into the template literal above.

- [ ] **Step 2: Create `src/components/design/animated-sphere/index.tsx`**

Read `design-components/animated-sphere/animated-sphere.jsx`. The component is a pure display loader — no props needed beyond optional `className`.

```tsx
'use client'

import styled from 'styled-components'

export interface AnimatedSphereProps {
  className?: string
}

export function AnimatedSphere({ className }: AnimatedSphereProps) {
  return (
    <StyledWrapper className={className}>
      {/* paste full JSX from source */}
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div``
// IMPLEMENTER: copy full CSS from source file
```

- [ ] **Step 3: Create `src/components/design/cassette-loader/index.tsx`**

Read `design-components/cassette-retro-loading-screen/cassette-retro-loading-screen.jsx`. Pure display loader.

```tsx
'use client'

import styled from 'styled-components'

export interface CassetteLoaderProps {
  className?: string
}

export function CassetteLoader({ className }: CassetteLoaderProps) {
  return (
    <StyledWrapper className={className}>
      {/* paste full JSX from source */}
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div``
// IMPLEMENTER: copy full CSS from source file
```

- [ ] **Step 4: Create `src/components/design/matrix-loader/index.tsx`**

Read `design-components/data-loading-screen-like-matrix/data-loading-screen-like-matrix.jsx`. Pure display loader.

```tsx
'use client'

import styled from 'styled-components'

export interface MatrixLoaderProps {
  className?: string
}

export function MatrixLoader({ className }: MatrixLoaderProps) {
  return (
    <StyledWrapper className={className}>
      {/* paste full JSX from source */}
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div``
// IMPLEMENTER: copy full CSS from source file
```

- [ ] **Step 5: Create `src/components/design/night-moon/index.tsx`**

Read `design-components/night-moon-background/night-moon-background.jsx`. Add `prefers-reduced-motion` guard.

```tsx
'use client'

import styled from 'styled-components'

export interface NightMoonProps {
  className?: string
}

export function NightMoon({ className }: NightMoonProps) {
  return (
    <StyledWrapper className={className}>
      {/* paste full JSX from source */}
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div``
// IMPLEMENTER: copy full CSS from source file, then append at the END of the CSS string:
// @media (prefers-reduced-motion: reduce) {
//   * { animation: none !important; transition: none !important; }
// }
```

- [ ] **Step 6: Run type-check**

Run: `npm run type-check`
Expected: zero errors

- [ ] **Step 7: Commit**

```bash
git add src/components/design/animated-checkbox/index.tsx \
        src/components/design/animated-sphere/index.tsx \
        src/components/design/cassette-loader/index.tsx \
        src/components/design/matrix-loader/index.tsx \
        src/components/design/night-moon/index.tsx
git commit -m "feat: design/effects — AnimatedCheckbox, AnimatedSphere, CassetteLoader, MatrixLoader, NightMoon"
```

---

### Task 4: Input & Interaction Buttons — WaveInput, ColourPicker, DeleteButton, DownloadButton, LikeButton, SaveButton, UnlockProButton

**Files:**
- Create: `src/components/design/wave-input/index.tsx`
- Create: `src/components/design/colour-picker/index.tsx`
- Create: `src/components/design/delete-button/index.tsx`
- Create: `src/components/design/download-button/index.tsx`
- Create: `src/components/design/like-button/index.tsx`
- Create: `src/components/design/save-button/index.tsx`
- Create: `src/components/design/unlock-pro-button/index.tsx`

**Interfaces:**
- `WaveInput`: `({ value, onChange, label, name, required }: WaveInputProps) => JSX.Element`
  - label chars are rendered dynamically from the `label` prop
- `ColourPicker`: `({ onSelect }: ColourPickerProps) => JSX.Element`
  - `onSelect?: (color: string) => void`
- `DeleteButton`: `({ onClick, 'aria-label': ariaLabel }: DeleteButtonProps) => JSX.Element`
- `DownloadButton`: `({ onClick, tooltip, 'aria-label': ariaLabel }: DownloadButtonProps) => JSX.Element`
- `LikeButton`: `({ liked, onToggle }: LikeButtonProps) => JSX.Element`
- `SaveButton`: `({ onClick, 'aria-label': ariaLabel }: SaveButtonProps) => JSX.Element`
- `UnlockProButton`: `({ onClick }: UnlockProButtonProps) => JSX.Element`

**Color rules:**
- `WaveInput`: accent color `#5264AE` → replace with `var(--color-accent)` for focus ring and bar; border `#515151` → `var(--color-border)`; label color `#999` → `var(--color-text-tertiary)`
- `ColourPicker`: swatch colors are FUNCTIONAL (they ARE the colors being picked) — preserve all 10 color values; `#f0e8d8` background → `var(--color-bg-sunken)`; `font-family: "Bangers", cursive` → `var(--font-bangers), cursive`; comic border/shadow `#000` → preserve (design language)
- `DeleteButton`: hover `rgb(255, 69, 69)` → `var(--color-error)` (it's a delete confirmation — semantic); base background `rgb(20, 20, 20)` → `var(--color-bg-elevated)` in dark mode; SVG fill white → `var(--color-text-inverse)`
- `DownloadButton`: `--button-color: #1163ff` → `var(--color-accent)` (primary action); hover `#6c18ff` → `var(--color-accent-hover)`; tooltip background white → `var(--color-bg-elevated)`; tooltip text `#111` → `var(--color-text-primary)`
- `LikeButton`: liked state red `#f52121` → `var(--color-error)` (heart red is semantically correct); dot grid background → preserve (it's a decorative pattern)
- `SaveButton`: background `#212121` → `var(--color-bg-elevated)`; hover `#000` → `var(--color-bg-sunken)`; SVG fill `rgb(155, 153, 153)` → `var(--color-text-tertiary)` 
- `UnlockProButton`: gradient colors `#880088 … #f09f33` → PRESERVE (this is the brand Pro gradient — functional)

- [ ] **Step 1: Create `src/components/design/wave-input/index.tsx`**

```tsx
'use client'

import styled from 'styled-components'

export interface WaveInputProps {
  value: string
  onChange: (value: string) => void
  label: string
  name?: string
  required?: boolean
  type?: string
}

export function WaveInput({
  value,
  onChange,
  label,
  name,
  required,
  type = 'text',
}: WaveInputProps) {
  const chars = label.split('').map((char, i) => (
    <span key={i} className="label-char" style={{ '--index': i } as React.CSSProperties}>
      {char}
    </span>
  ))

  return (
    <StyledWrapper>
      <div className="wave-group">
        <input
          required={required}
          type={type}
          name={name}
          className="input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className="bar" />
        <label className="label">{chars}</label>
      </div>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  .wave-group {
    position: relative;
  }

  .wave-group .input {
    font-size: 16px;
    padding: 10px 10px 10px 5px;
    display: block;
    width: 100%;
    border: none;
    border-bottom: 1px solid var(--color-border);
    background: transparent;
    color: var(--color-text-primary);
  }

  .wave-group .input:focus {
    outline: none;
  }

  .wave-group .label {
    color: var(--color-text-tertiary);
    font-size: 18px;
    font-weight: normal;
    position: absolute;
    pointer-events: none;
    left: 5px;
    top: 10px;
    display: flex;
  }

  .wave-group .label-char {
    transition: 0.2s ease all;
    transition-delay: calc(var(--index) * .05s);
  }

  .wave-group .input:focus ~ label .label-char,
  .wave-group .input:valid ~ label .label-char {
    transform: translateY(-20px);
    font-size: 14px;
    color: var(--color-accent);
  }

  .wave-group .bar {
    position: relative;
    display: block;
    width: 100%;
  }

  .wave-group .bar:before,
  .wave-group .bar:after {
    content: '';
    height: 2px;
    width: 0;
    bottom: 1px;
    position: absolute;
    background: var(--color-accent);
    transition: 0.2s ease all;
    -moz-transition: 0.2s ease all;
    -webkit-transition: 0.2s ease all;
  }

  .wave-group .bar:before {
    left: 50%;
  }

  .wave-group .bar:after {
    right: 50%;
  }

  .wave-group .input:focus ~ .bar:before,
  .wave-group .input:focus ~ .bar:after {
    width: 50%;
  }
`
```

- [ ] **Step 2: Create `src/components/design/colour-picker/index.tsx`**

Read `design-components/colour-picker/colour-picker.jsx` for full CSS. Note: the source uses `style={{-color: '#...'}}` which is invalid CSS-in-JS — it should be `style={{'--color': '#...'} as React.CSSProperties}`.

```tsx
'use client'

import styled from 'styled-components'

const COLORS = [
  '#e11d48', '#f472b6', '#fb923c', '#facc15',
  '#84cc16', '#10b981', '#0ea5e9', '#3b82f6',
  '#8b5cf6', '#a78bfa',
]

export interface ColourPickerProps {
  onSelect?: (color: string) => void
}

export function ColourPicker({ onSelect }: ColourPickerProps) {
  return (
    <StyledWrapper>
      <div className="body">
        <div className="comic-panel">
          <div className="container-items">
            {COLORS.map((color) => (
              <button
                key={color}
                className="item-color"
                style={{ '--color': color } as React.CSSProperties}
                aria-color={color}
                aria-label={`Renk seç: ${color}`}
                onClick={() => onSelect?.(color)}
              />
            ))}
          </div>
        </div>
      </div>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  .body {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    background-color: var(--color-bg-sunken);
    font-family: var(--font-bangers), cursive;
    overflow: hidden;
  }

  /* IMPLEMENTER: copy the remaining CSS rules from source verbatim below */
`
```

**IMPLEMENTER:** After writing the skeleton above, open `design-components/colour-picker/colour-picker.jsx` and copy all CSS rules after `.body {}` into the StyledWrapper template literal.

- [ ] **Step 3: Create `src/components/design/delete-button/index.tsx`**

```tsx
'use client'

import styled from 'styled-components'

export interface DeleteButtonProps {
  onClick?: () => void
  'aria-label'?: string
}

export function DeleteButton({
  onClick,
  'aria-label': ariaLabel = 'Sil',
}: DeleteButtonProps) {
  return (
    <StyledWrapper>
      <button className="button" onClick={onClick} aria-label={ariaLabel}>
        <svg viewBox="0 0 448 512" className="svgIcon">
          <path d="M135.2 17.7L128 32H32C14.3 32 0 46.3 0 64S14.3 96 32 96H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H320l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM416 128H32L53.2 467c1.6 25.3 22.6 45 47.9 45H346.9c25.3 0 46.3-19.7 47.9-45L416 128z" />
        </svg>
      </button>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  .button {
    width: 50px;
    height: 50px;
    border-radius: 50%;
    background-color: var(--color-bg-elevated);
    border: none;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0px 0px 20px rgba(0, 0, 0, 0.164);
    cursor: pointer;
    transition-duration: .3s;
    overflow: hidden;
    position: relative;
  }

  .svgIcon {
    width: 12px;
    transition-duration: .3s;
  }

  .svgIcon path {
    fill: var(--color-text-inverse);
  }

  .button:hover {
    width: 140px;
    border-radius: 50px;
    transition-duration: .3s;
    background-color: var(--color-error);
    align-items: center;
  }

  .button:hover .svgIcon {
    width: 50px;
    transition-duration: .3s;
    transform: translateY(60%);
  }

  .button::before {
    position: absolute;
    top: -20px;
    content: "Sil";
    color: var(--color-text-inverse);
    transition-duration: .3s;
    font-size: 2px;
  }

  .button:hover::before {
    font-size: 13px;
    opacity: 1;
    transform: translateY(30px);
    transition-duration: .3s;
  }
`
```

- [ ] **Step 4: Create `src/components/design/download-button/index.tsx`**

```tsx
'use client'

import styled from 'styled-components'

export interface DownloadButtonProps {
  onClick?: () => void
  tooltip?: string
  'aria-label'?: string
  label?: string
}

export function DownloadButton({
  onClick,
  tooltip = 'İndir',
  'aria-label': ariaLabel = 'İndir',
  label = 'İndir',
}: DownloadButtonProps) {
  return (
    <StyledWrapper>
      <div className="button" data-tooltip={tooltip} role="button" tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => e.key === 'Enter' && onClick?.()}
        aria-label={ariaLabel}>
        <div className="button-wrapper">
          <div className="text">{label}</div>
          <span className="icon">
            <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" role="img" width="2em" height="2em" preserveAspectRatio="xMidYMid meet" viewBox="0 0 24 24">
              <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15V3m0 12l-4-4m4 4l4-4M2 17l.621 2.485A2 2 0 0 0 4.561 21h14.878a2 2 0 0 0 1.94-1.515L22 17" />
            </svg>
          </span>
        </div>
      </div>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  .button {
    --width: 100px;
    --height: 35px;
    --tooltip-height: 35px;
    --tooltip-width: 90px;
    --gap-between-tooltip-to-button: 18px;
    --button-color: var(--color-accent);
    --tooltip-color: var(--color-bg-elevated);
    width: var(--width);
    height: var(--height);
    background: var(--button-color);
    position: relative;
    text-align: center;
    border-radius: 0.45em;
    font-family: inherit;
    transition: background 0.3s;
    cursor: pointer;
  }

  .button::before {
    position: absolute;
    content: attr(data-tooltip);
    width: var(--tooltip-width);
    height: var(--tooltip-height);
    background-color: var(--tooltip-color);
    color: var(--color-text-primary);
    font-size: 0.9rem;
    border-radius: .25em;
    line-height: var(--tooltip-height);
    bottom: calc(var(--height) + var(--gap-between-tooltip-to-button) + 10px);
    left: calc(50% - var(--tooltip-width) / 2);
  }

  .button::after {
    position: absolute;
    content: '';
    width: 0;
    height: 0;
    border: 10px solid transparent;
    border-top-color: var(--tooltip-color);
    left: calc(50% - 10px);
    bottom: calc(100% + var(--gap-between-tooltip-to-button) - 10px);
  }

  .button::after, .button::before {
    opacity: 0;
    visibility: hidden;
    transition: all 0.5s;
  }

  .text {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .button-wrapper, .text, .icon {
    overflow: hidden;
    position: absolute;
    width: 100%;
    height: 100%;
    left: 0;
    color: var(--color-text-inverse);
  }

  .text { top: 0; }

  .text, .icon {
    transition: top 0.5s;
  }

  .icon {
    top: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .icon svg { width: 24px; height: 24px; }

  .button:hover { background: var(--color-accent-hover); }
  .button:hover .text { top: -100%; }
  .button:hover .icon { top: 0; }
  .button:hover:before, .button:hover:after { opacity: 1; visibility: visible; }
  .button:hover:after { bottom: calc(var(--height) + var(--gap-between-tooltip-to-button) - 20px); }
  .button:hover:before { bottom: calc(var(--height) + var(--gap-between-tooltip-to-button)); }
`
```

- [ ] **Step 5: Create `src/components/design/like-button/index.tsx`**

```tsx
'use client'

import styled from 'styled-components'

export interface LikeButtonProps {
  liked: boolean
  onToggle: (liked: boolean) => void
  label?: string
}

export function LikeButton({
  liked,
  onToggle,
  label = 'Beğen',
}: LikeButtonProps) {
  return (
    <StyledWrapper>
      <div className="like-wrapper">
        <input
          className="check"
          type="checkbox"
          id="like-toggle"
          checked={liked}
          onChange={(e) => onToggle(e.target.checked)}
          aria-label={liked ? 'Beğeniyi kaldır' : label}
        />
        <label className="container" htmlFor="like-toggle">
          <svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" className="icon inactive">
            <path d="M225.8 468.2l-2.5-2.3L48.1 303.2C17.4 274.7 0 234.7 0 192.8v-3.3c0-70.4 50-130.8 119.2-144C158.6 37.9 198.9 47 231 69.6c9 6.4 17.4 13.8 25 22.3c4.2-4.8 8.7-9.2 13.5-13.3c3.7-3.2 7.5-6.2 11.5-9c0 0 0 0 0 0C313.1 47 353.4 37.9 392.8 45.4C462 58.6 512 119.1 512 189.5v3.3c0 41.9-17.4 81.9-48.1 110.4L288.7 465.9l-2.5 2.3c-8.2 7.6-19 11.9-30.2 11.9s-22-4.2-30.2-11.9zM239.1 145c-.4-.3-.7-.7-1-1.1l-17.8-20c0 0-.1-.1-.1-.1c0 0 0 0 0 0c-23.1-25.9-58-37.7-92-31.2C81.6 101.5 48 142.1 48 189.5v3.3c0 28.5 11.9 55.8 32.8 75.2L256 430.7 431.2 268c20.9-19.4 32.8-46.7 32.8-75.2v-3.3c0-47.3-33.6-88-80.1-96.9c-34-6.5-69 5.4-92 31.2c0 0 0 0-.1 .1s0 0-.1 .1l-17.8 20c-.3 .4-.7 .7-1 1.1c-4.5 4.5-10.6 7-16.9 7s-12.4-2.5-16.9-7z" />
          </svg>
          <svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" className="icon active">
            <path d="M47.6 300.4L228.3 469.1c7.5 7 17.4 10.9 27.7 10.9s20.2-3.9 27.7-10.9L464.4 300.4c30.4-28.3 47.6-68 47.6-109.5v-5.8c0-69.9-50.5-129.5-119.4-141C347 36.5 300.6 51.4 268 84L256 96 244 84c-32.6-32.6-79-47.5-124.6-39.9C50.5 55.6 0 115.2 0 185.1v5.8c0 41.5 17.2 81.2 47.6 109.5z" />
          </svg>
          <div className="checkmark" />
          <span className="like-text">{label}</span>
        </label>
      </div>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  .like-wrapper {
    --gap: 0.5em;
    --radius: 0.35em;
    display: flex;
    align-items: center;
    text-align: center;
    justify-content: center;
    --dot-bg: var(--color-bg-elevated);
    --dot-color: var(--color-border);
    --dot-size: 1px;
    --dot-space: 22px;
    background: linear-gradient(
          90deg,
          var(--dot-bg) calc(var(--dot-space) - var(--dot-size)),
          transparent 1%
        )
        center / var(--dot-space) var(--dot-space),
      linear-gradient(
          var(--dot-bg) calc(var(--dot-space) - var(--dot-size)),
          transparent 1%
        )
        center / var(--dot-space) var(--dot-space),
      var(--dot-color);
    border: 0.1em solid var(--color-border);
    padding: 0.5em;
    border-radius: var(--radius);
    box-shadow: 0 0 1em 0.5em rgba(0, 0, 0, 0.1);
    cursor: pointer;
  }

  .check[type="checkbox"] { display: none; }

  .container {
    display: flex;
    align-items: center;
    cursor: pointer;
    margin-top: -0.25em;
    margin-bottom: -0.25em;
  }

  .icon {
    width: 1.5em;
    height: 1.5em;
    margin-left: 0.5em;
    fill: var(--color-text-primary);
    transition: opacity 0.3s ease-in-out;
  }

  .icon.active {
    display: none;
    fill: var(--color-error);
  }

  .check[type="checkbox"]:checked + .container .icon.active {
    display: inline-block;
    animation: wiggle 0.5s ease-in-out;
  }

  .check[type="checkbox"]:checked + .container .icon.inactive { display: none; }

  .like-text {
    margin-left: 0.5em;
    padding: 0.5em;
    color: var(--color-text-primary);
    font-family: inherit;
    font-weight: bolder;
  }

  @keyframes wiggle {
    0%, 100% { transform: rotate(0deg); }
    25% { transform: rotate(-10deg); }
    50% { transform: rotate(10deg); }
    75% { transform: rotate(-10deg); }
  }
`
```

- [ ] **Step 6: Create `src/components/design/save-button/index.tsx`**

Use the save-button.jsx source (already read in this session) to create:

```tsx
'use client'

import styled from 'styled-components'

export interface SaveButtonProps {
  onClick?: () => void
  'aria-label'?: string
  label?: string
}

export function SaveButton({
  onClick,
  'aria-label': ariaLabel = 'Kaydet',
  label = 'Kaydet',
}: SaveButtonProps) {
  return (
    <StyledWrapper>
      <button onClick={onClick} aria-label={ariaLabel}>
        <div className="svg-wrapper-1">
          <div className="svg-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={30} height={30} className="icon">
              <path d="M22,15.04C22,17.23 20.24,19 18.07,19H5.93C3.76,19 2,17.23 2,15.04C2,13.07 3.43,11.44 5.31,11.14C5.28,11 5.27,10.86 5.27,10.71C5.27,9.33 6.38,8.2 7.76,8.2C8.37,8.2 8.94,8.43 9.37,8.8C10.14,7.05 11.13,5.44 13.91,5.44C17.28,5.44 18.87,8.06 18.87,10.83C18.87,10.94 18.87,11.06 18.86,11.17C20.65,11.54 22,13.13 22,15.04Z" />
            </svg>
          </div>
        </div>
        <span>{label}</span>
      </button>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  button {
    font-family: inherit;
    font-size: 20px;
    background: var(--color-bg-elevated);
    color: var(--color-text-primary);
    fill: var(--color-text-tertiary);
    padding: 0.7em 1em;
    padding-left: 0.9em;
    display: flex;
    align-items: center;
    cursor: pointer;
    border: none;
    border-radius: 15px;
    font-weight: 1000;
  }

  button span {
    display: block;
    margin-left: 0.3em;
    transition: all 0.3s ease-in-out;
  }

  button svg {
    display: block;
    transform-origin: center center;
    transition: transform 0.3s ease-in-out;
  }

  button:hover { background: var(--color-bg-sunken); }

  button:hover .svg-wrapper {
    transform: scale(1.25);
    transition: 0.5s linear;
  }

  button:hover svg {
    transform: translateX(1.2em) scale(1.1);
    fill: var(--color-text-primary);
  }

  button:hover span {
    opacity: 0;
    transition: 0.5s linear;
  }

  button:active { transform: scale(0.95); }
`
```

- [ ] **Step 7: Create `src/components/design/unlock-pro-button/index.tsx`**

Use the unlock-pro-button.jsx source (already read in this session):

```tsx
'use client'

import styled from 'styled-components'

export interface UnlockProButtonProps {
  onClick?: () => void
  label?: string
}

export function UnlockProButton({
  onClick,
  label = 'Unlock Pro',
}: UnlockProButtonProps) {
  return (
    <StyledWrapper>
      <button className="button" onClick={onClick} aria-label={label}>
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 24">
          <path d="m18 0 8 12 10-8-4 20H4L0 4l10 8 8-12z" />
        </svg>
        {label}
      </button>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  .button {
    width: fit-content;
    display: flex;
    padding: 0.8em 1.1em;
    gap: 0.4rem;
    border: none;
    font-weight: bold;
    border-radius: 30px;
    cursor: pointer;
    text-shadow: 2px 2px 3px rgb(136 0 136 / 50%);
    background: linear-gradient(
        15deg,
        #880088,
        #aa2068,
        #cc3f47,
        #de6f3d,
        #f09f33,
        #de6f3d,
        #cc3f47,
        #aa2068,
        #880088
      )
      no-repeat;
    background-size: 300%;
    background-position: left center;
    transition: background 0.3s ease;
    color: #fff;
  }

  .button:hover {
    background-size: 320%;
    background-position: right center;
  }

  .button:hover svg { fill: #fff; }

  .button svg {
    width: 23px;
    fill: #f09f33;
    transition: 0.3s ease;
  }
`
```

- [ ] **Step 8: Run type-check**

Run: `npm run type-check`
Expected: zero errors

- [ ] **Step 9: Commit**

```bash
git add src/components/design/wave-input/index.tsx \
        src/components/design/colour-picker/index.tsx \
        src/components/design/delete-button/index.tsx \
        src/components/design/download-button/index.tsx \
        src/components/design/like-button/index.tsx \
        src/components/design/save-button/index.tsx \
        src/components/design/unlock-pro-button/index.tsx
git commit -m "feat: design/inputs-buttons — WaveInput, ColourPicker, Delete, Download, Like, Save, UnlockPro"
```

---

### Task 5: Auth Buttons & Credit Card — LoginButton, CreditCard

**Files:**
- Create: `src/components/design/login-button/index.tsx`
- Create: `src/components/design/credit-card/index.tsx`

**Interfaces:**
- `LoginButton`: `({ onClick, label }: LoginButtonProps) => JSX.Element`
- `CreditCard`: `({ cardName, memberType, networkLabel }: CreditCardProps) => JSX.Element`
  - `cardName?: string` (default `'Revolut'`)
  - `memberType?: string` (default `'ULTRA MEMBER'`)
  - `networkLabel?: string` (default `'mastercard'`)

**Color rules:**
- `LoginButton`: gradient `#2e8eff` → `var(--color-info)` (it's a UI accent, not semantic red/green); background `#1a1a1a` → `var(--color-bg-elevated)`; text/icon white → `var(--color-text-inverse)`
- `CreditCard`: ALL colors PRESERVED — the card is a decorative mockup of a real Revolut card; the metallic grays/gradients are its visual identity

- [ ] **Step 1: Create `src/components/design/login-button/index.tsx`**

```tsx
'use client'

import styled from 'styled-components'

export interface LoginButtonProps {
  onClick?: () => void
  label?: string
}

export function LoginButton({
  onClick,
  label = 'Giriş Yap',
}: LoginButtonProps) {
  return (
    <StyledWrapper>
      <div
        aria-label={label}
        tabIndex={0}
        role="button"
        className="user-profile"
        onClick={onClick}
        onKeyDown={(e) => e.key === 'Enter' && onClick?.()}
      >
        <div className="user-profile-inner">
          <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <g data-name="Layer 2">
              <path d="m15.626 11.769a6 6 0 1 0 -7.252 0 9.008 9.008 0 0 0 -5.374 8.231 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 9.008 9.008 0 0 0 -5.374-8.231zm-7.626-4.769a4 4 0 1 1 4 4 4 4 0 0 1 -4-4zm10 14h-12a1 1 0 0 1 -1-1 7 7 0 0 1 14 0 1 1 0 0 1 -1 1z" />
            </g>
          </svg>
          <p>{label}</p>
        </div>
      </div>
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  .user-profile {
    width: 131px;
    height: 51px;
    border-radius: 15px;
    cursor: pointer;
    transition: 0.3s ease;
    background: linear-gradient(
      to bottom right,
      var(--color-info) 0%,
      rgba(59, 130, 246, 0) 30%
    );
    background-color: rgba(59, 130, 246, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .user-profile:hover,
  .user-profile:focus {
    background-color: rgba(59, 130, 246, 0.7);
    box-shadow: 0 0 10px rgba(59, 130, 246, 0.5);
    outline: none;
  }

  .user-profile-inner {
    width: 127px;
    height: 47px;
    border-radius: 13px;
    background-color: var(--color-bg-elevated);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 15px;
    color: var(--color-text-primary);
    font-weight: 600;
  }

  .user-profile-inner svg {
    width: 27px;
    height: 27px;
    fill: var(--color-text-primary);
  }
`
```

- [ ] **Step 2: Create `src/components/design/credit-card/index.tsx`**

Read the full `design-components/credit-card/credit-card.jsx` (source already read — copy the full JSX and CSS verbatim, only add TypeScript interface and props for cardName/memberType/networkLabel).

```tsx
'use client'

import styled from 'styled-components'

export interface CreditCardProps {
  cardName?: string
  memberType?: string
  networkLabel?: string
  className?: string
}

export function CreditCard({
  cardName = 'Revolut',
  memberType = 'ULTRA MEMBER',
  networkLabel = 'mastercard',
  className,
}: CreditCardProps) {
  return (
    <StyledWrapper className={className}>
      {/* IMPLEMENTER: paste full JSX from design-components/credit-card/credit-card.jsx
          replacing the hardcoded strings:
          "Revolut"      → {cardName}
          "ULTRA MEMBER" → {memberType}
          "mastercard"   → {networkLabel}
      */}
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  /* IMPLEMENTER: copy full CSS from source file verbatim */
`
```

- [ ] **Step 3: Run type-check**

Run: `npm run type-check`
Expected: zero errors

- [ ] **Step 4: Commit**

```bash
git add src/components/design/login-button/index.tsx \
        src/components/design/credit-card/index.tsx
git commit -m "feat: design/auth — LoginButton, CreditCard"
```

---

### Task 6: Screens & Cards — AcceptCookies, ErrorCard, PaymentScreen, ProfileAvatar, SignInForm, SubscriptionCard, LightDarkToggle

**Files:**
- Create: `src/components/design/accept-cookies/index.tsx`
- Create: `src/components/design/error-card/index.tsx`
- Create: `src/components/design/payment-screen/index.tsx`
- Create: `src/components/design/profile-avatar/index.tsx`
- Create: `src/components/design/sign-in-form/index.tsx`
- Create: `src/components/design/subscription-card/index.tsx`
- Create: `src/components/design/light-dark-toggle/index.tsx`

**Interfaces:**
- `AcceptCookies`: `({ onAccept, onDecline }: AcceptCookiesProps) => JSX.Element`
- `ErrorCard`: `({ message, description, onDismiss }: ErrorCardProps) => JSX.Element`
- `PaymentScreen`: `({ onSubmit }: PaymentScreenProps) => JSX.Element`
- `ProfileAvatar`: `({ initials, handle, name, bio, stats }: ProfileAvatarProps) => JSX.Element`
  - `stats: Array<{ value: string; label: string }>`
- `SignInForm`: `({ onGoogleSignIn, onGithubSignIn, onEmailSignIn }: SignInFormProps) => JSX.Element`
- `SubscriptionCard`: `({ name, description, price, unit, cta, onCta }: SubscriptionCardProps) => JSX.Element`
- `LightDarkToggle`: re-exports `Toggle` from `@/components/ui/toggle` — NO new styled-components needed

**Color rules:**
- `AcceptCookies`: pure Tailwind — no `styled-components` needed; just convert to TypeScript with props; preserve all classes; cookie SVG colors are FUNCTIONAL brand illustration — preserve
- `ErrorCard`: pure Tailwind — no `styled-components` needed; error red `#d65563` → `var(--color-error)` via Tailwind class `text-red-500`; background `#232531` → `bg-card` Tailwind (dark card)
- `PaymentScreen`: IMPLEMENTER must read full file; all payment brand SVGs (PayPal blue `#253B80`, Apple Pay black) PRESERVED; form structure tokenized
- `ProfileAvatar`: `font-family: "Bebas Neue"` → `var(--font-bebas-neue), sans-serif`; all other decoration colors preserved
- `SignInForm`: Google/GitHub OAuth brand colors on SVG paths PRESERVED; background → tokens
- `SubscriptionCard`: pure Tailwind — add TypeScript props; dark mode aware
- `LightDarkToggle`: simply re-export `Toggle` from `@/components/ui/toggle` with a renamed export

- [ ] **Step 1: Create `src/components/design/accept-cookies/index.tsx`**

Read `design-components/acceptcookies/acceptcookies.jsx` for full JSX. It uses only Tailwind — no styled-components needed.

```tsx
import type { ReactNode } from 'react'

export interface AcceptCookiesProps {
  onAccept?: () => void
  onDecline?: () => void
  privacyPolicyHref?: string
}

export function AcceptCookies({
  onAccept,
  onDecline,
  privacyPolicyHref = '/privacy',
}: AcceptCookiesProps) {
  return (
    <div className="[--shadow:rgba(60,64,67,0.3)_0_1px_2px_0,rgba(60,64,67,0.15)_0_2px_6px_2px] w-4/5 h-auto rounded-2xl bg-white dark:bg-zinc-900 [box-shadow:var(--shadow)] max-w-[300px]">
      {/* IMPLEMENTER: paste full JSX from acceptcookies.jsx, then:
          1. Replace the inline <a> for Privacy Policy with: <a href={privacyPolicyHref}>
          2. Replace the "Accept" button onClick with: onClick={onAccept}
          3. Replace the "Decline" button onClick with: onClick={onDecline}
          4. The cookie SVG stays verbatim (brand illustration)
      */}
    </div>
  )
}
```

- [ ] **Step 2: Create `src/components/design/error-card/index.tsx`**

Read `design-components/error-massage-card/error-message-card.jsx`. No styled-components needed.

```tsx
export interface ErrorCardProps {
  message?: string
  description?: string
  onDismiss?: () => void
}

export function ErrorCard({
  message = 'Bir hata oluştu',
  description = 'Lütfen tekrar dene.',
  onDismiss,
}: ErrorCardProps) {
  return (
    <div className="flex flex-col gap-2 w-60 sm:w-72 text-[10px] sm:text-xs z-50">
      <div className="error-alert cursor-default flex items-center justify-between w-full h-12 sm:h-14 rounded-lg bg-card px-[10px]">
        <div className="flex gap-2">
          <div className="text-red-500 bg-white/5 backdrop-blur-xl p-1 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
            </svg>
          </div>
          <div>
            <p className="text-foreground">{message}</p>
            <p className="text-muted-foreground">{description}</p>
          </div>
        </div>
        {onDismiss && (
          <button
            className="text-muted-foreground hover:bg-white/10 p-1 rounded-md transition-colors ease-linear"
            onClick={onDismiss}
            aria-label="Kapat"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create `src/components/design/subscription-card/index.tsx`**

Read `design-components/subscription-plan-card/subscription-plan-card.jsx`. No styled-components needed.

```tsx
export interface SubscriptionCardProps {
  name: string
  description: string
  price: string
  unit: string
  cta: string
  onCta?: () => void
  featured?: boolean
}

export function SubscriptionCard({
  name,
  description,
  price,
  unit,
  cta,
  onCta,
  featured = false,
}: SubscriptionCardProps) {
  return (
    <div className={`flex flex-col rounded-3xl ${featured ? 'bg-card ring-2 ring-amber-500' : 'bg-card'}`}>
      <div className="px-6 py-8 sm:p-10 sm:pb-6">
        <div className="grid items-center justify-center w-full grid-cols-1 text-left">
          <div>
            <h2 className="text-lg font-medium tracking-tighter text-foreground lg:text-3xl">
              {name}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{description}</p>
          </div>
          <div className="mt-6">
            <p>
              <span className="text-5xl font-light tracking-tight text-foreground">{price}</span>
              <span className="text-base font-medium text-muted-foreground"> {unit} </span>
            </p>
          </div>
        </div>
      </div>
      <div className="flex px-6 pb-8 sm:px-8">
        <button
          onClick={onCta}
          className="flex items-center justify-center w-full px-6 py-2.5 text-center text-white duration-200 bg-foreground border-2 border-foreground rounded-full hover:bg-transparent hover:text-foreground focus:outline-none focus-visible:outline-foreground text-sm focus-visible:ring-foreground"
        >
          {cta}
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Create `src/components/design/profile-avatar/index.tsx`**

Read full `design-components/profile-avatar-page/profile-avatar-page.jsx` source.

```tsx
'use client'

import styled from 'styled-components'

export interface ProfileAvatarStat {
  value: string
  label: string
}

export interface ProfileAvatarProps {
  initials?: string
  handle?: string
  name?: string
  bio?: string
  stats?: ProfileAvatarStat[]
  onFollow?: () => void
  onMessage?: () => void
}

export function ProfileAvatar({
  initials = 'MK',
  handle = '@username',
  name = 'Ad Soyad',
  bio = '',
  stats = [],
  onFollow,
  onMessage,
}: ProfileAvatarProps) {
  return (
    <StyledWrapper>
      {/* IMPLEMENTER: paste full JSX from source, replacing:
          - hardcoded "MK" with {initials} (in 2 places)
          - "@matthieu.k" with {handle}
          - "MATTHIEU\nKRANZ" with {name} (split on \n or use as-is)
          - bio text with {bio}
          - stats array mapping with {stats.map(s => ...)}
          - button onClick handlers with {onFollow} and {onMessage}
          Keep font-family: var(--font-bebas-neue) in the CSS
      */}
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  /* IMPLEMENTER: copy full CSS from source, replacing:
     font-family: "Bebas Neue", ... → font-family: var(--font-bebas-neue), sans-serif
     All other colors/shadows/borders preserved verbatim
  */
`
```

- [ ] **Step 5: Create `src/components/design/sign-in-form/index.tsx`**

Read full `design-components/sign-in-page/sign-in-page.jsx` source.

```tsx
'use client'

import styled from 'styled-components'

export interface SignInFormProps {
  onGoogleSignIn?: () => void
  onGithubSignIn?: () => void
  onEmailSignIn?: (email: string, password: string) => void
  title?: string
  subtitle?: string
}

export function SignInForm({
  onGoogleSignIn,
  onGithubSignIn,
  onEmailSignIn,
  title = 'Hoş geldin',
  subtitle = 'devam etmek için giriş yap',
}: SignInFormProps) {
  return (
    <StyledWrapper>
      {/* IMPLEMENTER: paste full JSX from source, replacing:
          - "Welcome," with {title}
          - "sign in to continue" with <span>{subtitle}</span>
          - Google button onClick with {onGoogleSignIn}
          - GitHub button onClick with {onGithubSignIn}
          - form onSubmit to call onEmailSignIn(email, password)
          - Google/GitHub SVG brand path colors PRESERVED verbatim
      */}
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  /* IMPLEMENTER: copy full CSS from source, replacing background/text colors with tokens */
`
```

- [ ] **Step 6: Create `src/components/design/payment-screen/index.tsx`**

Read full `design-components/payment-screen/payment-screen.jsx` source (large file).

```tsx
'use client'

import styled from 'styled-components'

export interface PaymentScreenProps {
  onSubmit?: (method: string) => void
  className?: string
}

export function PaymentScreen({ onSubmit, className }: PaymentScreenProps) {
  return (
    <StyledWrapper className={className}>
      {/* IMPLEMENTER: paste full JSX from source verbatim.
          All payment brand SVGs (PayPal, Apple Pay) PRESERVED.
          Add onClick={()=>onSubmit?.('paypal')} on PayPal button,
          onClick={()=>onSubmit?.('apple-pay')} on Apple Pay button.
      */}
    </StyledWrapper>
  )
}

const StyledWrapper = styled.div`
  /* IMPLEMENTER: copy full CSS from source verbatim */
`
```

- [ ] **Step 7: Create `src/components/design/light-dark-toggle/index.tsx`**

This is a thin re-export that makes the toggle discoverable from the design index:

```tsx
export { Toggle as LightDarkToggle } from '@/components/ui/toggle'
export type { ToggleProps as LightDarkToggleProps } from '@/components/ui/toggle'
```

- [ ] **Step 8: Run type-check**

Run: `npm run type-check`
Expected: zero errors

- [ ] **Step 9: Commit**

```bash
git add src/components/design/accept-cookies/index.tsx \
        src/components/design/error-card/index.tsx \
        src/components/design/payment-screen/index.tsx \
        src/components/design/profile-avatar/index.tsx \
        src/components/design/sign-in-form/index.tsx \
        src/components/design/subscription-card/index.tsx \
        src/components/design/light-dark-toggle/index.tsx
git commit -m "feat: design/screens — AcceptCookies, ErrorCard, PaymentScreen, ProfileAvatar, SignInForm, SubscriptionCard, LightDarkToggle"
```

---

### Task 7: Barrel Export & Integration Points

**Files:**
- Create: `src/components/design/index.ts`
- Modify: `src/components/ui/toast.tsx` — add `ErrorCard` usage example in a comment (documentation only, no code change)

**Interfaces:**
- Produces: all named exports accessible from `@/components/design`

**Integration points (where components will be used in the live app):**
- `HamburgerMenu` → `src/components/nav/sidebar.tsx` (mobile toggle, future)
- `WaveInput` → `src/app/(auth)/login/login-form.tsx` (optional upgrade, not required by this task)
- `ErrorCard` → `src/components/ui/toast.tsx` (pattern reference only)
- `SubscriptionCard` → `src/app/(marketing)/pricing/pricing-card.tsx` (future)
- `LikeButton` → playlist and track list items (future)

This task only creates the barrel — no existing files are modified.

- [ ] **Step 1: Create `src/components/design/index.ts`**

```ts
export { HamburgerMenu } from './hamburger-menu'
export type { HamburgerMenuProps } from './hamburger-menu'

export { AnimatedCheckbox } from './animated-checkbox'
export type { AnimatedCheckboxProps } from './animated-checkbox'

export { AnimatedSphere } from './animated-sphere'
export type { AnimatedSphereProps } from './animated-sphere'

export { CassetteLoader } from './cassette-loader'
export type { CassetteLoaderProps } from './cassette-loader'

export { MatrixLoader } from './matrix-loader'
export type { MatrixLoaderProps } from './matrix-loader'

export { NightMoon } from './night-moon'
export type { NightMoonProps } from './night-moon'

export { WaveInput } from './wave-input'
export type { WaveInputProps } from './wave-input'

export { ColourPicker } from './colour-picker'
export type { ColourPickerProps } from './colour-picker'

export { DeleteButton } from './delete-button'
export type { DeleteButtonProps } from './delete-button'

export { DownloadButton } from './download-button'
export type { DownloadButtonProps } from './download-button'

export { LikeButton } from './like-button'
export type { LikeButtonProps } from './like-button'

export { SaveButton } from './save-button'
export type { SaveButtonProps } from './save-button'

export { UnlockProButton } from './unlock-pro-button'
export type { UnlockProButtonProps } from './unlock-pro-button'

export { LoginButton } from './login-button'
export type { LoginButtonProps } from './login-button'

export { CreditCard } from './credit-card'
export type { CreditCardProps } from './credit-card'

export { AcceptCookies } from './accept-cookies'
export type { AcceptCookiesProps } from './accept-cookies'

export { ErrorCard } from './error-card'
export type { ErrorCardProps } from './error-card'

export { PaymentScreen } from './payment-screen'
export type { PaymentScreenProps } from './payment-screen'

export { ProfileAvatar } from './profile-avatar'
export type { ProfileAvatarProps, ProfileAvatarStat } from './profile-avatar'

export { SignInForm } from './sign-in-form'
export type { SignInFormProps } from './sign-in-form'

export { SubscriptionCard } from './subscription-card'
export type { SubscriptionCardProps } from './subscription-card'

export { LightDarkToggle } from './light-dark-toggle'
export type { LightDarkToggleProps } from './light-dark-toggle'
```

- [ ] **Step 2: Run full type-check to confirm barrel is clean**

Run: `npm run type-check`
Expected: zero errors

- [ ] **Step 3: Run existing tests to confirm no regressions**

Run: `npm test`
Expected: all previously passing tests still pass

- [ ] **Step 4: Commit**

```bash
git add src/components/design/index.ts
git commit -m "feat: design/index barrel — all 22 design components exported from @/components/design"
```

---

## Self-Review

### 1. Spec Coverage

| Requirement | Task |
|---|---|
| styled-components SSR registry | Task 1 |
| Google Fonts (Bangers, Bebas Neue, Montserrat) | Task 1 |
| Navbar | ⚠️ The original `navbar.jsx` is a generic icon-button bar — NOT integrated. The project already has a full `Sidebar` and `BottomNav` in `src/components/nav/`. Integrating a second navbar would conflict. Instead, `HamburgerMenu` (from the same nav category) is integrated. The spec says "integrate design-components/navbar" — **IMPLEMENTER DECISION NEEDED**: either add the `NavIconBar` as an additional decorative component in Task 2 (no-op for now) or note the existing nav as the canonical implementation. |
| hamburger-menu-expander-button | Task 2 |
| light-dark-mode-toggle | Task 6 (re-export of existing Toggle) |
| input-1 | Task 4 (WaveInput) |
| colour-picker | Task 4 |
| credit-card | Task 5 |
| save-button | Task 4 |
| login-button | Task 5 |
| delete-button | Task 4 |
| download-button | Task 4 |
| like-button | Task 4 |
| unlock-pro-button | Task 4 |
| on-off-button | Global Constraints: already `src/components/ui/toggle.tsx`, re-exported in Task 6 |
| 404-screen | Global Constraints: excluded per design.md §4 animation prohibition |
| acceptcookies | Task 6 |
| error-massage-card | Task 6 |
| profile-avatar-page | Task 6 |
| sign-in-page | Task 6 |
| subscription-plan-card | Task 6 |
| payment-screen | Task 6 |
| animated-checkbox | Task 3 |
| animated-sphere | Task 3 |
| cassette-retro-loading-screen | Task 3 |
| data-loading-screen-like-matrix | Task 3 |
| night-moon-background | Task 3 |
| Barrel export | Task 7 |

**Navbar note for implementer:** The `design-components/navbar/navbar.jsx` is a 4-icon horizontal bar (home, search, profile, cart) in a fixed 300px black container. The project already has a semantically complete `Sidebar` + `BottomNav`. To complete the spec, create `src/components/design/nav-icon-bar/index.tsx` as a simple controlled component — add it to the barrel. It won't be wired into the layout but will be available.

### 2. Placeholder Scan

- Tasks 3, 5, 6 contain `// IMPLEMENTER:` directives with explicit instructions — these are proper handoff notes, not vague TODOs
- All TypeScript interfaces defined before use
- All CSS token replacements specified per component

### 3. Type Consistency

- All `Props` interfaces are defined in the same file as the component
- Barrel in Task 7 re-exports exact interface names from each component file
- `ProfileAvatarStat` is both defined and re-exported from the barrel
