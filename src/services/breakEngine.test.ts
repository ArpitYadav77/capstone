import { describe, expect, it } from 'vitest'
import { DEFAULT_BREAK_CONFIG, evaluateBreak, type EngineSample } from './breakEngine'

/** Build `n` samples at 1s spacing with constant or ramped values. */
function series(opts: {
  n: number
  attention: number | ((i: number, n: number) => number)
  fatigue: number | ((i: number, n: number) => number)
}): EngineSample[] {
  const val = (v: number | ((i: number, n: number) => number), i: number) =>
    typeof v === 'function' ? v(i, opts.n) : v
  return Array.from({ length: opts.n }, (_, i) => ({
    t: i,
    attention: val(opts.attention, i),
    fatigue: val(opts.fatigue, i),
  }))
}

const base = { elapsedSec: 60, cameraActive: true as const }

describe('evaluateBreak — noise & data guards', () => {
  it('returns null with too few samples (one noisy frame never fires)', () => {
    const samples = [{ t: 0, attention: 20, fatigue: 95 }]
    expect(evaluateBreak({ ...base, samples })).toBeNull()
  })

  it('suppresses CV rules when the camera is unavailable', () => {
    const samples = series({ n: 40, attention: 40, fatigue: 80 }) // would otherwise fire
    expect(evaluateBreak({ ...base, samples, cameraActive: false })).toBeNull()
  })
})

describe('evaluateBreak — rules', () => {
  it('fires SUSTAINED_FATIGUE when fatigue stays high', () => {
    const samples = series({ n: 40, attention: 50, fatigue: 70 })
    const rec = evaluateBreak({ ...base, samples })
    expect(rec?.type).toBe('SUSTAINED_FATIGUE')
    expect(rec?.sendBreakToDevice).toBe(true)
    expect(rec?.reason).toMatch(/fatigue/i)
  })

  it('fires RISING_FATIGUE (end) when fatigue climbs sharply', () => {
    const samples = series({
      n: 60,
      attention: 50,
      fatigue: (i, n) => Math.round(30 + (i / (n - 1)) * 50), // 30 → 80
    })
    const rec = evaluateBreak({ ...base, samples })
    expect(rec?.type).toBe('RISING_FATIGUE')
    expect(rec?.severity).toBe('end')
  })

  it('fires ATTENTION_DECLINE when attention trends down and is low', () => {
    const samples = series({
      n: 60,
      attention: (i, n) => Math.round(80 - (i / (n - 1)) * 45), // 80 → 35
      fatigue: 20,
    })
    const rec = evaluateBreak({ ...base, samples })
    expect(rec?.type).toBe('ATTENTION_DECLINE')
    expect(rec?.severity).toBe('suggest')
  })

  it('fires PROLONGED_SESSION based on elapsed time', () => {
    const samples = series({ n: 20, attention: 85, fatigue: 10 })
    const rec = evaluateBreak({ ...base, samples, elapsedSec: 41 * 60 })
    expect(rec?.type).toBe('PROLONGED_SESSION')
  })

  it('fires HIGH_STRESS from self-report, distinct from camera fatigue', () => {
    const samples = series({ n: 20, attention: 85, fatigue: 10 })
    const rec = evaluateBreak({ ...base, samples, perceivedStress: 5 })
    expect(rec?.type).toBe('HIGH_STRESS')
    expect(rec?.sendBreakToDevice).toBe(false)
  })

  it('prioritises the more severe recommendation', () => {
    // Rising fatigue (end) should win over a high stress report.
    const samples = series({
      n: 60,
      attention: 50,
      fatigue: (i, n) => Math.round(30 + (i / (n - 1)) * 50),
    })
    const rec = evaluateBreak({ ...base, samples, perceivedStress: 5 })
    expect(rec?.type).toBe('RISING_FATIGUE')
  })

  it('returns null for a healthy, focused session', () => {
    const samples = series({ n: 40, attention: 85, fatigue: 12 })
    expect(evaluateBreak({ ...base, samples })).toBeNull()
  })
})

describe('config', () => {
  it('exposes sensible defaults', () => {
    expect(DEFAULT_BREAK_CONFIG.fatigueThreshold).toBeGreaterThan(0)
    expect(DEFAULT_BREAK_CONFIG.prolongedSec).toBeGreaterThan(0)
  })
})
