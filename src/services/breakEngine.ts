/**
 * breakEngine — explainable study-break recommendations (Module 3).
 *
 * Consumes the existing smoothed CV metrics (attentionScore, fatigueIndicator)
 * over a rolling window, plus session duration and the student's self-reported
 * pre-session stress. Returns at most ONE recommendation with a plain-language
 * reason ("why"). Pure and deterministic so it can be unit-tested without the
 * camera or React.
 *
 * Design guards (per spec):
 *  - Never reacts to a single noisy frame — rules require a sustained window.
 *  - CV-derived rules are suppressed when the camera is unavailable.
 *  - Behavioural fatigue (from the camera) is kept distinct from self-reported
 *    stress, and nothing is ever labelled a medical/clinical condition.
 */
import type { Scale5 } from './types'

export type BreakType =
  | 'RISING_FATIGUE'
  | 'SUSTAINED_FATIGUE'
  | 'PROLONGED_SESSION'
  | 'ATTENTION_DECLINE'
  | 'HIGH_STRESS'

export type BreakSeverity = 'suggest' | 'break' | 'end'

export interface BreakRecommendation {
  type: BreakType
  severity: BreakSeverity
  title: string
  /** Why this is being recommended — behavioural indicators, never a diagnosis. */
  reason: string
  /** A concrete, short action. */
  action: string
  /** Whether a BREAK cue should also be sent to the NEO device. */
  sendBreakToDevice: boolean
}

export interface EngineSample {
  t: number // seconds (monotonic within a session)
  attention: number // 0..100
  fatigue: number // 0..100
}

export interface EngineInput {
  samples: EngineSample[]
  elapsedSec: number
  perceivedStress?: Scale5
  cameraActive: boolean
}

export interface BreakConfig {
  fatigueThreshold: number
  sustainedSec: number
  attentionLowThreshold: number
  attentionDropThreshold: number
  prolongedSec: number
  risingDeltaThreshold: number
  highStress: Scale5
  minSamples: number
}

export const DEFAULT_BREAK_CONFIG: BreakConfig = {
  fatigueThreshold: 60,
  sustainedSec: 30,
  attentionLowThreshold: 55,
  attentionDropThreshold: 15,
  prolongedSec: 40 * 60,
  risingDeltaThreshold: 25,
  highStress: 4,
  minSamples: 8,
}

const MESSAGES: Record<BreakType, Omit<BreakRecommendation, 'type'>> = {
  RISING_FATIGUE: {
    severity: 'end',
    title: 'Fatigue is climbing',
    reason: 'Your fatigue indicators have risen sharply over the last minute.',
    action: 'Consider wrapping up this session and resting your eyes and mind.',
    sendBreakToDevice: true,
  },
  SUSTAINED_FATIGUE: {
    severity: 'break',
    title: 'Time for a short break',
    reason: 'Your fatigue indicators have stayed elevated for a sustained period.',
    action: 'Take a 5-minute break — stand up, stretch, and rest your eyes.',
    sendBreakToDevice: true,
  },
  PROLONGED_SESSION: {
    severity: 'break',
    title: "You've been studying a while",
    reason: "You've been focused for a long stretch without a break.",
    action: 'A short rest now helps keep your attention sharp for the next block.',
    sendBreakToDevice: true,
  },
  ATTENTION_DECLINE: {
    severity: 'suggest',
    title: 'Your focus is drifting',
    reason: 'Your attention has been trending downward over the last minute.',
    action: 'Try a quick 20-second look at something 20 feet away to reset.',
    sendBreakToDevice: false,
  },
  HIGH_STRESS: {
    severity: 'suggest',
    title: 'A moment to settle',
    reason: 'You noted feeling stressed before this session.',
    action: 'A brief breathing exercise may help you feel more settled. NEO can guide one.',
    sendBreakToDevice: false,
  },
}

const make = (type: BreakType): BreakRecommendation => ({ type, ...MESSAGES[type] })

function avg(samples: EngineSample[], sel: (s: EngineSample) => number): number | null {
  if (samples.length === 0) return null
  return samples.reduce((a, s) => a + sel(s), 0) / samples.length
}

/**
 * Evaluate the current state and return the single most important
 * recommendation, or null. Priority: end > break > suggest.
 */
export function evaluateBreak(
  input: EngineInput,
  config: BreakConfig = DEFAULT_BREAK_CONFIG,
): BreakRecommendation | null {
  const cfg = config
  const samples = [...input.samples].sort((a, b) => a.t - b.t)
  const hasCv = input.cameraActive && samples.length >= cfg.minSamples
  const now = samples.length ? samples[samples.length - 1].t : 0
  const span = samples.length ? now - samples[0].t : 0

  if (hasCv && span >= cfg.sustainedSec) {
    const third = span / 3
    const firstFatigue = avg(samples.filter((s) => s.t <= samples[0].t + third), (s) => s.fatigue)
    const lastFatigue = avg(samples.filter((s) => s.t >= now - third), (s) => s.fatigue)

    // 1) Rising fatigue → end session (most severe)
    if (
      firstFatigue != null &&
      lastFatigue != null &&
      lastFatigue - firstFatigue >= cfg.risingDeltaThreshold &&
      lastFatigue >= cfg.fatigueThreshold
    ) {
      return make('RISING_FATIGUE')
    }
  }

  // 2) Sustained elevated fatigue → break
  if (hasCv) {
    const recent = samples.filter((s) => s.t >= now - cfg.sustainedSec)
    const recentSpan = recent.length ? now - recent[0].t : 0
    if (
      recent.length >= Math.max(3, cfg.minSamples / 2) &&
      recentSpan >= cfg.sustainedSec * 0.8 &&
      recent.every((s) => s.fatigue >= cfg.fatigueThreshold)
    ) {
      return make('SUSTAINED_FATIGUE')
    }
  }

  // 3) Prolonged session → break (time-based; valid without the camera)
  if (input.elapsedSec >= cfg.prolongedSec) {
    return make('PROLONGED_SESSION')
  }

  // 4) Consistent attention decline → suggest a reset
  if (hasCv && span >= cfg.sustainedSec) {
    const third = span / 3
    const firstAtt = avg(samples.filter((s) => s.t <= samples[0].t + third), (s) => s.attention)
    const lastAtt = avg(samples.filter((s) => s.t >= now - third), (s) => s.attention)
    if (
      firstAtt != null &&
      lastAtt != null &&
      firstAtt - lastAtt >= cfg.attentionDropThreshold &&
      lastAtt < cfg.attentionLowThreshold
    ) {
      return make('ATTENTION_DECLINE')
    }
  }

  // 5) High self-reported stress → suggest relaxation (distinct from CV fatigue)
  if (input.perceivedStress != null && input.perceivedStress >= cfg.highStress) {
    return make('HIGH_STRESS')
  }

  return null
}
