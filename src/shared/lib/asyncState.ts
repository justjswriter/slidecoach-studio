export type LoadStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

export interface AsyncState {
  status: LoadStatus
  error: string | null
}

export const initialAsyncState: AsyncState = { status: 'idle', error: null }
