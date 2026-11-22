/**
 * Shared domain types for DeskRobo's persistence layer.
 * These are storage-agnostic — they describe the data, not where it lives.
 */

export interface User {
  id: string
  name: string
  email: string
  createdAt: number
}

/** A single demo behavioral sample (Demo Perception Mode — no real CV yet). */
export interface Measurement {
  t: number
  cognitiveLoad: number // 0..100 (estimated)
  attentionStability: number // 0..100
  confidence: number // 0..1
}

export interface SessionRecord {
  id: string
  userId: string
  startedAt: number
  endedAt: number
  durationSec: number
  avgLoad: number
  avgAttention: number
  avgConfidence: number
  samples: number
}

export interface DailySummary {
  date: string // YYYY-MM-DD (local)
  avgLoad: number
  avgAttention: number
  sessions: number
  focusMinutes: number
}

export interface Recommendation {
  id: string
  title: string
  description: string
  durationMin: number
  category: string
}

export interface CompletedActivity {
  id: string
  recommendationId: string
  title: string
  completedAt: number
}

export type NotificationType = 'info' | 'alert' | 'recovery'

export interface AppNotification {
  id: string
  title: string
  body: string
  type: NotificationType
  createdAt: number
  read: boolean
}

export interface Settings {
  notifications: {
    sessionSummaries: boolean
    loadAlerts: boolean
    recoveryNudges: boolean
    weeklyReport: boolean
  }
  quietHours: {
    enabled: boolean
    start: string // HH:MM
    end: string // HH:MM
  }
  session: {
    demoPerception: boolean
    sampleIntervalSec: number
    autoAlertThreshold: number // 0..100 cognitive load
  }
  privacy: {
    storeMeasurements: boolean
    localProcessingOnly: boolean
  }
}

// ── Student well-being check-ins (Module 1) ──

/** Self-reported mood options. */
export type Mood = 'HAPPY' | 'NEUTRAL' | 'ANXIOUS' | 'OVERWHELMED' | 'TIRED'

/** 1 (very low) … 5 (very high) self-reported scale. */
export type Scale5 = 1 | 2 | 3 | 4 | 5

/** When the check-in was taken relative to a study session. */
export type CheckInPhase = 'PRE' | 'POST'

/**
 * A single self-reported well-being check-in. All values are user-submitted —
 * never inferred from the camera. `tiredness`/`satisfaction` apply to POST only.
 */
export interface CheckIn {
  id: string
  userId: string
  createdAt: number
  phase: CheckInPhase
  mood: Mood
  stress: Scale5
  tiredness?: Scale5
  satisfaction?: Scale5
  // Optional session context (PRE).
  subject?: string
  exam?: string
  objective?: string
  /** Links a POST check-in to the saved session, when available. */
  sessionId?: string
}

/** Input for a pre-session check-in (context fields optional). */
export interface PreCheckInInput {
  mood: Mood
  stress: Scale5
  subject?: string
  exam?: string
  objective?: string
}

/** Input for a post-session check-in. */
export interface PostCheckInInput {
  mood: Mood
  stress: Scale5
  tiredness: Scale5
  satisfaction: Scale5
  sessionId?: string
}

// ── Daily mood tracker ──

/** A standalone daily mood log entry, independent of study sessions. */
export interface MoodEntry {
  id: string
  userId: string
  createdAt: number
  mood: Mood
  note?: string
}

/**
 * A saved wellbeing self-reflection result. This is NOT a clinical assessment
 * or diagnosis — just a gentle, self-reported snapshot the student can revisit.
 */
export interface WellbeingCheck {
  id: string
  userId: string
  createdAt: number
  score: number
  maxScore: number
  bandKey: 'ok' | 'strain' | 'tough'
}

// ── Exam preparation planner (Module 2) ──

export interface ExamTopic {
  id: string
  name: string
  done: boolean
}

/** A student-entered examination with its syllabus topics. */
export interface Exam {
  id: string
  userId: string
  subject: string
  date: string // YYYY-MM-DD (exam day)
  topics: ExamTopic[]
  dailyTargetMin?: number
  createdAt: number
}

/** Fields accepted when creating/updating an exam. */
export interface ExamInput {
  subject: string
  date: string
  dailyTargetMin?: number
  topics?: string[]
}

// ── Student safety & campus resources (Modules 7 & 8) — voluntary, local-only ──

export interface TrustedContact {
  id: string
  name: string
  relationship?: string
  phone?: string
  email?: string
}

export type ResourceCategory = 'Counselling' | 'Wellness' | 'Emergency' | 'Other'

/** A campus/support resource the student has entered and verified themselves. */
export interface CampusResource {
  id: string
  name: string
  category: ResourceCategory
  phone?: string
  url?: string
  notes?: string
}

/**
 * Voluntary safety configuration. Stored only on this device. Nothing here is
 * ever sent anywhere automatically, and nothing infers risk from behaviour.
 */
export interface SafetyConfig {
  enabled: boolean
  consentAt?: number
  contacts: TrustedContact[]
  resources: CampusResource[]
  lastOkAt?: number
}

export interface TrustedContactInput {
  name: string
  relationship?: string
  phone?: string
  email?: string
}

export interface CampusResourceInput {
  name: string
  category: ResourceCategory
  phone?: string
  url?: string
  notes?: string
}
