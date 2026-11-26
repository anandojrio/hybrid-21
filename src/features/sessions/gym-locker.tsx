import { ChevronRight, LockKeyhole } from 'lucide-react'
import { useId, useState } from 'react'
import { useLogs } from '@/app/logs-store'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/animate-ui/components/radix/popover'
import { TextInput } from '@/components/form-controls'
import { ListGroup } from '@/components/list-group'
import { Button } from '@/components/ui/button'
import { lockerNumberSchema } from '@/domain/schemas'
import type { IsoDate } from '@/domain/types'

/** Gym locker in its own white group (session detail screen). */
export function GymLocker({ date }: { date: IsoDate }) {
  return (
    <ListGroup>
      <GymLockerRow date={date} />
    </ListGroup>
  )
}

/** Gym locker row for `date`: opens a small numeric popover (Animate UI). */
export function GymLockerRow({ date }: { date: IsoDate }) {
  const { lockers, saveLocker, clearLocker } = useLogs()
  const current = lockers.find((l) => l.date === date)
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | undefined>()
  const inputId = useId()
  const errorId = useId()

  const save = async () => {
    const parsed = lockerNumberSchema.safeParse(value)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      return
    }
    try {
      await saveLocker(date, parsed.data)
      setOpen(false)
    } catch {
      setError('Could not save to this device. Try again.')
    }
  }

  const clear = async () => {
    try {
      await clearLocker(date)
      setOpen(false)
    } catch {
      setError('Could not save to this device. Try again.')
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setValue(current?.number ?? '')
          setError(undefined)
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={current ? `Gym locker ${current.number}, edit` : 'Gym locker, add number'}
          className="active:bg-surface-2 flex min-h-11 w-full items-center gap-2.5 px-3.5 py-[11px] text-[15px] transition-colors"
        >
          <LockKeyhole aria-hidden className="size-5 shrink-0" strokeWidth={2} />
          <span className="flex-1 text-left">Gym locker</span>
          {current ? (
            <b className="font-numeral text-[26px] leading-none" aria-hidden>
              {current.number}
            </b>
          ) : (
            <span className="text-ink-muted">Add number</span>
          )}
          <ChevronRight aria-hidden className="text-ink-muted size-5 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="bottom" className="flex flex-col gap-3">
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            void save()
          }}
        >
          <label htmlFor={inputId} className="text-ink text-[15px] font-medium">
            Locker number
          </label>
          <TextInput
            id={inputId}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 4))}
            aria-invalid={!!error || undefined}
            aria-describedby={error ? errorId : undefined}
          />
          {error ? (
            <p id={errorId} role="alert" className="text-danger text-sm font-medium">
              {error}
            </p>
          ) : null}
          <Button type="submit">Save</Button>
          {current ? (
            <Button type="button" variant="outline" onClick={() => void clear()}>
              Clear
            </Button>
          ) : null}
        </form>
      </PopoverContent>
    </Popover>
  )
}
