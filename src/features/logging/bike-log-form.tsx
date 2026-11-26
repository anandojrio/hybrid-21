import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import {
  Field,
  ScaleSlider,
  SwitchRow,
  TextInput,
  Textarea,
  TimeInput,
} from '@/components/form-controls'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  bikeFormSchema,
  toBikeResult,
  type BikeFormInput,
  type BikeFormOutput,
} from '@/domain/schemas'
import type { BikeLog } from '@/domain/types'
import { numberToInput, secondsToTimeInput } from '@/lib/input-format'
import { LOG_FORM_ID } from './log-form-drawer'
import type { LogFormProps } from './log-form-types'

function defaults(log: BikeLog | undefined): BikeFormInput {
  const r = log?.result
  const zones = r?.hrZonesSec ?? []
  return {
    duration: secondsToTimeInput(r?.durationSec),
    avgHr: numberToInput(r?.avgHr),
    maxHr: numberToInput(r?.maxHr),
    zone1: secondsToTimeInput(zones[0]),
    zone2: secondsToTimeInput(zones[1]),
    zone3: secondsToTimeInput(zones[2]),
    zone4: secondsToTimeInput(zones[3]),
    zone5: secondsToTimeInput(zones[4]),
    aerobicTe: numberToInput(r?.aerobicTe),
    anaerobicTe: numberToInput(r?.anaerobicTe),
    distanceKm: numberToInput(r?.distanceKm),
    avgCadenceRpm: numberToInput(r?.avgCadenceRpm),
    avgPowerW: numberToInput(r?.avgPowerW),
    rpe: r?.rpe,
    kneePainDuring: r?.kneePainDuring,
    kneePainAfter: r?.kneePainAfter,
    note: log?.note ?? '',
    modified: log?.status === 'modified',
  }
}

const HR_FIELDS = [
  { name: 'avgHr', label: 'Avg HR' },
  { name: 'maxHr', label: 'Max HR' },
] as const

const TE_FIELDS = [
  { name: 'aerobicTe', label: 'Aerobic Training Effect', unit: '0.0–5.0' },
  { name: 'anaerobicTe', label: 'Anaerobic Training Effect', unit: '0.0–5.0' },
] as const

/** Only recorded with a speed/cadence sensor, power meter or smart trainer. */
const SENSOR_FIELDS = [
  { name: 'distanceKm', label: 'Distance', unit: 'km', mode: 'decimal' },
  { name: 'avgCadenceRpm', label: 'Avg Cadence', unit: 'rpm', mode: 'numeric' },
  { name: 'avgPowerW', label: 'Avg Power', unit: 'W', mode: 'numeric' },
] as const

const ZONES = ['zone1', 'zone2', 'zone3', 'zone4', 'zone5'] as const

const accordionTrigger = 'min-h-12 items-center text-base font-semibold hover:no-underline'

/** Garmin indoor-bike log: time required; HR, zones, Training Effect and sensors optional. */
export function BikeLogForm({ session, log, onSubmitLog, onDirtyChange }: LogFormProps<BikeLog>) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<BikeFormInput, unknown, BikeFormOutput>({
    resolver: zodResolver(bikeFormSchema),
    defaultValues: defaults(log),
    mode: 'onTouched',
  })

  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange])

  const submit = handleSubmit(async (data) => {
    await onSubmitLog({
      sessionId: session.id,
      date: session.date,
      kind: 'bike',
      status: data.modified ? 'modified' : 'completed',
      result: toBikeResult(data),
      note: data.note || undefined,
    })
  })

  const err = (name: keyof BikeFormInput) => errors[name]?.message

  const timeField = (name: 'duration' | (typeof ZONES)[number], label: string) => (
    <Field key={name} label={label} unit="hh:mm:ss" error={err(name)}>
      {({ inputId, describedBy }) => (
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <TimeInput
              id={inputId}
              ref={field.ref}
              value={field.value ?? ''}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              aria-describedby={describedBy}
              aria-invalid={!!errors[name] || undefined}
            />
          )}
        />
      )}
    </Field>
  )

  const numberField = (
    name: Exclude<keyof BikeFormInput, 'duration' | 'note' | 'modified'>,
    label: string,
    unit: string,
    mode: 'numeric' | 'decimal',
  ) => (
    <Field key={name} label={label} unit={unit} error={err(name)}>
      {({ inputId, describedBy }) => (
        <TextInput
          id={inputId}
          inputMode={mode}
          aria-describedby={describedBy}
          aria-invalid={!!errors[name] || undefined}
          {...register(name)}
        />
      )}
    </Field>
  )

  return (
    <form id={LOG_FORM_ID} onSubmit={submit} noValidate className="flex flex-col gap-6">
      <section aria-labelledby="bike-overview" className="flex flex-col gap-4">
        <h3 id="bike-overview" className="font-label text-theme-ink text-[15px] font-semibold">
          Overview
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {timeField('duration', 'Time')}
          {HR_FIELDS.map(({ name, label }) => numberField(name, label, 'bpm', 'numeric'))}
        </div>
      </section>

      <Accordion type="multiple" className="bg-surface rounded-(--radius-group) px-4">
        <AccordionItem value="zones" className="border-separator">
          <AccordionTrigger className={accordionTrigger}>
            Time in HR zones · optional
          </AccordionTrigger>
          <AccordionContent className="grid grid-cols-2 gap-3 pb-4">
            {ZONES.map((zone, i) => timeField(zone, `Time in HR Zone ${i + 1}`))}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="garmin" className="border-separator">
          <AccordionTrigger className={accordionTrigger}>
            More Garmin metrics · optional
          </AccordionTrigger>
          <AccordionContent className="flex flex-col gap-3 pb-4">
            <div className="grid grid-cols-2 gap-3">
              {TE_FIELDS.map(({ name, label, unit }) => numberField(name, label, unit, 'decimal'))}
              {SENSOR_FIELDS.map(({ name, label, unit, mode }) =>
                numberField(name, label, unit, mode),
              )}
            </div>
            <p className="text-ink-muted text-sm">
              Distance, cadence and power need a sensor or a smart trainer; leave them blank
              otherwise.
            </p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <section
        aria-labelledby="bike-feel"
        className="bg-surface flex flex-col gap-5 rounded-(--radius-group) p-4"
      >
        <h3 id="bike-feel" className="font-label text-theme-ink text-[15px] font-semibold">
          How it felt
        </h3>
        <Controller
          control={control}
          name="rpe"
          render={({ field }) => (
            <ScaleSlider
              label="Session RPE"
              min={1}
              max={10}
              value={field.value}
              onChange={field.onChange}
              minLabel="1 · very easy"
              maxLabel="10 · max"
            />
          )}
        />
        {(['kneePainDuring', 'kneePainAfter'] as const).map((name) => (
          <Controller
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <ScaleSlider
                label={name === 'kneePainDuring' ? 'Knee pain during ride' : 'Knee pain after ride'}
                min={0}
                max={10}
                value={field.value}
                onChange={field.onChange}
                minLabel="0 · none"
                maxLabel="10 · worst"
              />
            )}
          />
        ))}
      </section>

      <Field label="Notes">
        {({ inputId }) => <Textarea id={inputId} rows={3} maxLength={2000} {...register('note')} />}
      </Field>

      <Controller
        control={control}
        name="modified"
        render={({ field }) => (
          <SwitchRow
            label="Performed differently"
            description="Marks the session as modified instead of completed."
            checked={!!field.value}
            onChange={field.onChange}
          />
        )}
      />
    </form>
  )
}
