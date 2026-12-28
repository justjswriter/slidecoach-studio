import { createSlice } from '@reduxjs/toolkit'
import { toFailure } from '@/shared/api/toFailure'
import { initialAsyncState, type AsyncState } from '@/shared/lib/asyncState'
import { createAppAsyncThunk } from '@/shared/store'
import { registryApi } from '../api/registryApi'
import type { RegistryPage, RegistryTalk, ReviewDecision } from './types'

/** Сколько миллисекунд список считается свежим и не запрашивается повторно. */
export const FRESH_MS = 30_000

interface ListState extends AsyncState {
  data: RegistryPage | null
  /** Какому запросу соответствуют data. */
  dataKey: string | null
  loadedAt: number | null
  /** Номер последнего запроса. Ответ на более старый запрос не попадает в состояние. */
  currentRequestId: string | null
}

interface DetailsState extends AsyncState {
  errorCode: number | null
  requestedId: string | null
  talk: RegistryTalk | null
  currentRequestId: string | null
}

interface RegistryState {
  list: ListState
  details: DetailsState
}

const initialState: RegistryState = {
  list: { ...initialAsyncState, data: null, dataKey: null, loadedAt: null, currentRequestId: null },
  details: { ...initialAsyncState, errorCode: null, requestedId: null, talk: null, currentRequestId: null },
}

export const fetchRegistry = createAppAsyncThunk(
  'registry/fetchPage',
  async ({ key }: { key: string; force?: boolean }, { extra, signal }) => {
    const data = await registryApi(extra.http).getPage(key, signal)
    return { data, loadedAt: Date.now() }
  },
  {
    // Возврат с карточки доклада к тому же списку не вызывает новый запрос, пока данные свежие.
    condition: ({ key, force }, { getState }) => {
      const { status, dataKey, loadedAt } = (getState() as { registry: RegistryState }).registry.list
      const isFresh = status === 'succeeded' && dataKey === key && loadedAt !== null && Date.now() - loadedAt < FRESH_MS
      return force === true || !isFresh
    },
  },
)

export const fetchRegistryTalk = createAppAsyncThunk(
  'registry/fetchTalk',
  (id: string, { extra, signal, rejectWithValue }) =>
    registryApi(extra.http)
      .getOne(id, signal)
      .catch((error: unknown) => rejectWithValue(toFailure(error))),
)

export const decideReview = createAppAsyncThunk(
  'registry/review',
  ({ id, decision, comment }: { id: string; decision: ReviewDecision; comment: string }, { extra, rejectWithValue }) =>
    registryApi(extra.http)
      .review(id, decision, comment)
      .catch((error: unknown) => rejectWithValue(toFailure(error))),
)

export const registrySlice = createSlice({
  name: 'registry',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRegistry.pending, ({ list }, { meta }) => {
        list.status = 'loading'
        list.error = null
        list.currentRequestId = meta.requestId
      })
      .addCase(fetchRegistry.fulfilled, ({ list }, { payload, meta }) => {
        if (list.currentRequestId !== meta.requestId) return
        list.status = 'succeeded'
        list.data = payload.data
        list.dataKey = meta.arg.key
        list.loadedAt = payload.loadedAt
      })
      .addCase(fetchRegistry.rejected, ({ list }, { error, meta }) => {
        if (list.currentRequestId !== meta.requestId) return
        list.status = meta.aborted ? 'idle' : 'failed'
        list.error = meta.aborted ? null : (error.message ?? null)
      })

      .addCase(fetchRegistryTalk.pending, ({ details }, { meta }) => {
        details.status = 'loading'
        details.error = null
        details.errorCode = null
        details.requestedId = meta.arg
        details.currentRequestId = meta.requestId
        if (details.talk?.id !== meta.arg) details.talk = null
      })
      .addCase(fetchRegistryTalk.fulfilled, ({ details }, { payload, meta }) => {
        if (details.currentRequestId !== meta.requestId) return
        details.status = 'succeeded'
        details.talk = payload
      })
      .addCase(fetchRegistryTalk.rejected, ({ details }, { payload, error, meta }) => {
        if (details.currentRequestId !== meta.requestId) return
        details.status = meta.aborted ? 'idle' : 'failed'
        details.error = meta.aborted ? null : (payload?.message ?? error.message ?? null)
        details.errorCode = payload?.status ?? null
      })

      .addCase(decideReview.fulfilled, ({ list, details }, { payload }) => {
        if (details.requestedId === payload.id) details.talk = payload
        // Решение меняет список (статус, фильтр по статусу), поэтому при возврате он загрузится заново.
        list.loadedAt = null
      })
  },
  selectors: {
    selectList: (state) => state.list,
    selectDetails: (state) => state.details,
  },
})
