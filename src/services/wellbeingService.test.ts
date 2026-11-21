import { describe, expect, it } from 'vitest'
import {
  averageStress,
  dailyAverageStress,
  moodDistribution,
  stressDeltas,
  validatePostCheckIn,
  validatePreCheckIn,
} from './wellbeingService'
import type { CheckIn } from './types'

const mk = (over: Partial<CheckIn>): CheckIn => ({
  id: Math.random().toString(36),
  userId: 'u1',
  createdAt: Date.now(),
  phase: 'PRE',
  mood: 'NEUTRAL',
  stress: 3,
  ...over,
})

describe('validatePreCheckIn', () => {
  it('accepts a valid pre check-in', () => {
    expect(validatePreCheckIn({ mood: 'HAPPY', stress: 2 })).toEqual([])
  })
  it('rejects a missing mood', () => {
    expect(validatePreCheckIn({ stress: 2 }).length).toBe(1)
  })
  it('rejects an out-of-range stress value', () => {
    // 0 and 6 are invalid; 3.5 is non-integer.
    expect(validatePreCheckIn({ mood: 'HAPPY', stress: 0 as never }).length).toBe(1)
    expect(validatePreCheckIn({ mood: 'HAPPY', stress: 6 as never }).length).toBe(1)
    expect(validatePreCheckIn({ mood: 'HAPPY', stress: 3.5 as never }).length).toBe(1)
  })
})

describe('validatePostCheckIn', () => {
  it('requires mood, stress, tiredness and satisfaction', () => {
    expect(validatePostCheckIn({ mood: 'TIRED', stress: 4, tiredness: 4, satisfaction: 3 })).toEqual([])
    expect(validatePostCheckIn({ mood: 'TIRED', stress: 4 }).length).toBe(2)
  })
})

describe('moodDistribution', () => {
  it('counts each mood and returns all five buckets', () => {
    const dist = moodDistribution([mk({ mood: 'HAPPY' }), mk({ mood: 'HAPPY' }), mk({ mood: 'TIRED' })])
    expect(dist.length).toBe(5)
    expect(dist.find((d) => d.mood === 'HAPPY')?.count).toBe(2)
    expect(dist.find((d) => d.mood === 'TIRED')?.count).toBe(1)
    expect(dist.find((d) => d.mood === 'ANXIOUS')?.count).toBe(0)
  })
})

describe('averageStress', () => {
  it('returns null with no data', () => {
    expect(averageStress([])).toBeNull()
  })
  it('averages and rounds to 1dp', () => {
    expect(averageStress([mk({ stress: 2 }), mk({ stress: 5 }), mk({ stress: 4 })])).toBe(3.7)
  })
})

describe('dailyAverageStress', () => {
  it('averages stress per day and reports 0/empty days', () => {
    const d1 = new Date(2026, 0, 10, 12).getTime()
    const d2 = new Date(2026, 0, 11, 9).getTime()
    const rows = dailyAverageStress(
      [mk({ createdAt: d1, stress: 2 }), mk({ createdAt: d1, stress: 4 }), mk({ createdAt: d2, stress: 5 })],
      ['2026-01-10', '2026-01-11', '2026-01-12'],
    )
    expect(rows[0]).toMatchObject({ date: '2026-01-10', stress: 3, count: 2 })
    expect(rows[1]).toMatchObject({ date: '2026-01-11', stress: 5, count: 1 })
    expect(rows[2]).toMatchObject({ date: '2026-01-12', stress: 0, count: 0 })
  })
})

describe('stressDeltas', () => {
  it('pairs pre/post by session and computes the change', () => {
    const deltas = stressDeltas([
      mk({ phase: 'PRE', stress: 4, sessionId: 's1' }),
      mk({ phase: 'POST', stress: 2, sessionId: 's1' }),
      mk({ phase: 'PRE', stress: 3, sessionId: 's2' }), // no post → excluded
    ])
    expect(deltas.length).toBe(1)
    expect(deltas[0]).toMatchObject({ sessionId: 's1', pre: 4, post: 2, delta: -2 })
  })
})
