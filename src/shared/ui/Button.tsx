import type { ComponentPropsWithRef } from 'react'
import { cn } from '../lib/cn'
import styles from './ui.module.css'

interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: 'primary' | 'secondary'
}

export function Button({ variant = 'primary', type = 'button', className, ...props }: ButtonProps) {
  return <button type={type} className={cn(styles.button, styles[variant], className)} {...props} />
}
