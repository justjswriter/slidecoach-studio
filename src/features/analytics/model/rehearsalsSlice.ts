import { createSlice } from '@reduxjs/toolkit'
import { initialAsyncState, type AsyncState } from '@/shared/lib/asyncState'
import { createAppAsyncThunk } from '@/shared/store'
import { rehearsalsApi } from '../api/rehearsalsApi'
import type { Rehearsal } from './types'

interface RehearsalsState extends AsyncState {
  items: Rehearsal[]
  /** Номер последнего запроса. Ответ на более старый запрос не попадает в состояние. */
  currentRequestId: string | null
}

const initialState: RehearsalsState = { ...initialAsyncState, items: [], currentRequestId: null }

export const fetchRehearsals = createAppAsyncThunk('rehearsals/fetch', (talkId: string, { extra, signal }) =>
  rehearsalsApi(extra.http).getByTalk(talkId, signal),
)

export const rehearsalsSlice = createSlice({
  name: 'rehearsals',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRehearsals.pending, (state, { meta }) => {
        state.status = 'loading'
        state.error = null
        state.currentRequestId = meta.requestId
      })
      .addCase(fetchRehearsals.fulfilled, (state, { payload, meta }) => {
        if (state.currentRequestId !== meta.requestId) return
        state.status = 'succeeded'
        state.items = payload
      })
      .addCase(fetchRehearsals.rejected, (state, { error, meta }) => {
        if (state.currentRequestId !== meta.requestId) return
        state.status = meta.aborted ? 'idle' : 'failed'
        state.error = meta.aborted ? null : (error.message ?? null)
      })
  },
  selectors: {
    selectRehearsals: (state) => state.items,
    selectStatus: (state) => state.status,
    selectError: (state) => state.error,
  },
})
