import type { AgendaItem, GymLocker, MorningCheckIn, SessionLog } from '../../domain/types'
import { createBackup, restoreBackup, type Backup, type RestoreResult } from '../backup'
import type { HybridDatabase } from '../database'
import type {
  AgendaItemInput,
  AgendaRepository,
  BackupRepository,
  CheckInRepository,
  LockerRepository,
  MorningCheckInInput,
  PreviousExerciseResult,
  SessionLogInput,
  SessionLogRepository,
  SettingsRepository,
} from './types'

type Clock = () => Date
const systemClock: Clock = () => new Date()

export function newId(): string {
  return crypto.randomUUID()
}

const byNewest = (a: SessionLog, b: SessionLog) =>
  a.date === b.date ? (a.updatedAt < b.updatedAt ? 1 : -1) : a.date < b.date ? 1 : -1

export class DexieSessionLogRepository implements SessionLogRepository {
  private readonly db: HybridDatabase
  private readonly clock: Clock

  constructor(db: HybridDatabase, clock: Clock = systemClock) {
    this.db = db
    this.clock = clock
  }

  list(): Promise<SessionLog[]> {
    return this.db.sessionLogs.orderBy('date').toArray()
  }

  getBySession(sessionId: string): Promise<SessionLog | undefined> {
    return this.db.sessionLogs.where('sessionId').equals(sessionId).first()
  }

  save(input: SessionLogInput): Promise<SessionLog> {
    return this.db.transaction('rw', this.db.sessionLogs, async () => {
      const existing = await this.getBySession(input.sessionId)
      const now = this.clock().toISOString()
      const log = {
        ...input,
        id: existing?.id ?? newId(),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      } as SessionLog
      await this.db.sessionLogs.put(log)
      return log
    })
  }

  async delete(id: string): Promise<void> {
    await this.db.sessionLogs.delete(id)
  }

  async latestExerciseResult(
    exerciseId: string,
    options: { excludeSessionId?: string; beforeDate?: string } = {},
  ): Promise<PreviousExerciseResult | undefined> {
    const gymLogs = await this.db.sessionLogs.where('kind').equals('gym').toArray()
    gymLogs.sort(byNewest)
    for (const log of gymLogs) {
      if (log.kind !== 'gym') continue
      if (log.sessionId === options.excludeSessionId) continue
      if (options.beforeDate && log.date >= options.beforeDate) continue
      const result = log.exercises.find((e) => e.exerciseId === exerciseId)
      if (result) return { date: log.date, sessionId: log.sessionId, result }
    }
    return undefined
  }
}

export class DexieCheckInRepository implements CheckInRepository {
  private readonly db: HybridDatabase
  private readonly clock: Clock

  constructor(db: HybridDatabase, clock: Clock = systemClock) {
    this.db = db
    this.clock = clock
  }

  list(): Promise<MorningCheckIn[]> {
    return this.db.checkIns.orderBy('date').toArray()
  }

  getBySession(sessionId: string): Promise<MorningCheckIn | undefined> {
    return this.db.checkIns.where('sessionId').equals(sessionId).first()
  }

  save(input: MorningCheckInInput): Promise<MorningCheckIn> {
    return this.db.transaction('rw', this.db.checkIns, async () => {
      const existing = await this.getBySession(input.sessionId)
      const now = this.clock().toISOString()
      const record: MorningCheckIn = {
        ...input,
        id: existing?.id ?? newId(),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      }
      await this.db.checkIns.put(record)
      return record
    })
  }

  async delete(id: string): Promise<void> {
    await this.db.checkIns.delete(id)
  }
}

export class DexieLockerRepository implements LockerRepository {
  private readonly db: HybridDatabase
  private readonly clock: Clock

  constructor(db: HybridDatabase, clock: Clock = systemClock) {
    this.db = db
    this.clock = clock
  }

  list(): Promise<GymLocker[]> {
    return this.db.lockers.orderBy('date').toArray()
  }

  get(date: string): Promise<GymLocker | undefined> {
    return this.db.lockers.get(date)
  }

  async save(date: string, number: string): Promise<GymLocker> {
    const record: GymLocker = { date, number, updatedAt: this.clock().toISOString() }
    await this.db.lockers.put(record)
    return record
  }

  async clear(date: string): Promise<void> {
    await this.db.lockers.delete(date)
  }
}

export class DexieAgendaRepository implements AgendaRepository {
  private readonly db: HybridDatabase
  private readonly clock: Clock

  constructor(db: HybridDatabase, clock: Clock = systemClock) {
    this.db = db
    this.clock = clock
  }

  list(): Promise<AgendaItem[]> {
    return this.db.agenda.toArray()
  }

  async save(input: AgendaItemInput): Promise<AgendaItem> {
    const now = this.clock().toISOString()
    return this.db.transaction('rw', this.db.agenda, async () => {
      const existing = input.id ? await this.db.agenda.get(input.id) : undefined
      const record: AgendaItem = {
        ...input,
        id: existing?.id ?? newId(),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        calendarEventId: existing?.calendarEventId,
        syncState: 'pending',
      }
      await this.db.agenda.put(record)
      return record
    })
  }

  async remove(id: string): Promise<void> {
    await this.db.transaction('rw', this.db.agenda, async () => {
      const existing = await this.db.agenda.get(id)
      if (!existing) return
      // Nothing in Google yet: drop it right away; otherwise keep a tombstone for the sync.
      if (!existing.calendarEventId) return this.db.agenda.delete(id)
      await this.db.agenda.put({
        ...existing,
        deleted: true,
        syncState: 'pending',
        updatedAt: this.clock().toISOString(),
      })
    })
  }

  async markSynced(id: string, calendarEventId: string | undefined, updatedAt: string) {
    await this.db.transaction('rw', this.db.agenda, async () => {
      const current = await this.db.agenda.get(id)
      if (!current) return
      // Keep the event ID either way; stay pending if the item changed while the request ran.
      await this.db.agenda.put({
        ...current,
        calendarEventId,
        syncState: current.updatedAt === updatedAt ? 'synced' : 'pending',
      })
    })
  }

  async purge(id: string): Promise<void> {
    await this.db.agenda.delete(id)
  }
}

const LAST_BACKUP_KEY = 'lastBackupAt'
const OVERRIDES_KEY = 'calendarOverrides'

export class DexieSettingsRepository implements SettingsRepository {
  private readonly db: HybridDatabase

  constructor(db: HybridDatabase) {
    this.db = db
  }

  async getLastBackupAt(): Promise<string | undefined> {
    const entry = await this.db.meta.get(LAST_BACKUP_KEY)
    return typeof entry?.value === 'string' ? entry.value : undefined
  }

  async setLastBackupAt(at: string): Promise<void> {
    await this.db.meta.put({ key: LAST_BACKUP_KEY, value: at })
  }

  async getCalendarOverrides(): Promise<Record<string, string>> {
    const entry = await this.db.meta.get(OVERRIDES_KEY)
    return (entry?.value as Record<string, string> | undefined) ?? {}
  }

  async setCalendarOverrides(overrides: Record<string, string>): Promise<void> {
    await this.db.meta.put({ key: OVERRIDES_KEY, value: overrides })
  }
}

export class DexieBackupRepository implements BackupRepository {
  private readonly db: HybridDatabase

  constructor(db: HybridDatabase) {
    this.db = db
  }

  create(now?: Date): Promise<Backup> {
    return createBackup(this.db, now)
  }

  restore(backup: Backup): Promise<RestoreResult> {
    return restoreBackup(this.db, backup)
  }
}
