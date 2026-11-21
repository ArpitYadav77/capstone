/**
 * wellbeingService — student well-being check-ins (Module 1).
 *
 * Self-reported mood / stress captured before and after a study session. All
 * values are user-submitted (never inferred from the camera). Persistence reuses
 * the existing localStorage boundary (storageService), scoped per user.
 *
 * Pure helpers (labels, validation, aggregation) are exported separately so they
 * can be unit-tested without any storage.
 */
import { makeId, storageService } from './storageService'
import type {
  CheckIn,
  CheckInPhase,
  Mood,
  PostCheckInInput,
  PreCheckInInput,
  Scale5,
} from './types'

// ── Static reference data (pure) ──

export const MOODS: { value: Mood; label: string }[] = [
  { value: 'HAPPY', label: 'Happy / Motivated' },
  { value: 'NEUTRAL', label: 'Neutral' },
  { value: 'ANXIOUS', label: 'Anxious / Worried' },
  { value: 'OVERWHELMED', label: 'Overwhelmed' },
  { value: 'TIRED', label: 'Tired' },
]

const MOOD_VALUES = new Set<Mood>(MOODS.map((m) => m.value))

export const STRESS_LABELS: Record<Scale5, string> = {
  1: 'Very low',
  2: 'Low',
  3: 'Moderate',
  4: 'High',
  5: 'Very high',
}

export const moodLabel = (m: Mood): string => MOODS.find((x) => x.value === m)?.label ?? m

// ── Validation (pure) ──

const isScale5 = (n: unknown): n is Scale5 =>
  typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 5

/** Returns a list of human-readable errors; empty = valid. */
export function validatePreCheckIn(input: Partial<PreCheckInInput>): string[] {
  const errors: string[] = []
  if (!input.mood || !MOOD_VALUES.has(input.mood)) errors.push('Please select your mood.')
  if (!isScale5(input.stress)) errors.push('Please select a stress level from 1 to 5.')
  return errors
}

/** Returns a list of human-readable errors; empty = valid. */
export function validatePostCheckIn(input: Partial<PostCheckInInput>): string[] {
  const errors: string[] = []
  if (!input.mood || !MOOD_VALUES.has(input.mood)) errors.push('Please select your mood.')
  if (!isScale5(input.stress)) errors.push('Please select a stress level from 1 to 5.')
  if (!isScale5(input.tiredness)) errors.push('Please rate your tiredness from 1 to 5.')
  if (!isScale5(input.satisfaction)) errors.push('Please rate session satisfaction from 1 to 5.')
  return errors
}

// ── Aggregation (pure) — reused by analytics in Module 5 ──

export interface MoodCount {
  mood: Mood
  count: number
}

/** Count of each mood across the given check-ins, in display order. */
export function moodDistribution(checkins: CheckIn[]): MoodCount[] {
  return MOODS.map(({ value }) => ({
    mood: value,
    count: checkins.filter((c) => c.mood === value).length,
  }))
}

/** Mean self-reported stress (rounded to 1 dp), or null when there is no data. */
export function averageStress(checkins: CheckIn[]): number | null {
  if (checkins.length === 0) return null
  const sum = checkins.reduce((acc, c) => acc + c.stress, 0)
  return Math.round((sum / checkins.length) * 10) / 10
}

/**
 * Pre vs post stress change per session: negative = stress went down after study.
 * Only sessions that have BOTH a pre and a post check-in are included.
 */
export interface StressDelta {
  sessionId: string
  pre: number
  post: number
  delta: number
}

function dayKey(ts: number): string {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export interface DailyStress {
  date: string
  stress: number // average 1–5 for the day (0 when no check-ins)
  count: number
}

/** Average self-reported stress per day for the given 'YYYY-MM-DD' keys. */
export function dailyAverageStress(checkins: CheckIn[], dateKeys: string[]): DailyStress[] {
  return dateKeys.map((date) => {
    const dayC = checkins.filter((c) => dayKey(c.createdAt) === date)
    const stress = dayC.length
      ? Math.round((dayC.reduce((a, c) => a + c.stress, 0) / dayC.length) * 10) / 10
      : 0
    return { date, stress, count: dayC.length }
  })
}

export function stressDeltas(checkins: CheckIn[]): StressDelta[] {
  const bySession = new Map<string, { pre?: number; post?: number }>()
  for (const c of checkins) {
    if (!c.sessionId) continue
    const entry = bySession.get(c.sessionId) ?? {}
    if (c.phase === 'PRE') entry.pre = c.stress
    else entry.post = c.stress
    bySession.set(c.sessionId, entry)
  }
  const out: StressDelta[] = []
  for (const [sessionId, { pre, post }] of bySession) {
    if (pre === undefined || post === undefined) continue
    out.push({ sessionId, pre, post, delta: post - pre })
  }
  return out
}

// ── Persistence wrappers (thin) ──

function list(userId: string): CheckIn[] {
  return storageService
    .getScoped<CheckIn[]>(userId, 'checkins', [])
    .sort((a, b) => b.createdAt - a.createdAt)
}

function latest(userId: string, phase?: CheckInPhase): CheckIn | null {
  const all = list(userId)
  const filtered = phase ? all.filter((c) => c.phase === phase) : all
  return filtered[0] ?? null
}

function save(userId: string, checkin: CheckIn): void {
  storageService.setScoped(userId, 'checkins', [checkin, ...list(userId)])
}

function addPre(userId: string, input: PreCheckInInput): CheckIn {
  const errors = validatePreCheckIn(input)
  if (errors.length) throw new Error(errors[0])
  const checkin: CheckIn = {
    id: makeId(),
    userId,
    createdAt: Date.now(),
    phase: 'PRE',
    mood: input.mood,
    stress: input.stress,
    subject: input.subject?.trim() || undefined,
    exam: input.exam?.trim() || undefined,
    objective: input.objective?.trim() || undefined,
  }
  save(userId, checkin)
  return checkin
}

function addPost(userId: string, input: PostCheckInInput): CheckIn {
  const errors = validatePostCheckIn(input)
  if (errors.length) throw new Error(errors[0])
  const checkin: CheckIn = {
    id: makeId(),
    userId,
    createdAt: Date.now(),
    phase: 'POST',
    mood: input.mood,
    stress: input.stress,
    tiredness: input.tiredness,
    satisfaction: input.satisfaction,
    sessionId: input.sessionId,
  }
  save(userId, checkin)
  return checkin
}

export const wellbeingService = {
  list,
  latest,
  addPre,
  addPost,
}
