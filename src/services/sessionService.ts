/**
 * sessionService — live-session lifecycle + persisted session history.
 *
 * Demo Perception Mode: measurements are simulated locally (no webcam / no CV).
 * `generateSample` produces a plausible, smoothly varying signal so the live UI
 * and saved history feel real. Swap `generateSample` for MediaPipe output later
 * without changing anything else.
 */

import { makeId, storageService } from './storageService'
import { settingsService } from './settingsService'
import { notificationService } from './notificationService'
import type { FocusPlan, GoalOutcome, Measurement, SessionRecord } from './types'

interface CurrentSession {
  id: string
  startedAt: number
  focusPlan?: FocusPlan
}

function listSessions(userId: string): SessionRecord[] {
  return storageService
    .getScoped<SessionRecord[]>(userId, 'sessions', [])
    .sort((a, b) => b.startedAt - a.startedAt)
}

function getCurrent(userId: string): CurrentSession | null {
  return storageService.getScoped<CurrentSession | null>(userId, 'currentSession', null)
}

function startSession(userId: string, focusPlan?: FocusPlan): CurrentSession {
  const current: CurrentSession = { id: makeId(), startedAt: Date.now(), ...(focusPlan ? { focusPlan } : {}) }
  storageService.setScoped(userId, 'currentSession', current)
  return current
}

function updateCurrentPlan(userId: string, sessionId: string, focusPlan: FocusPlan): void {
  const current = getCurrent(userId)
  if (!current || current.id !== sessionId) throw new Error('The active session is no longer available.')
  if (listSessions(userId).some((record) => record.id === sessionId)) throw new Error('The session has already ended.')
  storageService.setScoped(userId, 'currentSession', { ...current, focusPlan })
  if (JSON.stringify(getCurrent(userId)?.focusPlan) !== JSON.stringify(focusPlan)) throw new Error('The checklist could not be saved.')
}

function confirmOutcome(userId: string, sessionId: string, outcome: GoalOutcome): SessionRecord {
  const sessions = listSessions(userId)
  const index = sessions.findIndex((session) => session.id === sessionId)
  if (index < 0 || !sessions[index].focusPlan?.title) throw new Error('The goal session could not be found.')
  const updated: SessionRecord = { ...sessions[index], focusPlan: { ...sessions[index].focusPlan!, outcome } }
  sessions[index] = updated
  storageService.setScoped(userId, 'sessions', sessions)
  if (listSessions(userId).find((session) => session.id === sessionId)?.focusPlan?.outcome !== outcome) {
    throw new Error('The outcome could not be saved on this device.')
  }
  return updated
}

function clearCurrent(userId: string): void {
  storageService.removeScoped(userId, 'currentSession')
}

/** Demo signal: smooth low-frequency drift + gentle noise, clamped to 0..100. */
function generateSample(elapsedSec: number): Measurement {
  const base = 55 + Math.sin(elapsedSec / 22) * 18 + Math.sin(elapsedSec / 7) * 6
  const load = Math.max(5, Math.min(98, Math.round(base + (Math.random() - 0.5) * 8)))
  const attention = Math.max(5, Math.min(99, Math.round(100 - load * 0.6 + (Math.random() - 0.5) * 10)))
  const confidence = Math.round((0.7 + Math.random() * 0.25) * 100) / 100
  return { t: Date.now(), cognitiveLoad: load, attentionStability: attention, confidence }
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0
  return Math.round(nums.reduce((s, n) => s + n, 0) / nums.length)
}

/** Session tag makes measurement writes repeatable after a partial failure. */
type StoredMeasurement = Measurement & { sessionId?: string }

/** Persist a session once, then finish its user-scoped optional writes on retry. */
function endSession(userId: string, samples: Measurement[], sessionId: string): SessionRecord {
  const existing = listSessions(userId).find((record) => record.id === sessionId)
  const current = getCurrent(userId)
  // A missing current session means finalization already finished. Never clear a newer session.
  if (existing && current?.id !== sessionId) {
    if (existing.finalizationPending) throw new Error('Session finalization is incomplete and cannot be resumed here.')
    return existing
  }
  if (existing && existing.finalizationPending === false) {
    clearCurrent(userId)
    if (getCurrent(userId)?.id === sessionId) throw new Error('The session could not be finalized.')
    return existing
  }
  if (!current || current.id !== sessionId) throw new Error('The active session is no longer available.')
  const settings = settingsService.get(userId)
  let record = existing

  if (!record) {
    const endedAt = Date.now()
    const durationSec = Math.max(1, Math.round((endedAt - current.startedAt) / 1000))
    record = {
      id: current.id,
      userId,
      startedAt: current.startedAt,
      endedAt,
      durationSec,
      avgLoad: avg(samples.map((s) => s.cognitiveLoad)),
      avgAttention: avg(samples.map((s) => s.attentionStability)),
      avgConfidence: samples.length > 0
        ? Math.round((samples.reduce((s, m) => s + m.confidence, 0) / samples.length) * 100) / 100
        : 0,
      samples: samples.length,
      finalizationPending: true,
      ...(current.focusPlan ? { focusPlan: current.focusPlan } : {}),
    }
    storageService.setScoped(userId, 'sessions', [record, ...listSessions(userId)])
    if (!listSessions(userId).some((session) => session.id === record!.id)) throw new Error('The session could not be saved.')
  }

  if (settings.privacy.storeMeasurements && record.samples > 0) {
    // Samples after the initial end attempt must not change the saved aggregate.
    if (samples.length < record.samples) throw new Error('Session measurements are unavailable for recovery.')
    const prev = storageService.getScoped<StoredMeasurement[]>(userId, 'measurements', [])
    const sessionSamples = samples.slice(0, record.samples).map((sample) => ({ ...sample, sessionId }))
    const next = [...prev.filter((sample) => sample.sessionId !== sessionId), ...sessionSamples].slice(-2000)
    storageService.setScoped(userId, 'measurements', next)
    const saved = storageService.getScoped<StoredMeasurement[]>(userId, 'measurements', [])
    if (JSON.stringify(saved) !== JSON.stringify(next)) throw new Error('Session measurements could not be saved.')
  }

  if (settings.notifications.sessionSummaries) {
    const mins = Math.round(record.durationSec / 60)
    notificationService.add(userId, {
      id: `${sessionId}:summary`,
      title: 'Session saved',
      body: `${mins} min · estimated load ${record.avgLoad} · attention ${record.avgAttention}%.`,
      type: 'info',
    })
  }
  if (settings.notifications.loadAlerts && record.avgLoad >= settings.session.autoAlertThreshold) {
    notificationService.add(userId, {
      id: `${sessionId}:load-alert`,
      title: 'Possible elevated cognitive load',
      body: 'Your last session showed sustained high load. A short recovery may help.',
      type: 'alert',
    })
  }

  const sessions = listSessions(userId)
  const index = sessions.findIndex((item) => item.id === sessionId)
  if (index < 0) throw new Error('The saved session is no longer available.')
  record = { ...sessions[index], finalizationPending: false }
  sessions[index] = record
  storageService.setScoped(userId, 'sessions', sessions)
  if (listSessions(userId).find((item) => item.id === sessionId)?.finalizationPending !== false) {
    throw new Error('The session could not be finalized.')
  }
  clearCurrent(userId)
  if (getCurrent(userId)?.id === sessionId) throw new Error('The session could not be finalized.')
  return record
}

export const sessionService = {
  listSessions,
  getCurrent,
  startSession,
  clearCurrent,
  updateCurrentPlan,
  confirmOutcome,
  endSession,
  generateSample,
}
