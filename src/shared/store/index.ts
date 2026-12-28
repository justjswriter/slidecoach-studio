import { createAsyncThunk, type ThunkDispatch, type UnknownAction } from '@reduxjs/toolkit'
import { useDispatch } from 'react-redux'
import type { HttpClient } from '../api/httpClient'

/** Зависимости, которые store передаёт в каждый thunk. Слой app решает, какие именно. */
export interface ThunkExtra {
  http: HttpClient
}

export type AppDispatch = ThunkDispatch<unknown, ThunkExtra, UnknownAction>

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()

/** Ошибка сервера вместе с кодом ответа: странице нужно отличать 403 и 404 от сбоя. */
export interface ApiFailure {
  status: number
  message: string
  field?: string
}

export const createAppAsyncThunk = createAsyncThunk.withTypes<{
  dispatch: AppDispatch
  extra: ThunkExtra
  rejectValue: ApiFailure
}>()
