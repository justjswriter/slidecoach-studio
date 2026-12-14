import { createEntityAdapter, createSlice } from '@reduxjs/toolkit'
import { initialAsyncState, type AsyncState } from '@/shared/lib/asyncState'
import { createAppAsyncThunk } from '@/shared/store'
import { talksApi } from '../api/talksApi'
import type { NewTalk, Talk } from './types'

const adapter = createEntityAdapter<Talk>({ sortComparer: (a, b) => a.date.localeCompare(b.date) })
const initialState = adapter.getInitialState<AsyncState>(initialAsyncState)
type WithTalks = { talks: typeof initialState }

export const fetchTalks = createAppAsyncThunk(
  'talks/fetch',
  (_: void, { extra }) => talksApi(extra.http).getAll(),
  { condition: (_, { getState }) => (getState() as WithTalks).talks.status !== 'loading' },
)

export const createTalk = createAppAsyncThunk('talks/create', (talk: NewTalk, { extra }) =>
  talksApi(extra.http).create(talk),
)

export const talksSlice = createSlice({
  name: 'talks',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTalks.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchTalks.fulfilled, (state, { payload }) => {
        state.status = 'succeeded'
        adapter.setAll(state, payload)
      })
      .addCase(fetchTalks.rejected, (state, { error }) => {
        state.status = 'failed'
        state.error = error.message ?? null
      })
      .addCase(createTalk.fulfilled, adapter.addOne)
  },
  selectors: {
    selectStatus: (state) => state.status,
    selectError: (state) => state.error,
    selectAll: adapter.getSelectors().selectAll,
  },
})
