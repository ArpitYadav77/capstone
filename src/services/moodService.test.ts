import { describe, expect, it } from 'vitest'
import { dailyMoodSeries, moodScore, moodStreak } from './moodService'
import type { MoodEntry } from './types'

const mk = (over: Partial<MoodEntry>): MoodEntry => ({
  id: Math.random().toString(36),
  userId: 'u1',
  createdAt: Date.now(),
  mood: 'NEUTRAL',
  ...over,
})

describe('moodScore', () => {
  it('maps moods to a positive-valence scale', () => {
    expect(moodScore('HAPPY')).toBeGreaterThan(moodScore('NEUTRAL'))
    expect(moodScore('NEUTRAL')).toBeGreaterThan(moodScore('OVERWHELMED'))
  })
})

describe('dailyMoodSeries', () => {
  it('averages valence per day and returns 0 for empty days', () => {
    const d1 = new Date(2026, 0, 10, 10).getTime()
    const d2 = new Date(2026, 0, 11, 10).getTime()
    const rows = dailyMoodSeries(
      [mk({ createdAt: d1, mood: 'HAPPY' }), mk({ createdAt: d1, mood: 'NEUTRAL' }), mk({ createdAt: d2, mood: 'OVERWHELMED' })],
      ['2026-01-10', '2026-01-11', '2026-01-12'],
    )
    expect(rows[0]).toMatchObject({ date: '2026-01-10', score: 4, count: 2 }) // (5+3)/2
    expect(rows[1]).toMatchObject({ date: '2026-01-11', score: 1, count: 1 })
    expect(rows[2]).toMatchObject({ date: '2026-01-12', score: 0, count: 0 })
  })
})

describe('moodStreak', () => {
  it('counts consecutive days ending today', () => {
    const today = new Date(2026, 0, 12, 9)
    const day = (d: number) => new Date(2026, 0, d, 9).getTime()
    expect(moodStreak([mk({ createdAt: day(12) }), mk({ createdAt: day(11) }), mk({ createdAt: day(10) })], today)).toBe(3)
    // gap breaks the streak
    expect(moodStreak([mk({ createdAt: day(12) }), mk({ createdAt: day(10) })], today)).toBe(1)
    expect(moodStreak([], today)).toBe(0)
  })
})
