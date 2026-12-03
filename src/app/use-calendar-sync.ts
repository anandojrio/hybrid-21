import { useEffect, useRef } from 'react'
import { useLogs } from '@/app/logs-store'
import { useRepositories } from '@/app/storage-provider'
import { useOnlineStatus } from '@/hooks/use-online-status'
import { syncCalendar } from '@/lib/calendar-sync'

/**
 * Keeps Google Calendar in step with the agenda: runs after every agenda change, when the
 * phone comes back online and when the app returns to the foreground. One run at a time.
 */
export function useCalendarSync() {
  const repositories = useRepositories()
  const { agenda, agendaPending, loaded, reloadAgenda } = useLogs()
  const online = useOnlineStatus()
  const running = useRef<Promise<void> | null>(null)
  const again = useRef(false)
  // Game dates drive plan-event titles even when no item is pending (e.g. after a restore).
  const games = agenda
    .filter((a) => a.kind === 'game')
    .map((a) => a.date)
    .sort()
    .join()

  useEffect(() => {
    if (!loaded || !online) return
    const run = () => {
      if (running.current) {
        again.current = true
        return
      }
      running.current = (async () => {
        do {
          again.current = false
          await syncCalendar({
            agenda: repositories.agenda,
            settings: repositories.settings,
          }).catch(() => false)
          await reloadAgenda()
        } while (again.current)
      })().finally(() => {
        running.current = null
      })
    }
    run()
    const onVisible = () => document.visibilityState === 'visible' && run()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [loaded, online, agendaPending, games, repositories, reloadAgenda])
}
