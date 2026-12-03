import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { useStaggerIn } from '@/lib/motion'
import { useLogs } from '@/app/logs-store'
import { ListGroup } from '@/components/list-group'
import { ScreenHeader } from '@/components/screen-header'
import type { AgendaItem } from '@/domain/types'
import { useToday } from '@/hooks/use-today'
import { formatIsoDate } from '@/lib/dates'
import { AgendaEditor, type AgendaDraft } from './agenda-editor'
import { byTime, groupReminders } from './agenda-meta'
import { AgendaRow } from './agenda-row'

const REMINDER_ONLY = ['reminder'] as const

/** Reminders for life and work: open ones by due date, done ones last. */
export default function NotesScreen() {
  const today = useToday()
  const { agenda, saveAgenda } = useLogs()
  const [draft, setDraft] = useState<AgendaDraft | null>(null)
  const [error, setError] = useState('')
  const contentRef = useRef<HTMLDivElement>(null)
  useStaggerIn(contentRef, 'notes')
  const [settling, setSettling] = useState<ReadonlySet<string>>(new Set())
  const groups = groupReminders(agenda, today, settling)

  async function toggle(item: AgendaItem) {
    setError('')
    try {
      if (!item.done) setSettling((s) => new Set(s).add(item.id))
      await saveAgenda({ ...item, done: !item.done })
      // Moves to Done once the check animation has played.
      setTimeout(() => {
        setSettling((s) => {
          const next = new Set(s)
          next.delete(item.id)
          return next
        })
      }, 1200)
    } catch {
      setError('Could not save to this device. Try again.')
    }
  }

  return (
    <>
      <ScreenHeader title="Notes" variant="pushed" subtitle={formatIsoDate(today, 'EEEE d MMM')} />
      <div ref={contentRef} className="contents">
        <ListGroup>
          <button
            type="button"
            onClick={() => setDraft({ kind: 'reminder' })}
            className="press text-navy flex min-h-11 w-full items-center gap-2.5 px-3.5 py-[11px] text-[15px] font-semibold"
          >
            <Plus aria-hidden className="size-5" strokeWidth={2.5} />
            Add reminder
          </button>
        </ListGroup>
        {error ? (
          <p role="alert" className="text-danger px-1 text-sm font-medium">
            {error}
          </p>
        ) : null}
        {groups.length === 0 ? (
          <p className="text-ink-muted px-1 text-[15px]">
            Nothing to remember yet. Reminders with a date also go to Google Calendar.
          </p>
        ) : (
          groups.map((group) => (
            <ListGroup key={group.title} title={group.title}>
              {group.items.sort(byTime).map((item) => (
                <AgendaRow
                  key={item.id}
                  item={item}
                  showDate={group.title !== 'Today'}
                  onEdit={setDraft}
                  onToggle={toggle}
                />
              ))}
            </ListGroup>
          ))
        )}
      </div>
      <AgendaEditor draft={draft} onClose={() => setDraft(null)} kinds={REMINDER_ONLY} />
    </>
  )
}
