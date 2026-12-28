import { toFailure } from '@/shared/api/toFailure'
import { createAppAsyncThunk } from '@/shared/store'
import { applicationApi, type UniqueField } from '../api/applicationApi'
import type { Application } from './schema'

// Thunk нужен ради HTTP-клиента из store. Данные формы в Redux не хранятся: их ведёт React Hook Form.
export const checkAvailability = createAppAsyncThunk(
  'application/checkAvailability',
  ({ field, value }: { field: UniqueField; value: string }, { extra, signal }) =>
    applicationApi(extra.http).checkAvailability(field, value, signal),
)

export const submitApplication = createAppAsyncThunk(
  'application/submit',
  (application: Application, { extra, rejectWithValue }) =>
    applicationApi(extra.http)
      .submit(application)
      .catch((error: unknown) => rejectWithValue(toFailure(error))),
)
