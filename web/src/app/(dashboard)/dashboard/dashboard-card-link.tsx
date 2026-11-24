'use client'

import type { ComponentProps } from 'react'
import Link from 'next/link'
import { handleCardGlow } from '@/lib/cursor-glow'

export function DashboardCardLink(props: ComponentProps<typeof Link>) {
  return <Link {...props} onMouseMove={handleCardGlow} />
}
