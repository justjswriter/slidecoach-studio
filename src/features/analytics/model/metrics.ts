import { remarkLabels, remarkTypes, type Rehearsal, type TalkInput, type TaskInput } from './types'

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const average = (values: number[]) => (values.length === 0 ? null : sum(values) / values.length)

export const countRemarks = (rehearsal: Rehearsal) => sum(Object.values(rehearsal.remarks))

export function summarize(rehearsals: Rehearsal[], tasks: TaskInput[], today: string) {
  return {
    rehearsals: rehearsals.length,
    remarksPerRehearsal: average(rehearsals.map(countRemarks)),
    wordsPerMinute: average(rehearsals.map((item) => item.wordsPerMinute)),
    overdueTasks: tasks.filter((task) => task.status !== 'done' && task.dueDate < today).length,
  }
}

export function remarksByType(rehearsals: Rehearsal[]) {
  return remarkTypes
    .map((type) => ({
      label: remarkLabels[type],
      value: sum(rehearsals.map((item) => item.remarks[type])),
    }))
    .sort((a, b) => b.value - a.value)
}

export function readinessByTalk(talks: TalkInput[], tasks: TaskInput[]) {
  return talks.map((talk) => {
    const own = tasks.filter((task) => task.talkId === talk.id)
    return { label: talk.title, value: own.filter((task) => task.status === 'done').length, total: own.length }
  })
}
