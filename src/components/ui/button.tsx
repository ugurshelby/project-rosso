'use client'

import { forwardRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'
import styles from './button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'icon'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  loading?: boolean
}

const sizeClass: Record<ButtonSize, string | undefined> = {
  sm: styles.sm,
  md: undefined,
  lg: styles.lg,
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', fullWidth, loading, className, type = 'button', disabled, children, ...props }, ref) => {
    const reducedMotion = useReducedMotion()
    const isDisabled = disabled || loading

    const tapAnimation = reducedMotion || isDisabled
      ? {}
      : { scale: 0.97, y: 1 }

    return (
      <motion.button
        ref={ref}
        type={type}
        className={cn(
          styles.base,
          styles[variant],
          sizeClass[size],
          fullWidth && styles.fullWidth,
          className
        )}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        whileTap={tapAnimation}
        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
        {...(props as React.ComponentPropsWithoutRef<typeof motion.button>)}
      >
        {loading && (
          <Loader2
            size={14}
            className={styles.spinner}
            aria-hidden
          />
        )}
        {children}
      </motion.button>
    )
  }
)

Button.displayName = 'Button'
