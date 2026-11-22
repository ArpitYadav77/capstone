/**
 * moodService — standalone daily mood tracking (journal optional).
 *
 * Independent of study sessions: a quick "how are you feeling right now" log
 * with an optional note, plus trends. Persistence reuses the localStorage
 * boundary ('moods' scope). Pure scoring/aggregation helpers are separated so
 * they can be unit-tested.
 */
import { makeId, storageService } from './storageService'
import type { Mood, MoodEntry } from './types'

/** Mood → positive-valence score (higher = more positive). For trend charts. */
export const MOOD_SCORE: Record<Mood, number> = {
  HAPPY: 5,
  NEUTRAL: 3,
  TIRED: 2,
  ANXIOUS: 2,
  OVERWHELMED: 1,
}

export const moodScore = (m: Mood): number => MOOD_SCORE[m]

function dayKey(ts: number): string {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export interface DailyMood {
  date: string
  score: number // average valence 1–5 (0 when no entries)
  count: number
}

/** Average mood valence per day for the given 'YYYY-MM-DD' keys. */
export function dailyMoodSeries(entries: MoodEntry[], dateKeys: string[]): DailyMood[] {
  return dateKeys.map((date) => {
    const dayEntries = entries.filter((e) => dayKey(e.createdAt) === date)
    const score = dayEntries.length
      ? Math.round((dayEntries.reduce((a, e) => a + moodScore(e.mood), 0) / dayEntries.length) * 10) / 10
      : 0
    return { date, score, count: dayEntries.length }
  })
}

/** Consecutive days (ending today or yesterday) that have at least one entry. */
export function moodStreak(entries: MoodEntry[], today: Date = new Date()): number {
  const days = new Set(entries.map((e) => dayKey(e.createdAt)))
  const cursor = new Date(today)
  if (!days.has(dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(dayKey(cursor.getTime()))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

// ── Persistence (thin) ──

function list(userId: string): MoodEntry[] {
  return storageService
    .getScoped<MoodEntry[]>(userId, 'moods', [])
    .sort((a, b) => b.createdAt - a.createdAt)
}

function loggedToday(userId: string): boolean {
  const todayKey = dayKey(Date.now())
  return list(userId).some((e) => dayKey(e.createdAt) === todayKey)
}

function add(userId: string, mood: Mood, note?: string): MoodEntry {
  const entry: MoodEntry = {
    id: makeId(),
    userId,
    createdAt: Date.now(),
    mood,
    note: note?.trim() || undefined,
  }
  storageService.setScoped(userId, 'moods', [entry, ...list(userId)])
  return entry
}

function remove(userId: string, id: string): void {
  storageService.setScoped(userId, 'moods', list(userId).filter((e) => e.id !== id))
}

export const moodService = { list, loggedToday, add, remove }
