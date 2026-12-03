import type { Backup, RestoreResult } from '../backup'
import type {
  ExerciseResult,
  AgendaItem,
  GymLocker,
  IsoDate,
  IsoDateTime,
  MorningCheckIn,
  SessionLog,
} from '../../domain/types'

/** A log as the UI submits it; the repository assigns id and timestamps. */
export type SessionLogInput = SessionLog extends infer L
  ? L extends SessionLog
    ? Omit<L, 'id' | 'createdAt' | 'updatedAt'>
    : never
  : never

export type MorningCheckInInput = Omit<MorningCheckIn, 'id' | 'createdAt' | 'updatedAt'>

export interface PreviousExerciseResult {
  date: IsoDate
  sessionId: string
  result: ExerciseResult
}

/**
 * Storage contract for session logs. Feature UI depends only on these interfaces,
 * so a cloud implementation can replace Dexie later.
 */
export interface SessionLogRepository {
  list(): Promise<SessionLog[]>
  getBySession(sessionId: string): Promise<SessionLog | undefined>
  /**
   * Creates or replaces the single log for `input.sessionId`. Editing keeps the original
   * `id` and `createdAt` and refreshes `updatedAt`.
   */
  save(input: SessionLogInput): Promise<SessionLog>
  /** Deleting a log reverts the planned session to `planned`. */
  delete(id: string): Promise<void>
  /** Latest logged result for an exercise, optionally excluding one session (the one being logged). */
  latestExerciseResult(
    exerciseId: string,
    options?: { excludeSessionId?: string; beforeDate?: IsoDate },
  ): Promise<PreviousExerciseResult | undefined>
}

export interface CheckInRepository {
  list(): Promise<MorningCheckIn[]>
  getBySession(sessionId: string): Promise<MorningCheckIn | undefined>
  save(input: MorningCheckInInput): Promise<MorningCheckIn>
  delete(id: string): Promise<void>
}

/** Physio appointments, games and reminders. Deletes leave a tombstone until synced. */
export interface AgendaRepository {
  /** Every item, tombstones included (the calendar sync needs them). */
  list(): Promise<AgendaItem[]>
  save(item: AgendaItemInput): Promise<AgendaItem>
  remove(id: string): Promise<void>
  /** Sync bookkeeping only; never bumps `updatedAt`. */
  markSynced(id: string, calendarEventId: string | undefined, updatedAt: IsoDateTime): Promise<void>
  purge(id: string): Promise<void>
}

export type AgendaItemInput = Omit<
  AgendaItem,
  'id' | 'createdAt' | 'updatedAt' | 'syncState' | 'calendarEventId' | 'deleted'
> & { id?: string }

/** One gym locker number per date. */
export interface LockerRepository {
  list(): Promise<GymLocker[]>
  get(date: IsoDate): Promise<GymLocker | undefined>
  save(date: IsoDate, number: string): Promise<GymLocker>
  clear(date: IsoDate): Promise<void>
}

export interface SettingsRepository {
  getLastBackupAt(): Promise<IsoDateTime | undefined>
  setLastBackupAt(at: IsoDateTime): Promise<void>
  /** Plan-event titles currently changed in Google Calendar by games (event key → title). */
  getCalendarOverrides(): Promise<Record<string, string>>
  setCalendarOverrides(overrides: Record<string, string>): Promise<void>
}

/** Full-data backup and merge-restore; the file format lives in `db/backup.ts`. */
export interface BackupRepository {
  create(now?: Date): Promise<Backup>
  restore(backup: Backup): Promise<RestoreResult>
}
