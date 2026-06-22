# Task C1 & C2 Report

## Status: DONE

## Commit hash: 81d7550

## Files changed

### `src/app/globals.css` (C1)
- `--color-bg`: `#FAFAFA` → `#F5F5F7` (Apple Gray)
- `--color-text-primary`: `#18181B` → `#1D1D1F` (Apple Jet Black)
- Dark mode `.rosso-dark` block unchanged

### `src/components/ui/card.module.css` (C2)
- `.card`: `border-radius` → `var(--radius-xl)`
- `.card`: added `transition: all 300ms cubic-bezier(0.16, 1, 0.3, 1)`
- `.interactive`: transition → `all 300ms cubic-bezier(0.16, 1, 0.3, 1)`
- `.interactive:hover`: box-shadow updated to dual-layer shadow; added `transform: translateY(-1px)`

### `src/components/ui/button.module.css` (C2)
- `.base`: `border-radius` → `var(--radius-lg)`
- `.base`: transition simplified to `all 300ms cubic-bezier(0.16, 1, 0.3, 1)`
- `.secondary`: `border-color` → `var(--color-border)` (softer)
- `.secondary:hover:not(:disabled)`: added `background: var(--color-bg-sunken)`, border → `var(--color-border-strong)`

### `src/components/ui/input.module.css` (C2)
- `.input`: `border-radius` → `var(--radius-lg)`
- `.input`: transition → `border-color 300ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 300ms cubic-bezier(0.16, 1, 0.3, 1)`

## Test results
- TypeScript type-check: errors only in `.next/dev/types/validator.ts` (pre-existing Next.js build artifact, unrelated to CSS changes)
- Vitest: **56/56 tests passed** (12 test files)

## Concerns
None. The `validator.ts` type errors are a pre-existing Next.js dev-mode artifact and were present before these changes.
