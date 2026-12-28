import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { tokenStorage } from '@/shared/api/tokenStorage'
import { createAppAsyncThunk, type AppDispatch } from '@/shared/store'
import { authApi } from '../api/authApi'
import type { Credentials, ProfileChanges, User } from './types'

export type SessionStatus = 'checking' | 'guest' | 'authenticated'
/** Почему закончилась сессия: после истечения возвращаем человека на ту же страницу, после выхода — нет. */
export type EndReason = 'signedOut' | 'expired'

interface AuthState {
  session: SessionStatus
  user: User | null
  endReason: EndReason | null
}

const initialState: AuthState = { session: 'checking', user: null, endReason: null }

export const restoreSession = createAppAsyncThunk('auth/restoreSession', (_: void, { extra }) => {
  if (!tokenStorage.get()) return null
  return authApi(extra.http).getMe()
})

/** Перечитывает профиль, если сервер ответил 403: роль могли изменить, пока человек работал. */
export const refreshUser = createAppAsyncThunk('auth/refreshUser', (_: void, { extra }) => authApi(extra.http).getMe())

export const login = createAppAsyncThunk('auth/login', async (credentials: Credentials, { extra }) => {
  const { token, user } = await authApi(extra.http).login(credentials)
  tokenStorage.set(token)
  return user
})

export const updateProfile = createAppAsyncThunk('auth/updateProfile', (changes: ProfileChanges, { extra }) =>
  authApi(extra.http).updateMe(changes),
)

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionEnded: (_, { payload }: PayloadAction<EndReason | undefined>): AuthState => ({
      session: 'guest',
      user: null,
      endReason: payload ?? null,
    }),
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, { payload }) => {
        state.user = payload
        state.session = payload ? 'authenticated' : 'guest'
      })
      .addCase(restoreSession.rejected, (state) => {
        state.session = 'guest'
      })
      .addCase(login.fulfilled, (state, { payload }) => {
        state.user = payload
        state.session = 'authenticated'
        state.endReason = null
      })
      .addCase(refreshUser.fulfilled, (state, { payload }) => {
        // Пока шёл запрос, человек мог выйти: гостю чужой профиль не нужен.
        if (state.session === 'authenticated') state.user = payload
      })
      .addCase(updateProfile.fulfilled, (state, { payload }) => {
        state.user = payload
      })
  },
  selectors: {
    selectSession: (state) => state.session,
    selectUser: (state) => state.user,
    selectEndReason: (state) => state.endReason,
  },
})

export const { sessionEnded } = authSlice.actions

export const logout = () => (dispatch: AppDispatch) => {
  tokenStorage.clear()
  dispatch(sessionEnded('signedOut'))
}
