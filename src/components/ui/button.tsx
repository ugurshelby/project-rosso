'use client'

import { forwardRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/cn'
import styles from './button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'icon'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
}

const sizeClass: Record<ButtonSize, string | undefined> = {
  sm: styles.sm,
  md: undefined,
  lg: styles.lg,
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', fullWidth, className, type = 'button', disabled, ...props }, ref) => {
    const reducedMotion = useReducedMotion()

    const tapAnimation = reducedMotion || disabled
      ? {}
      : { scale: 0.96, y: 1 }

    const hoverAnimation = reducedMotion || disabled
      ? {}
      : variant === 'primary'
        ? { boxShadow: '0 0 16px rgba(245,158,11,0.45)' }
        : {}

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
        disabled={disabled}
        whileTap={tapAnimation}
        whileHover={hoverAnimation}
        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
        {...(props as React.ComponentPropsWithoutRef<typeof motion.button>)}
      />
    )
  }
)

Button.displayName = 'Button'
