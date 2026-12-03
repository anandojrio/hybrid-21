import { CalendarCheck } from 'lucide-react'
import { useState } from 'react'
import { Field, TextInput } from '@/components/form-controls'
import { ListGroup, ListRow } from '@/components/list-group'
import { calendarRequest, CalendarSyncError, getSyncKey, setSyncKey } from '@/lib/calendar-api'

type Status = { kind: 'idle' | 'testing' | 'ok' } | { kind: 'error'; message: string }

/** Sync key for /api/calendar: pasted once per device, tested against Google right away. */
export function CalendarSyncSettings() {
  const [key, setKey] = useState(getSyncKey)
  const [status, setStatus] = useState<Status>({ kind: getSyncKey() ? 'ok' : 'idle' })

  async function saveAndTest() {
    setSyncKey(key)
    if (!key.trim()) return setStatus({ kind: 'idle' })
    setStatus({ kind: 'testing' })
    try {
      await calendarRequest({ op: 'ping' })
      setStatus({ kind: 'ok' })
    } catch (error) {
      setStatus({
        kind: 'error',
        message: error instanceof CalendarSyncError ? error.message : 'Something went wrong.',
      })
    }
  }

  return (
    <ListGroup
      title="Google Calendar"
      footer="Physio, games and reminders go to the Hybrid21 calendar. The key stays on this phone."
    >
      <div className="px-3.5 py-3">
        <Field
          label="Sync key"
          error={status.kind === 'error' ? status.message : undefined}
          hint={status.kind === 'ok' ? 'Connected to Hybrid21.' : undefined}
        >
          {({ inputId, describedBy }) => (
            <TextInput
              id={inputId}
              aria-describedby={describedBy}
              type="password"
              spellCheck={false}
              autoCapitalize="none"
              value={key}
              onChange={(e) => {
                setKey(e.target.value)
                if (status.kind !== 'testing') setStatus({ kind: 'idle' })
              }}
            />
          )}
        </Field>
      </div>
      <ListRow
        leading={<CalendarCheck aria-hidden className="text-theme-ink size-5" />}
        title={status.kind === 'testing' ? 'Testing…' : 'Save and test'}
        onClick={status.kind === 'testing' ? undefined : () => void saveAndTest()}
      />
    </ListGroup>
  )
}
