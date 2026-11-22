import { describe, expect, it } from 'vitest'
import { MAX_SCORE, allAnswered, bandFor, scoreCheck } from './wellbeingCheckService'

describe('scoreCheck', () => {
  it('reverse-scores the positive item (connected)', () => {
    // all zero concern, but "connected = Not at all" (0) adds 3 via reverse.
    expect(scoreCheck({ low: 0, anxious: 0, enjoy: 0, sleep: 0, overwhelmed: 0, connected: 0 })).toBe(3)
    // fully connected (3) → reverse 0, everything else 0 → total 0 (best).
    expect(scoreCheck({ low: 0, anxious: 0, enjoy: 0, sleep: 0, overwhelmed: 0, connected: 3 })).toBe(0)
  })
  it('reaches the maximum when every concern is highest', () => {
    expect(scoreCheck({ low: 3, anxious: 3, enjoy: 3, sleep: 3, overwhelmed: 3, connected: 0 })).toBe(MAX_SCORE)
  })
})

describe('allAnswered', () => {
  it('requires every question answered', () => {
    expect(allAnswered({ low: 0 })).toBe(false)
    expect(allAnswered({ low: 0, anxious: 0, enjoy: 0, sleep: 0, overwhelmed: 0, connected: 0 })).toBe(true)
  })
})

describe('bandFor', () => {
  it('returns supportive, non-diagnostic bands across the range', () => {
    expect(bandFor(0).key).toBe('ok')
    expect(bandFor(Math.round(MAX_SCORE * 0.5)).key).toBe('strain')
    expect(bandFor(MAX_SCORE).key).toBe('tough')
    // never uses clinical labels
    const all = [bandFor(0), bandFor(9), bandFor(18)]
    for (const b of all) {
      expect(b.title.toLowerCase()).not.toMatch(/depress|anxiety disorder|diagnos/)
    }
  })
})
