import { createSlice } from '@reduxjs/toolkit'
import { initialAsyncState, type AsyncState } from '@/shared/lib/asyncState'
import { createAppAsyncThunk } from '@/shared/store'
import { remarksApi } from '../api/remarksApi'
import type { Remark } from './types'

interface RemarksState extends AsyncState {
  items: Remark[]
  /** Номер последнего запроса. Ответ на более старый запрос не попадает в состояние. */
  currentRequestId: string | null
}

const initialState: RemarksState = { ...initialAsyncState, items: [], currentRequestId: null }

export const fetchRemarks = createAppAsyncThunk('remarks/fetch', (_: void, { extra, signal }) =>
  remarksApi(extra.http).getAll(signal),
)

export const remarksSlice = createSlice({
  name: 'remarks',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRemarks.pending, (state, { meta }) => {
        state.status = 'loading'
        state.error = null
        state.currentRequestId = meta.requestId
      })
      .addCase(fetchRemarks.fulfilled, (state, { payload, meta }) => {
        if (state.currentRequestId !== meta.requestId) return
        state.status = 'succeeded'
        state.items = payload
      })
      .addCase(fetchRemarks.rejected, (state, { error, meta }) => {
        if (state.currentRequestId !== meta.requestId) return
        state.status = meta.aborted ? 'idle' : 'failed'
        state.error = meta.aborted ? null : (error.message ?? null)
      })
  },
  selectors: {
    selectRemarks: (state) => state.items,
    selectStatus: (state) => state.status,
    selectError: (state) => state.error,
  },
})
