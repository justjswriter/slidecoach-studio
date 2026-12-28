import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { FormProvider, useForm, useWatch, type Path } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import type { z } from 'zod'
import { useAppDispatch } from '@/shared/store'
import { Button } from '@/shared/ui'
import type { SubmittedApplication } from '../api/applicationApi'
import { submitApplication } from '../model/applicationThunks'
import { draftStorage, emptyValues } from '../model/draft'
import { accountSchema, applicationSchema, talkSchema, type Application, type ApplicationValues } from '../model/schema'
import { firstInvalidStep, invalidStepsOf, stepIndexOf, steps, type StepId } from '../model/steps'
import { useAvailability } from '../model/useAvailability'
import { AccountStep } from './AccountStep'
import styles from './application.module.css'
import { ApplicationSent } from './ApplicationSent'
import { CoauthorsStep } from './CoauthorsStep'
import { PlanStep } from './PlanStep'
import { ReviewStep } from './ReviewStep'
import { StepProgress } from './StepProgress'
import { TalkStep } from './TalkStep'

interface ApplicationWizardProps {
  stepId: string | undefined
  hrefOf: (step: StepId) => string
  /** Куда вести после отправки: страница входа, которая затем откроет заявку. */
  loginLinkOf: (applicationId: string) => { to: string; state: unknown }
}

const validOrNull = (schema: z.ZodType<string>, value: string) => {
  const result = schema.safeParse(value)
  return result.success ? result.data : null
}

export function ApplicationWizard({ stepId, hrefOf, loginLinkOf }: ApplicationWizardProps) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { state: locationState } = useLocation() as { state: { showErrors?: boolean } | null }
  const [draft] = useState(draftStorage.read)
  const [furthest, setFurthest] = useState(draft?.furthest ?? 0)
  const [sent, setSent] = useState<SubmittedApplication | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  const form = useForm<ApplicationValues, unknown, Application>({
    resolver: zodResolver(applicationSchema),
    defaultValues: draft?.values ?? emptyValues,
    mode: 'onTouched',
  })
  const { isSubmitting } = form.formState

  // Проверки живут здесь, а не в шагах: ответ сервера не теряется, когда шаг закрывается.
  const [email, title] = useWatch({ control: form.control, name: ['account.email', 'talk.title'] })
  const emailCheck = useAvailability('email', validOrNull(accountSchema.shape.email, email))
  const titleCheck = useAvailability('title', validOrNull(talkSchema.shape.title, title))
  const checks = [
    { step: 'account', field: 'account.email', check: emailCheck },
    { step: 'talk', field: 'talk.title', check: titleCheck },
  ] as const

  const index = stepIndexOf(stepId)
  const step = steps[index]
  const isLast = index === steps.length - 1
  const isChecking = checks.some((item) => (isLast || item.step === step?.id) && item.check.status === 'checking')

  // Черновик записывается при каждом изменении, кроме пароля.
  useEffect(() => {
    if (sent) return
    if (furthest > 0) draftStorage.write({ furthest, values: form.getValues() })
    return form.subscribe({
      formState: { values: true },
      callback: ({ name, values }) => {
        draftStorage.write({ furthest, values })
        // После «Далее» с ошибками поле перепроверяется при вводе. Сам режим onTouched ждал бы ухода из поля.
        if (!name) return
        const field = name as Path<ApplicationValues>
        const { error, isTouched } = form.getFieldState(field)
        if (error && !isTouched) void form.trigger(field)
      },
    })
  }, [form, furthest, sent])

  // При смене шага фокус переходит на заголовок, а если шаг открыт из-за ошибки, то на первое поле с ошибкой.
  const shownStep = useRef(index)
  useEffect(() => {
    if (shownStep.current === index || !step) return
    shownStep.current = index
    if (locationState?.showErrors) void form.trigger([...step.fields], { shouldFocus: true })
    else heading.current?.focus()
  }, [index, step, form, locationState])

  if (sent) return <ApplicationSent application={sent} loginLink={loginLinkOf(sent.id)} />
  if (!step || index > furthest) return <Navigate to={hrefOf(steps[step ? furthest : 0]!.id)} replace />

  const goTo = (target: number, showErrors = false) => navigate(hrefOf(steps[target]!.id), { state: { showErrors } })

  /** Возвращает true, если сервер подтвердил значения. Иначе ведёт к полю, которое мешает продолжить. */
  function areChecksPassed(items: ReadonlyArray<(typeof checks)[number]>) {
    const failed = items.find((item) => item.check.status !== 'available')
    if (!failed) return true
    if (failed.step === step?.id) form.setFocus(failed.field)
    else goTo(stepIndexOf(failed.step), true)
    return false
  }

  async function handleNext() {
    if (!(await form.trigger([...step!.fields], { shouldFocus: true }))) return
    if (!areChecksPassed(checks.filter((item) => item.step === step!.id))) return
    setFurthest(Math.max(furthest, index + 1))
    goTo(index + 1)
  }

  async function handleValid(application: Application) {
    if (!areChecksPassed(checks)) return
    setSubmitError(null)
    const result = await dispatch(submitApplication(application))
    if (submitApplication.fulfilled.match(result)) {
      draftStorage.clear()
      setSent(result.payload)
      return
    }
    setSubmitError(result.payload?.message ?? result.error.message ?? 'Не удалось отправить заявку')
    // Между проверкой и отправкой почту или название мог занять другой человек: спрашиваем сервер ещё раз.
    const taken = checks.find((item) => item.check === { email: emailCheck, title: titleCheck }[result.payload?.field ?? ''])
    if (taken) {
      taken.check.retry()
      goTo(stepIndexOf(taken.step))
    }
  }

  const submit = form.handleSubmit(handleValid, (errors) => {
    const target = firstInvalidStep(errors)
    if (target !== -1 && target !== index) goTo(target, true)
  })

  const invalidSteps = invalidStepsOf(form.getValues())

  return (
    <FormProvider {...form}>
      <StepProgress current={index} furthest={furthest} invalidSteps={invalidSteps} hrefOf={hrefOf} />
      <form
        className={styles.form}
        noValidate
        aria-labelledby="step-title"
        onSubmit={(event) => {
          event.preventDefault()
          if (isChecking || isSubmitting) return
          void (isLast ? submit(event) : handleNext())
        }}
      >
        <h2 id="step-title" ref={heading} tabIndex={-1}>
          {step.title}
        </h2>
        {draft && step.id === 'account' && (
          <p className={styles.note}>Черновик восстановлен. Пароль не сохраняется, введите его снова.</p>
        )}
        {submitError && (
          <p role="alert" className={styles.error}>
            {submitError}
          </p>
        )}
        {step.id === 'account' && <AccountStep emailCheck={emailCheck} />}
        {step.id === 'talk' && <TalkStep titleCheck={titleCheck} />}
        {step.id === 'coauthors' && <CoauthorsStep />}
        {step.id === 'plan' && <PlanStep />}
        {step.id === 'review' && <ReviewStep invalidSteps={invalidSteps} hrefOf={hrefOf} />}
        <div className={styles.actions}>
          {index > 0 && (
            <Button variant="secondary" onClick={() => goTo(index - 1)}>
              Назад
            </Button>
          )}
          <Button type="submit" disabled={isChecking || isSubmitting}>
            {isSubmitting ? 'Отправляем…' : isChecking ? 'Проверяем…' : isLast ? 'Отправить заявку' : 'Далее'}
          </Button>
        </div>
      </form>
      <p className={styles.note}>
        Уже есть учётная запись? <Link to="/login">Войти</Link>
      </p>
    </FormProvider>
  )
}
