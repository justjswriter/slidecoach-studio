import { JournalContainer, MeasuredArea, RenderMeter } from '@/features/journal'

/** Профилировщик оборачивает весь журнал: так в замер попадает и пересчёт данных внутри контейнера. */
export function JournalPage() {
  return (
    <>
      <MeasuredArea>
        <JournalContainer />
      </MeasuredArea>
      <RenderMeter />
    </>
  )
}
