import { History } from 'lucide-react'
import { useState } from 'react'
import { useLogs } from '@/app/logs-store'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Field, Segmented, TextInput } from '@/components/form-controls'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { agendaTimeSchema } from '@/domain/schemas'
import type { AgendaItem, AgendaKind, IsoDate } from '@/domain/types'
import { isIsoDate } from '@/lib/dates'
import { AGENDA_META } from './agenda-meta'

/** What the editor opens with: an existing item, or the kind/date of a new one. */
export type AgendaDraft = AgendaItem | { kind?: AgendaKind; date?: IsoDate }

interface AgendaEditorProps {
  draft: AgendaDraft | null
  onClose: () => void
  /** Kinds offered when creating (Notes offers reminders only). */
  kinds?: readonly AgendaKind[]
}

const FORM_ID = 'agenda-form'
const ALL_KINDS: readonly AgendaKind[] = ['physio', 'game', 'reminder']

export function AgendaEditor({ draft, onClose, kinds = ALL_KINDS }: AgendaEditorProps) {
  return (
    // Full-height sheet like the logging drawer: vaul's input repositioning made the sheet jump
    // and hid the field under the iPhone keyboard.
    <Drawer
      open={draft !== null}
      onOpenChange={(open) => !open && onClose()}
      repositionInputs={false}
    >
      <DrawerContent className="bg-page mx-auto h-[calc(100dvh-env(safe-area-inset-top)-12px)] max-h-none max-w-(--app-max-width) rounded-t-[28px] border-none">
        {draft ? <EditorBody draft={draft} onClose={onClose} kinds={kinds} /> : null}
      </DrawerContent>
    </Drawer>
  )
}

