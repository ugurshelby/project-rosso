import Link from 'next/link'
import { Check } from 'lucide-react'

export interface SubscriptionCardProps {
  name: string
  description: string
  price: string
  unit: string
  cta: string
  ctaHref?: string
  onCta?: () => void
  featured?: boolean
  features?: string[]
}

export function SubscriptionCard({
  name,
  description,
  price,
  unit,
  cta,
  ctaHref,
  onCta,
  featured = false,
  features = [],
}: SubscriptionCardProps) {
  return (
    <div
      className={`flex flex-col rounded-3xl border transition-all duration-200 ${
        featured
          ? 'border-amber-500 ring-2 ring-amber-500 ring-offset-2 ring-offset-transparent'
          : 'border-zinc-200 dark:border-zinc-800'
      }`}
      style={{ background: 'var(--color-bg-elevated)' }}
    >
      <div className="px-6 py-8 sm:p-10 sm:pb-6">
        <div className="grid items-center justify-center w-full grid-cols-1 text-left">
          {featured && (
            <span
              className="inline-block mb-3 text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full w-fit"
              style={{
                background: 'rgba(245,158,11,0.12)',
                color: 'var(--color-accent)',
                border: '1px solid rgba(245,158,11,0.3)',
              }}
            >
              Önerilen
            </span>
          )}
          <h2
            className="text-lg font-semibold tracking-tight lg:text-2xl"
            style={{ color: 'var(--color-text-primary)', letterSpacing: '-0.02em' }}
          >
            {name}
          </h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            {description}
          </p>
          <div className="mt-6">
            <p>
              <span
                className="text-5xl font-light tracking-tight"
                style={{ color: 'var(--color-text-primary)' }}
              >
                {price}
              </span>
              <span className="text-base font-medium ml-1" style={{ color: 'var(--color-text-tertiary)' }}>
                {unit}
              </span>
            </p>
          </div>
        </div>
      </div>

      {features.length > 0 && (
        <ul className="px-6 sm:px-10 pb-4 flex flex-col gap-2">
          {features.map((f) => (
            <li key={f} className="flex items-center gap-2 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
              <Check size={15} aria-hidden style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
              {f}
            </li>
          ))}
        </ul>
      )}

      <div className="flex px-6 pb-8 mt-auto sm:px-8">
        {ctaHref ? (
          <Link
            href={ctaHref}
            className="flex items-center justify-center w-full px-6 py-2.5 text-center text-sm rounded-full font-semibold transition-all duration-200 cursor-pointer"
            style={
              featured
                ? {
                    background: 'var(--color-accent)',
                    color: '#000',
                    border: '2px solid var(--color-accent)',
                  }
                : {
                    background: 'transparent',
                    color: 'var(--color-text-primary)',
                    border: '2px solid var(--color-border-strong)',
                  }
            }
          >
            {cta}
          </Link>
        ) : (
          <button
            onClick={onCta}
            className="flex items-center justify-center w-full px-6 py-2.5 text-center text-sm rounded-full font-semibold transition-all duration-200 cursor-pointer"
            style={
              featured
                ? {
                    background: 'var(--color-accent)',
                    color: '#000',
                    border: '2px solid var(--color-accent)',
                  }
                : {
                    background: 'transparent',
                    color: 'var(--color-text-primary)',
                    border: '2px solid var(--color-border-strong)',
                  }
            }
          >
            {cta}
          </button>
        )}
      </div>
    </div>
  )
}
