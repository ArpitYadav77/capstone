import assert from 'node:assert/strict'
import test from 'node:test'
import { sessionService } from '../src/services/sessionService'
import { analyticsService } from '../src/services/analyticsService'
import { storageService } from '../src/services/storageService'
import { settingsService } from '../src/services/settingsService'
import { notificationService } from '../src/services/notificationService'
import type { FocusPlan, SessionRecord } from '../src/services/types'

const data = new Map<string, string>()
let failWritesFor: string | null = null
let failAfterWriteFor: string | null = null
let failOnWriteNumber: { key: string; remaining: number } | null = null
Object.assign(globalThis, { window: { localStorage: {
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => {
    if (key === failWritesFor) throw new Error('Storage unavailable')
    if (failOnWriteNumber?.key === key && --failOnWriteNumber.remaining === 0) throw new Error('Storage unavailable')
    data.set(key, value)
    if (key === failAfterWriteFor) throw new Error('Storage failed after write')
  },
  removeItem: (key: string) => data.delete(key),
} } })

test('goal lifecycle persists checklist and outcome once, scoped to the user', () => {
  data.clear()
  const plan: FocusPlan = { title: 'Read chapter', category: 'Study', plannedMinutes: 25, subtasks: [{ id: 'one', title: 'Read', completed: false }] }
  const current = sessionService.startSession('alice', plan)
  const changed = { ...plan, subtasks: [{ ...plan.subtasks[0], completed: true }] }
  sessionService.updateCurrentPlan('alice', current.id, changed)
  assert.equal(sessionService.getCurrent('alice')?.focusPlan?.subtasks[0].completed, true)
  const sample = { t: Date.now(), cognitiveLoad: 40, attentionStability: 80, confidence: 0.8 }
  const record = sessionService.endSession('alice', [sample], current.id)
  assert.equal(record.focusPlan?.subtasks[0].completed, true)
  assert.equal(sessionService.endSession('alice', [sample], current.id).id, record.id)
  sessionService.confirmOutcome('alice', record.id, 'Partially Completed')
  assert.equal(sessionService.listSessions('alice').length, 1)
  assert.equal(sessionService.listSessions('alice')[0].focusPlan?.outcome, 'Partially Completed')
  assert.equal(sessionService.listSessions('bob').length, 0)
  assert.throws(() => sessionService.confirmOutcome('bob', record.id, 'Completed'))
  assert.equal(analyticsService.get7Day('alice').totalSessions, 1)
})

test('old records and sessions without a focus plan remain usable', () => {
  data.clear()
  const now = Date.now()
  const legacy: SessionRecord = { id: 'old', userId: 'alice', startedAt: now - 60000, endedAt: now, durationSec: 60, avgLoad: 30, avgAttention: 70, avgConfidence: 0.8, samples: 1 }
  storageService.setScoped('alice', 'sessions', [legacy])
  const current = sessionService.startSession('alice')
  const record = sessionService.endSession('alice', [], current.id)
  assert.equal(record.focusPlan, undefined)
  assert.equal(sessionService.listSessions('alice').length, 2)
  assert.equal(analyticsService.get7Day('alice').totalSessions, 2)
  assert.throws(() => sessionService.updateCurrentPlan('alice', current.id, { category: 'Work', plannedMinutes: 25, subtasks: [] }))
})


test('retry after a partial save keeps one record and pending outcome', () => {
  data.clear()
  const current = sessionService.startSession('alice', { title: 'Review', category: 'Work', plannedMinutes: 45, subtasks: [] })
  const sample = { t: 1, cognitiveLoad: 40, attentionStability: 80, confidence: 0.8 }
  failWritesFor = storageService.scopedKey('alice', 'measurements')
  try {
    assert.throws(() => sessionService.endSession('alice', [sample], current.id))
  } finally {
    failWritesFor = null
  }
  assert.equal(sessionService.listSessions('alice').length, 1)
  assert.equal(sessionService.listSessions('alice')[0].focusPlan?.outcome, undefined)
  assert.equal(sessionService.endSession('alice', [sample], current.id).id, current.id)
  assert.equal(storageService.getScoped<unknown[]>('alice', 'measurements', []).length, 1)
  assert.equal(notificationService.list('alice').length, 1)
  sessionService.confirmOutcome('alice', current.id, 'Completed')
  assert.equal(sessionService.listSessions('alice').length, 1)
  assert.equal(sessionService.listSessions('alice')[0].focusPlan?.outcome, 'Completed')
})

