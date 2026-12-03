import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useLogs } from '@/app/logs-store'
import { ListGroup } from '@/components/list-group'
import type { IsoDate } from '@/domain/types'
import { AgendaEditor, type AgendaDraft } from './agenda-editor'
import { dayAgenda } from './agenda-meta'
import { AgendaRow } from './agenda-row'

interface DayAgendaProps {
  date: IsoDate
  title?: string
  /** Opens the editor elsewhere (inside a drawer, where a second drawer would stack). */
  onOpen?: (draft: AgendaDraft) => void
}

/** Physio and games of one day, plus "Add" (physio · game · reminder). */
export function DayAgenda({ date, title, onOpen }: DayAgendaProps) {
  const { agenda } = useLogs()
  const [draft, setDraft] = useState<AgendaDraft | null>(null)
  const open = onOpen ?? setDraft
  const items = dayAgenda(agenda, date)

  return (
    <>
      <ListGroup title={title}>
        {items.map((item) => (
          <AgendaRow key={item.id} item={item} onEdit={open} />
        ))}
        <button
          type="button"
          onClick={() => open({ date })}
          className="press text-navy flex min-h-11 w-full items-center gap-2.5 px-3.5 py-[11px] text-[15px] font-semibold"
        >
          <Plus aria-hidden className="size-5" strokeWidth={2.5} />
          Add physio, game or reminder
        </button>
      </ListGroup>
      {onOpen ? null : <AgendaEditor draft={draft} onClose={() => setDraft(null)} />}
    </>
  )
}
