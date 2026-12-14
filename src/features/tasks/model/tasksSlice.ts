import { createEntityAdapter, createSlice } from '@reduxjs/toolkit'
import { initialAsyncState, type AsyncState } from '@/shared/lib/asyncState'
import { createAppAsyncThunk } from '@/shared/store'
import { tasksApi } from '../api/tasksApi'
import type { NewTask, Task, TaskStatus } from './types'

interface PendingMove {
  requestId: string
  /** Последний статус, подтверждённый сервером: к нему возвращаемся при ошибке. */
  confirmedStatus: TaskStatus
}

interface TasksExtraState extends AsyncState {
  pendingMoves: Record<string, PendingMove>
}

const adapter = createEntityAdapter<Task>({ sortComparer: (a, b) => a.dueDate.localeCompare(b.dueDate) })
const initialState = adapter.getInitialState<TasksExtraState>({ ...initialAsyncState, pendingMoves: {} })
type WithTasks = { tasks: typeof initialState }

export const fetchTasks = createAppAsyncThunk(
  'tasks/fetch',
  (_: void, { extra }) => tasksApi(extra.http).getAll(),
  { condition: (_, { getState }) => (getState() as WithTasks).tasks.status !== 'loading' },
)

export const createTask = createAppAsyncThunk('tasks/create', (task: NewTask, { extra }) =>
  tasksApi(extra.http).create(task),
)

export const moveTask = createAppAsyncThunk(
  'tasks/move',
  ({ id, status }: { id: string; status: TaskStatus }, { extra }) => tasksApi(extra.http).setStatus(id, status),
)

export const tasksSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchTasks.fulfilled, (state, { payload }) => {
        state.status = 'succeeded'
        adapter.setAll(state, payload)
      })
      .addCase(fetchTasks.rejected, (state, { error }) => {
        state.status = 'failed'
        state.error = error.message ?? null
      })
      .addCase(createTask.fulfilled, adapter.addOne)

      // Оптимистичное перемещение: карточка меняет колонку сразу, сервер подтверждает позже.
      .addCase(moveTask.pending, (state, { meta }) => {
        const { id, status } = meta.arg
        const task = state.entities[id]
        if (!task) return
        state.pendingMoves[id] = {
          requestId: meta.requestId,
          confirmedStatus: state.pendingMoves[id]?.confirmedStatus ?? task.status,
        }
        task.status = status
      })
      .addCase(moveTask.fulfilled, (state, { payload, meta }) => {
        const move = state.pendingMoves[payload.id]
        if (!move) return
        if (move.requestId === meta.requestId) {
          adapter.setOne(state, payload)
          delete state.pendingMoves[payload.id]
        } else {
          // Карточку уже передвинули ещё раз: запоминаем подтверждённый статус, но не дёргаем её назад.
          move.confirmedStatus = payload.status
        }
      })
      .addCase(moveTask.rejected, (state, { meta }) => {
        const { id } = meta.arg
        const move = state.pendingMoves[id]
        const task = state.entities[id]
        if (!move || !task || move.requestId !== meta.requestId) return
        task.status = move.confirmedStatus
        delete state.pendingMoves[id]
      })
  },
  selectors: {
    selectStatus: (state) => state.status,
    selectError: (state) => state.error,
    selectAll: adapter.getSelectors().selectAll,
    selectById: (state, id: string) => state.entities[id],
  },
})
