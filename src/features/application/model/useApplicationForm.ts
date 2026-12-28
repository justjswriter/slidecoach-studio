import { useFormContext } from 'react-hook-form'
import type { Application, ApplicationValues } from './schema'

/** Форма заявки внутри шага. Значения общие для всех шагов, поэтому при переходе ничего не теряется. */
export const useApplicationForm = () => useFormContext<ApplicationValues, unknown, Application>()
