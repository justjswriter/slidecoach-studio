import { TextField } from '@/shared/ui'
import { useApplicationForm } from '../model/useApplicationForm'
import type { Availability } from '../model/useAvailability'
import { AvailabilityHint } from './AvailabilityHint'

export function AccountStep({ emailCheck }: { emailCheck: Availability }) {
  const { register, getValues, trigger, formState } = useApplicationForm()
  const errors = formState.errors.account

  // Повтор пароля перепроверяем вслед за паролем, но только если его уже заполнили.
  const recheckConfirmation = () => {
    if (getValues('account.confirmPassword')) void trigger('account.confirmPassword')
  }

  return (
    <>
      <TextField label="Имя и фамилия" autoComplete="name" error={errors?.fullName?.message} {...register('account.fullName')} />
      <TextField label="Должность или статус" error={errors?.position?.message} {...register('account.position')} />
      <TextField
        label="Электронная почта"
        type="email"
        autoComplete="email"
        error={errors?.email?.message ?? (emailCheck.status === 'taken' ? 'Эта почта уже зарегистрирована' : undefined)}
        hint={
          <AvailabilityHint
            check={emailCheck}
            texts={{
              idle: 'По этой почте вы будете входить',
              checking: 'Проверяем, свободна ли почта…',
              available: 'Почта свободна',
              failed: 'Не удалось проверить почту.',
            }}
          />
        }
        {...register('account.email')}
      />
      <TextField
        label="Пароль"
        type="password"
        autoComplete="new-password"
        hint="Не короче 8 символов, хотя бы одна буква и одна цифра"
        error={errors?.password?.message}
        {...register('account.password', { onChange: recheckConfirmation })}
      />
      <TextField
        label="Повторите пароль"
        type="password"
        autoComplete="new-password"
        error={errors?.confirmPassword?.message}
        {...register('account.confirmPassword')}
      />
    </>
  )
}
