import { createSlice } from '@reduxjs/toolkit'
import { tokenStorage } from '@/shared/api/tokenStorage'
import { createAppAsyncThunk, type AppDispatch } from '@/shared/store'
import { authApi } from '../api/authApi'
import type { Credentials, ProfileChanges, User } from './types'

export type SessionStatus = 'checking' | 'guest' | 'authenticated'

interface AuthState {
  session: SessionStatus
  user: User | null
}

const initialState: AuthState = { session: 'checking', user: null }

export const restoreSession = createAppAsyncThunk('auth/restoreSession', (_: void, { extra }) => {
  if (!tokenStorage.get()) return null
  return authApi(extra.http).getMe()
})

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
    sessionEnded: (): AuthState => ({ session: 'guest', user: null }),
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
      })
      .addCase(updateProfile.fulfilled, (state, { payload }) => {
        state.user = payload
      })
  },
  selectors: {
    selectSession: (state) => state.session,
    selectUser: (state) => state.user,
  },
})

export const { sessionEnded } = authSlice.actions

export const logout = () => (dispatch: AppDispatch) => {
  tokenStorage.clear()
  dispatch(sessionEnded())
}
