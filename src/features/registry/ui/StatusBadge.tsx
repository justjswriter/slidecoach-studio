import { cn } from '@/shared/lib/cn'
import { statusLabels, type ReviewStatus } from '../model/types'
import styles from './registry.module.css'

export const StatusBadge = ({ status }: { status: ReviewStatus }) => (
  <span className={cn(styles.badge, styles[status])}>{statusLabels[status]}</span>
)
