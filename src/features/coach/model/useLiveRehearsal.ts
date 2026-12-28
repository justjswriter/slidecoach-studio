import { useEffect, useState, useSyncExternalStore } from 'react'
import { LiveRehearsal } from './liveRehearsal'

/** Одна живая репетиция на всё время, пока открыта страница. */
export function useLiveRehearsal(sessionId: string, slideCount: number) {
  const [rehearsal] = useState(() => new LiveRehearsal(sessionId, slideCount))
  useEffect(() => () => rehearsal.dispose(), [rehearsal])
  const state = useSyncExternalStore(rehearsal.subscribe, rehearsal.getSnapshot)
  return { state, rehearsal }
}
