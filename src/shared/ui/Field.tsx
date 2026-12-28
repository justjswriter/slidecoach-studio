import { useId, type ComponentPropsWithRef, type ReactNode } from 'react'
import styles from './ui.module.css'

interface FieldProps {
  label: string
  /** Подсказка под полем. Программа чтения с экрана прочитает её вместе с названием поля. */
  hint?: ReactNode
  error?: string
}

/** Связывает поле с подписью, подсказкой и ошибкой. Общая часть всех полей ввода. */
function useField({ hint, error }: Pick<FieldProps, 'hint' | 'error'>) {
  const id = useId()
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ')
  return {
    id,
    control: { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy || undefined },
  }
}

function FieldFrame({ id, label, hint, error, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className={styles.fieldError}>
          {error}
        </p>
      )}
      {hint && (
        <div id={`${id}-hint`} className={styles.fieldHint}>
          {hint}
        </div>
      )}
    </div>
  )
}

export function TextField({ label, hint, error, ...props }: FieldProps & ComponentPropsWithRef<'input'>) {
  const { id, control } = useField({ hint, error })
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <input {...control} {...props} />
    </FieldFrame>
  )
}

export function TextAreaField({ label, hint, error, ...props }: FieldProps & ComponentPropsWithRef<'textarea'>) {
  const { id, control } = useField({ hint, error })
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <textarea {...control} {...props} />
    </FieldFrame>
  )
}

export interface SelectOption {
  value: string
  label: string
}

interface SelectFieldProps extends FieldProps, ComponentPropsWithRef<'select'> {
  options: SelectOption[]
}

export function SelectField({ label, hint, error, options, ...props }: SelectFieldProps) {
  const { id, control } = useField({ hint, error })
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <select {...control} {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldFrame>
  )
}