test('a stale session cannot overwrite a newer user-scoped checklist', () => {
  data.clear()
  const older = sessionService.startSession('alice')
  const newer = sessionService.startSession('alice', { title: 'New goal', category: 'Coding', plannedMinutes: 25, subtasks: [] })
  assert.throws(() => sessionService.updateCurrentPlan('alice', older.id, { title: 'Old', category: 'Work', plannedMinutes: 25, subtasks: [] }))
  assert.throws(() => sessionService.endSession('alice', [], older.id))
  assert.equal(sessionService.getCurrent('alice')?.id, newer.id)
  assert.equal(sessionService.getCurrent('alice')?.focusPlan?.title, 'New goal')
})


test('all goal outcomes update the same saved session', () => {
  data.clear()
  const current = sessionService.startSession('alice', { title: 'Goal', category: 'Study', plannedMinutes: 25, subtasks: [] })
  sessionService.endSession('alice', [], current.id)
  for (const outcome of ['Completed', 'Partially Completed', 'Not Completed'] as const) {
    sessionService.confirmOutcome('alice', current.id, outcome)
    assert.equal(sessionService.listSessions('alice')[0].focusPlan?.outcome, outcome)
    assert.equal(sessionService.listSessions('alice').length, 1)
  }
})

test('failed session-history writes leave prior records and current session intact', () => {
  data.clear()
  const current = sessionService.startSession('alice', { title: 'Goal', category: 'Study', plannedMinutes: 25, subtasks: [] })
  failWritesFor = storageService.scopedKey('alice', 'sessions')
  try {
    assert.throws(() => sessionService.endSession('alice', [], current.id))
    assert.equal(sessionService.listSessions('alice').length, 0)
    assert.equal(sessionService.getCurrent('alice')?.id, current.id)
  } finally {
    failWritesFor = null
  }
  sessionService.endSession('alice', [], current.id)
  assert.equal(sessionService.listSessions('alice').length, 1)
})


test('a retry after a measurement write reports failure and does not duplicate measurements', () => {
  data.clear()
  const current = sessionService.startSession('alice')
  const sample = { t: 42, cognitiveLoad: 20, attentionStability: 90, confidence: 0.9 }
  failAfterWriteFor = storageService.scopedKey('alice', 'measurements')
  try {
    assert.throws(() => sessionService.endSession('alice', [sample], current.id))
  } finally { failAfterWriteFor = null }
  assert.equal(sessionService.listSessions('alice').length, 1)
  assert.equal(sessionService.getCurrent('alice')?.id, current.id)
  sessionService.endSession('alice', [sample, { ...sample, t: 99 }], current.id)
  const measurements = storageService.getScoped<Array<typeof sample>>('alice', 'measurements', [])
  assert.equal(measurements.length, 1)
  assert.equal(measurements[0].t, 42)
  assert.equal(notificationService.list('alice').length, 1)
})

test('a retry after a notification write does not duplicate measurements or notices', () => {
  data.clear()
  const current = sessionService.startSession('alice')
  const sample = { t: 42, cognitiveLoad: 80, attentionStability: 30, confidence: 0.9 }
  failAfterWriteFor = storageService.scopedKey('alice', 'notifications')
  try {
    assert.throws(() => sessionService.endSession('alice', [sample], current.id))
  } finally { failAfterWriteFor = null }
  assert.equal(notificationService.list('alice').length, 1)
  const record = sessionService.endSession('alice', [sample], current.id)
  assert.equal(record.id, current.id)
  assert.equal(sessionService.listSessions('alice').length, 1)
  assert.equal(storageService.getScoped<unknown[]>('alice', 'measurements', []).length, 1)
  assert.equal(notificationService.list('alice').length, 2)
  sessionService.endSession('alice', [sample], current.id)
  assert.equal(notificationService.list('alice').length, 2)
})

test('retries respect privacy and notification preferences and user isolation', () => {
  data.clear()
  const settings = settingsService.get('alice')
  settings.privacy.storeMeasurements = false
  settings.notifications.sessionSummaries = false
  settings.notifications.loadAlerts = false
  settingsService.save('alice', settings)
  const current = sessionService.startSession('alice')
  const sample = { t: 1, cognitiveLoad: 95, attentionStability: 20, confidence: 0.9 }
  sessionService.endSession('alice', [sample], current.id)
  sessionService.endSession('alice', [sample], current.id)
  assert.deepEqual(storageService.getScoped('alice', 'measurements', []), [])
  assert.deepEqual(notificationService.list('alice'), [])
  assert.deepEqual(sessionService.listSessions('bob'), [])
})

