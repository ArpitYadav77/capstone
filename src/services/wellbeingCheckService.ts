/**
 * wellbeingCheckService — a brief, NON-CLINICAL wellbeing self-reflection.
 *
 * IMPORTANT: this is deliberately NOT a validated clinical instrument (not
 * PHQ-9/GAD-7, etc.) and produces NO diagnosis or clinical score. It is a short,
 * self-authored reflection that maps a self-reported total into a gentle,
 * supportive band and always signposts human/professional support. Pure scoring
 * is separated from storage so it can be unit-tested.
 */
import { makeId, storageService } from './storageService'
import type { WellbeingCheck } from './types'

export interface CheckQuestion {
  id: string
  text: string
  /** Positive-worded item — reverse scored (more of it = less concern). */
  positive?: boolean
}

/** Reflects on "the last couple of weeks". Authored, generic, non-diagnostic. */
export const CHECK_QUESTIONS: CheckQuestion[] = [
  { id: 'low', text: "I've felt down, low, or hopeless." },
  { id: 'anxious', text: "I've felt anxious, on edge, or worried." },
  { id: 'enjoy', text: "I've found it hard to enjoy things I usually like." },
  { id: 'sleep', text: "I've had trouble sleeping or resting well." },
  { id: 'overwhelmed', text: "I've felt overwhelmed by study or life." },
  { id: 'connected', text: "I've felt connected to the people around me.", positive: true },
]

export const CHECK_SCALE = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Several days' },
  { value: 2, label: 'More than half the days' },
  { value: 3, label: 'Nearly every day' },
] as const

export const MAX_SCORE = CHECK_QUESTIONS.length * 3

/** Sum answers (reverse-scoring positive items). Higher = more strain. */
export function scoreCheck(answers: Record<string, number>): number {
  return CHECK_QUESTIONS.reduce((sum, q) => {
    const a = answers[q.id]
    if (typeof a !== 'number') return sum
    return sum + (q.positive ? 3 - a : a)
  }, 0)
}

export function allAnswered(answers: Record<string, number>): boolean {
  return CHECK_QUESTIONS.every((q) => typeof answers[q.id] === 'number')
}

export interface Band {
  key: WellbeingCheck['bandKey']
  title: string
  message: string
  tone: 'positive' | 'warm' | 'danger'
}

/** Map a total (0..MAX_SCORE) to a supportive, non-diagnostic reflection. */
export function bandFor(score: number): Band {
  const ratio = score / MAX_SCORE
  if (ratio <= 0.3) {
    return {
      key: 'ok',
      tone: 'positive',
      title: 'You seem to be doing okay',
      message:
        'Things look fairly steady right now. Keep up the small habits that help — rest, movement, and staying connected.',
    }
  }
  if (ratio <= 0.6) {
    return {
      key: 'strain',
      tone: 'warm',
      title: 'Some strain is showing',
      message:
        'A few things seem to be weighing on you lately. A proper break, a chat with someone you trust, or a small change to your routine might help.',
    }
  }
  return {
    key: 'tough',
    tone: 'danger',
    title: 'This looks like a tougher stretch',
    message:
      "You've been carrying a lot lately. Please be kind to yourself — and consider talking to someone you trust or a mental-health professional. You don't have to manage it alone.",
  }
}

// ── Persistence (thin) ──

function list(userId: string): WellbeingCheck[] {
  return storageService
    .getScoped<WellbeingCheck[]>(userId, 'wellbeingChecks', [])
    .sort((a, b) => b.createdAt - a.createdAt)
}

function latest(userId: string): WellbeingCheck | null {
  return list(userId)[0] ?? null
}

function add(userId: string, answers: Record<string, number>): WellbeingCheck {
  if (!allAnswered(answers)) throw new Error('Please answer every question.')
  const score = scoreCheck(answers)
  const record: WellbeingCheck = {
    id: makeId(),
    userId,
    createdAt: Date.now(),
    score,
    maxScore: MAX_SCORE,
    bandKey: bandFor(score).key,
  }
  storageService.setScoped(userId, 'wellbeingChecks', [record, ...list(userId)])
  return record
}

export const wellbeingCheckService = { list, latest, add }
