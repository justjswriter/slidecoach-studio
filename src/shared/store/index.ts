import { createAsyncThunk, type ThunkDispatch, type UnknownAction } from '@reduxjs/toolkit'
import { useDispatch } from 'react-redux'
import type { HttpClient } from '../api/httpClient'

/** Зависимости, которые store передаёт в каждый thunk. Слой app решает, какие именно. */
export interface ThunkExtra {
  http: HttpClient
}

export type AppDispatch = ThunkDispatch<unknown, ThunkExtra, UnknownAction>

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()

export const createAppAsyncThunk = createAsyncThunk.withTypes<{
  dispatch: AppDispatch
  extra: ThunkExtra
}>()