function EditorBody({
  draft,
  onClose,
  kinds,
}: Required<Omit<AgendaEditorProps, 'draft'>> & { draft: AgendaDraft }) {
  const { saveAgenda, removeAgenda, agenda } = useLogs()
  const existing = 'id' in draft ? draft : undefined
  const [kind, setKind] = useState<AgendaKind>(draft.kind ?? kinds[0]!)
  const [date, setDate] = useState(draft.date ?? '')
  const [time, setTime] = useState(existing?.time ?? '')
  const [duration, setDuration] = useState(
    existing?.durationMin ?? AGENDA_META[kind].defaultDuration,
  )
  const [title, setTitle] = useState(existing?.title ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const meta = AGENDA_META[kind]
  const Icon = meta.icon
  const reminder = kind === 'reminder'

  // The last physio or game of the same kind, offered as a one-tap time and length.
  const last = existing
    ? undefined
    : agenda
        .filter((a) => a.kind === kind && a.kind !== 'reminder' && a.time)
        .sort(
          (a, b) =>
            (b.date ?? '').localeCompare(a.date ?? '') || b.updatedAt.localeCompare(a.updatedAt),
        )[0]
  const lastLabel = last?.time
    ? `${last.time} · ${formatHours(last.durationMin ?? meta.defaultDuration ?? 60)}`
    : undefined

  const changeKind = (next: AgendaKind) => {
    setKind(next)
    setDuration(AGENDA_META[next].defaultDuration)
    setErrors({})
  }

  async function save() {
    const next: Record<string, string> = {}
    if (!reminder && !isIsoDate(date)) next.date = 'Pick a date.'
    if (date && !isIsoDate(date)) next.date = 'Pick a valid date.'
    if (!reminder && !time) next.time = 'Pick a time.'
    if (time && !agendaTimeSchema.safeParse(time).success) next.time = 'Use HH:MM.'
    if (reminder && !title.trim()) next.title = 'Write what to remember.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await saveAgenda({
        id: existing?.id,
        kind,
        date: date || undefined,
        time: time || undefined,
        durationMin: reminder ? undefined : duration,
        title: title.trim(),
        done: existing?.done,
      })
      onClose()
    } catch {
      setErrors({ form: 'Could not save to this device. Try again.' })
      setSaving(false)
    }
  }

  async function remove() {
    if (!existing) return
    try {
      await removeAgenda(existing.id)
      onClose()
    } catch {
      setErrors({ form: 'Could not save to this device. Try again.' })
    }
  }

  return (
    <>
      <DrawerHeader
        className="mx-4 mt-3 mb-2 flex-row items-start justify-between gap-2 rounded-3xl p-4 text-left"
        style={meta.style}
      >
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide">
            <Icon aria-hidden className="size-4" strokeWidth={2.25} />
            {meta.slug}
          </p>
          <DrawerTitle className="font-display text-[34px] leading-[0.9] font-normal tracking-[0.01em] text-current uppercase">
            {existing ? `Edit ${meta.label}` : `Add ${meta.label}`}
          </DrawerTitle>
          <DrawerDescription className="text-current opacity-85">
            {reminder
              ? 'Reminders with a date go to Google Calendar.'
              : 'Goes to Google Calendar with a notification.'}
          </DrawerDescription>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-mr-2 text-current hover:bg-black/10"
          onClick={onClose}
        >
          Cancel
        </Button>
      </DrawerHeader>
      <form
        id={FORM_ID}
        className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pt-1 pb-6"
        data-vaul-no-drag
        onFocus={(e) => {
          // Keeps the focused field in view above the keyboard. Scrolls only the form:
          // scrollIntoView would also scroll the page behind the sheet on iOS.
          const form = e.currentTarget
          const field = e.target
          if (!(field instanceof HTMLInputElement)) return
          setTimeout(() => {
            const top = field.offsetTop - form.offsetTop - 24
            if (top > form.scrollTop) form.scrollTo({ top, behavior: 'smooth' })
          }, 300)
        }}
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        {!existing && kinds.length > 1 ? (
          <Segmented
            label="Type"
            value={kind}
            options={kinds.map((k) => ({ value: k, label: AGENDA_META[k].label }))}
            onChange={changeKind}
          />
        ) : null}
        {reminder ? (
          <Field label="Reminder" error={errors.title}>
            {({ inputId, describedBy }) => (
              <TextInput
                id={inputId}
                aria-describedby={describedBy}
                aria-invalid={!!errors.title || undefined}
                autoComplete="off"
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            )}
          </Field>
        ) : null}
        {last && lastLabel && !(time === last.time && duration === last.durationMin) ? (
          <button
            type="button"
            onClick={() => {
              setTime(last.time!)
              if (last.durationMin) setDuration(last.durationMin)
              setErrors({})
            }}
            className="press border-navy text-navy flex min-h-11 items-center gap-2 self-start rounded-full border-2 px-4 text-[15px] font-semibold"
          >
            <History aria-hidden className="size-4" strokeWidth={2.5} />
            Same as last time · {lastLabel}
          </button>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" unit={reminder ? 'optional' : undefined} error={errors.date}>
            {({ inputId, describedBy }) => (
              <TextInput
                id={inputId}
                type="date"
                aria-describedby={describedBy}
                aria-invalid={!!errors.date || undefined}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            )}
          </Field>
          <Field label="Time" unit={reminder ? 'optional' : undefined} error={errors.time}>
            {({ inputId, describedBy }) => (
              <TextInput
                id={inputId}
                type="time"
                aria-describedby={describedBy}
                aria-invalid={!!errors.time || undefined}
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            )}
          </Field>
        </div>
        {meta.durations ? (
          <Segmented
            label="Duration"
            value={String(duration)}
            options={meta.durations.map((m) => ({
              value: String(m),
              label: formatHours(m),
            }))}
            onChange={(v) => setDuration(Number(v))}
          />
        ) : null}
        {!reminder ? (
          <Field label="Note" unit="optional">
            {({ inputId }) => (
              <TextInput
                id={inputId}
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            )}
          </Field>
        ) : null}
        {errors.form ? (
          <p role="alert" className="text-danger text-sm font-medium">
            {errors.form}
          </p>
        ) : null}
        {existing ? (
          <ConfirmDialog
            trigger={
              <Button type="button" variant="outline" className="w-full">
                Delete
              </Button>
            }
            title={`Delete this ${meta.label.toLowerCase()}?`}
            description="It is also removed from Google Calendar."
            confirmLabel="Delete"
            destructive
            onConfirm={remove}
          />
        ) : null}
      </form>
      <div className="border-separator bg-page border-t px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <Button type="submit" form={FORM_ID} className="w-full" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </>
  )
}

/** `1½ h`, `3 h`: the duration labels used in the editor. */
function formatHours(minutes: number) {
  return minutes % 60 ? `${Math.floor(minutes / 60)}½ h` : `${minutes / 60} h`
}
