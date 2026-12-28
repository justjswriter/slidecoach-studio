import { useWatch } from 'react-hook-form'
import { addDays, toIsoDate } from '@/shared/lib/dates'
import { SelectField, TextAreaField, TextField } from '@/shared/ui'
import { departments, eventLimits, eventNames, formatLabels, formats } from '../model/schema'
import { useApplicationForm } from '../model/useApplicationForm'
import type { Availability } from '../model/useAvailability'
import styles from './application.module.css'
import { AvailabilityHint } from './AvailabilityHint'

const optionsOf = (values: readonly string[]) => values.map((value) => ({ value, label: value }))
const notChosen = { value: '', label: 'Не выбрано' }

export function TalkStep({ titleCheck }: { titleCheck: Availability }) {
  const { control, register, setValue, formState } = useApplicationForm()
  const errors = formState.errors.talk
  const [event, format, summary] = useWatch({ control, name: ['talk.event', 'talk.format', 'talk.summary'] })
  const limit = eventLimits[event] as number | undefined

  return (
    <>
      <TextField
        label="Название доклада"
        error={errors?.title?.message ?? (titleCheck.status === 'taken' ? 'Доклад с таким названием уже есть в реестре' : undefined)}
        hint={
          <AvailabilityHint
            check={titleCheck}
            texts={{
              idle: 'От 5 до 120 символов',
              checking: 'Проверяем, нет ли такого доклада в реестре…',
              available: 'Такого названия в реестре ещё нет',
              failed: 'Не удалось проверить название.',
            }}
          />
        }
        {...register('talk.title')}
      />
      <div className={styles.row}>
        {/* deps: предел времени зависит от события, поэтому регламент проверяется вслед за ним. */}
        <SelectField
          label="Событие"
          options={[notChosen, ...optionsOf(eventNames)]}
          error={errors?.event?.message}
          {...register('talk.event', { deps: ['talk.targetMinutes'] })}
        />
        <SelectField
          label="Кафедра"
          options={[notChosen, ...optionsOf(departments)]}
          error={errors?.department?.message}
          {...register('talk.department')}
        />
        <TextField
          label="Дата доклада"
          type="date"
          min={toIsoDate(addDays(new Date(), 1))}
          error={errors?.date?.message}
          {...register('talk.date')}
        />
        <TextField
          label="Регламент, минут"
          type="number"
          inputMode="numeric"
          hint={limit ? `Для этого события не больше ${limit} мин` : 'Предел зависит от события'}
          error={errors?.targetMinutes?.message}
          {...register('talk.targetMinutes', { valueAsNumber: true })}
        />
        <SelectField
          label="Формат"
          options={formats.map((value) => ({ value, label: formatLabels[value] }))}
          error={errors?.format?.message}
          {...register('talk.format', {
            // Лишние личные данные не отправляем: очному докладчику телефон не нужен.
            onChange: (change: { target: { value: string } }) => {
              if (change.target.value === 'onsite') setValue('talk.phone', '')
            },
          })}
        />
        {format === 'online' && (
          <TextField
            label="Телефон на случай обрыва связи"
            type="tel"
            autoComplete="tel"
            error={errors?.phone?.message}
            {...register('talk.phone')}
          />
        )}
      </div>
      <TextAreaField
        label="Краткое содержание"
        hint={`Введено ${summary.trim().length}, нужно от 100 до 1000 символов`}
        error={errors?.summary?.message}
        {...register('talk.summary')}
      />
    </>
  )
}
