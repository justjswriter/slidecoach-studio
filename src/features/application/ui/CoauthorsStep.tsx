import { useRef } from 'react'
import { useFieldArray } from 'react-hook-form'
import { Button, TextField } from '@/shared/ui'
import { MAX_COAUTHORS } from '../model/schema'
import { useApplicationForm } from '../model/useApplicationForm'
import styles from './application.module.css'

export function CoauthorsStep() {
  const { control, register, formState } = useApplicationForm()
  const { fields, append, remove } = useFieldArray({ control, name: 'coauthors' })
  const addButton = useRef<HTMLButtonElement>(null)
  const errors = formState.errors.coauthors

  function handleRemove(index: number) {
    remove(index)
    // Кнопка «Удалить» исчезла вместе с карточкой: без этого фокус клавиатуры потерялся бы.
    addButton.current?.focus()
  }

  return (
    <>
      <p className={styles.note}>
        {fields.length === 0 ? 'Соавторов может не быть. Тогда сразу нажмите «Далее».' : `Соавторов: ${fields.length} из ${MAX_COAUTHORS}`}
      </p>
      {fields.map((field, index) => (
        <fieldset key={field.id} className={styles.item}>
          <legend>Соавтор {index + 1}</legend>
          <div className={styles.row}>
            <TextField
              label="Имя и фамилия"
              error={errors?.[index]?.fullName?.message}
              {...register(`coauthors.${index}.fullName`)}
            />
            <TextField
              label="Электронная почта"
              type="email"
              error={errors?.[index]?.email?.message}
              {...register(`coauthors.${index}.email`)}
            />
          </div>
          <TextField
            label="Организация"
            error={errors?.[index]?.organization?.message}
            {...register(`coauthors.${index}.organization`)}
          />
          <Button variant="secondary" aria-label={`Удалить соавтора ${index + 1}`} onClick={() => handleRemove(index)}>
            Удалить
          </Button>
        </fieldset>
      ))}
      <Button
        ref={addButton}
        variant="secondary"
        disabled={fields.length >= MAX_COAUTHORS}
        onClick={() => append({ fullName: '', email: '', organization: '' })}
      >
        Добавить соавтора
      </Button>
    </>
  )
}