test('retry cannot silently succeed if original measurements are unavailable', () => {
  data.clear()
  const current = sessionService.startSession('alice')
  const sample = { t: 1, cognitiveLoad: 40, attentionStability: 70, confidence: 0.8 }
  failWritesFor = storageService.scopedKey('alice', 'measurements')
  try { assert.throws(() => sessionService.endSession('alice', [sample], current.id)) }
  finally { failWritesFor = null }
  assert.throws(() => sessionService.endSession('alice', [], current.id), /unavailable for recovery/)
  assert.equal(sessionService.listSessions('alice').length, 1)
  assert.equal(sessionService.getCurrent('alice')?.id, current.id)
})


test('failure of the second notification resumes without duplicating the first', () => {
  data.clear()
  const current = sessionService.startSession('alice')
  const sample = { t: 10, cognitiveLoad: 90, attentionStability: 20, confidence: 0.8 }
  failOnWriteNumber = { key: storageService.scopedKey('alice', 'notifications'), remaining: 2 }
  try { assert.throws(() => sessionService.endSession('alice', [sample], current.id)) }
  finally { failOnWriteNumber = null }
  assert.equal(notificationService.list('alice').length, 1)
  assert.equal(sessionService.listSessions('alice')[0].finalizationPending, true)
  const result = sessionService.endSession('alice', [sample], current.id)
  assert.equal(result.finalizationPending, false)
  assert.equal(notificationService.list('alice').length, 2)
  assert.equal(storageService.getScoped<unknown[]>('alice', 'measurements', []).length, 1)
})

test('a failed finalization marker can be retried without repeating optional data', () => {
  data.clear()
  const current = sessionService.startSession('alice')
  const sample = { t: 10, cognitiveLoad: 90, attentionStability: 20, confidence: 0.8 }
  failOnWriteNumber = { key: storageService.scopedKey('alice', 'sessions'), remaining: 2 }
  try { assert.throws(() => sessionService.endSession('alice', [sample], current.id)) }
  finally { failOnWriteNumber = null }
  assert.equal(sessionService.listSessions('alice')[0].finalizationPending, true)
  assert.equal(notificationService.list('alice').length, 2)
  sessionService.endSession('alice', [sample], current.id)
  assert.equal(sessionService.listSessions('alice')[0].finalizationPending, false)
  assert.equal(notificationService.list('alice').length, 2)
  assert.equal(storageService.getScoped<unknown[]>('alice', 'measurements', []).length, 1)
})

test('an interrupted incomplete record is not mistaken for a finalized session', () => {
  data.clear()
  const current = sessionService.startSession('alice')
  const sample = { t: 1, cognitiveLoad: 40, attentionStability: 70, confidence: 0.8 }
  failWritesFor = storageService.scopedKey('alice', 'measurements')
  try { assert.throws(() => sessionService.endSession('alice', [sample], current.id)) }
  finally { failWritesFor = null }
  sessionService.startSession('alice')
  assert.throws(() => sessionService.endSession('alice', [sample], current.id), /incomplete/)
  assert.equal(sessionService.listSessions('alice')[0].finalizationPending, true)
})


test('a checklist cannot change after the session record has been saved', () => {
  data.clear()
  const plan: FocusPlan = { title: 'Goal', category: 'Work', plannedMinutes: 25, subtasks: [{ id: 'a', title: 'Step', completed: false }] }
  const current = sessionService.startSession('alice', plan)
  const sample = { t: 1, cognitiveLoad: 30, attentionStability: 70, confidence: 0.8 }
  failWritesFor = storageService.scopedKey('alice', 'measurements')
  try { assert.throws(() => sessionService.endSession('alice', [sample], current.id)) }
  finally { failWritesFor = null }
  assert.throws(() => sessionService.updateCurrentPlan('alice', current.id, { ...plan, subtasks: [{ ...plan.subtasks[0], completed: true }] }), /already ended/)
  assert.equal(sessionService.endSession('alice', [sample], current.id).focusPlan?.subtasks[0].completed, false)
})
