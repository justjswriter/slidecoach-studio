import { createEntityAdapter, createSlice } from '@reduxjs/toolkit'
import type { Role } from '@/shared/access'
import { initialAsyncState, type AsyncState } from '@/shared/lib/asyncState'
import { createAppAsyncThunk } from '@/shared/store'
import { usersApi } from '../api/usersApi'
import type { Account } from './types'

const adapter = createEntityAdapter<Account>({ sortComparer: (a, b) => a.name.localeCompare(b.name, 'ru') })
const initialState = adapter.getInitialState<AsyncState>(initialAsyncState)

export const fetchUsers = createAppAsyncThunk('users/fetch', (_: void, { extra }) => usersApi(extra.http).getAll(), {
  condition: (_, { getState }) => (getState() as { users: AsyncState }).users.status !== 'loading',
})

export const changeRole = createAppAsyncThunk('users/changeRole', ({ id, role }: { id: string; role: Role }, { extra }) =>
  usersApi(extra.http).setRole(id, role),
)

export const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchUsers.fulfilled, (state, { payload }) => {
        state.status = 'succeeded'
        adapter.setAll(state, payload)
      })
      .addCase(fetchUsers.rejected, (state, { error }) => {
        state.status = 'failed'
        state.error = error.message ?? null
      })
      // Роль не меняем заранее: права — не то место, где интерфейс может опережать сервер.
      .addCase(changeRole.fulfilled, adapter.setOne)
  },
  selectors: {
    selectStatus: (state) => state.status,
    selectError: (state) => state.error,
    selectAll: adapter.getSelectors().selectAll,
  },
})
