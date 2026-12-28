import { useRef } from 'react'
import { useFieldArray, useWatch } from 'react-hook-form'
import { Button, TextField } from '@/shared/ui'
import { MAX_PLAN_ITEMS, planTotal } from '../model/schema'
import { useApplicationForm } from '../model/useApplicationForm'
import styles from './application.module.css'

export function PlanStep() {
  const { control, register, trigger, formState } = useApplicationForm()
  const { fields, append, remove, move } = useFieldArray({ control, name: 'plan' })
  const [plan, targetMinutes] = useWatch({ control, name: ['plan', 'talk.targetMinutes'] })
  const addButton = useRef<HTMLButtonElement>(null)
  const errors = formState.errors.plan
  const total = planTotal(plan)

  // Общая ошибка («план не помещается в регламент») относится ко всему списку, поэтому сама за одним полем не следит.
  function recheckTotal() {
    if (errors?.root) void trigger('plan')
  }

  function handleRemove(index: number) {
    remove(index)
    addButton.current?.focus()
    recheckTotal()
  }

  return (
    <>
      <p className={total > targetMinutes ? styles.over : styles.note} role="status">
        Занято {total} из {targetMinutes || 0} мин
        {total > targetMinutes && `, лишние ${total - targetMinutes} мин`}
      </p>
      <ol className={styles.plan}>
        {fields.map((field, index) => (
          <li key={field.id} className={styles.planItem}>
            <TextField label={`Часть ${index + 1}`} error={errors?.[index]?.title?.message} {...register(`plan.${index}.title`)} />
            <TextField
              label="Минут"
              type="number"
              inputMode="numeric"
              error={errors?.[index]?.minutes?.message}
              {...register(`plan.${index}.minutes`, { valueAsNumber: true, onChange: recheckTotal })}
            />
            <div className={styles.planActions}>
              <Button variant="secondary" aria-label={`Поднять часть ${index + 1}`} disabled={index === 0} onClick={() => move(index, index - 1)}>
                ↑
              </Button>
              <Button variant="secondary" aria-label={`Удалить часть ${index + 1}`} onClick={() => handleRemove(index)}>
                Удалить
              </Button>
            </div>
          </li>
        ))}
      </ol>
      {errors?.root && (
        <p role="alert" className={styles.error}>
          {errors.root.message}
        </p>
      )}
      <Button
        ref={addButton}
        variant="secondary"
        disabled={fields.length >= MAX_PLAN_ITEMS}
        onClick={() => append({ title: '', minutes: 1 })}
      >
        Добавить часть
      </Button>
    </>
  )
}
