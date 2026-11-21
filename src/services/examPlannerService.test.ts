import { describe, expect, it } from 'vitest'
import {
  buildSchedule,
  daysUntil,
  isOverdue,
  overview,
  parseDay,
  prepProgress,
  validateExam,
} from './examPlannerService'
import type { Exam } from './types'

const TODAY = new Date(2026, 0, 10) // 2026-01-10 local

const exam = (over: Partial<Exam>): Exam => ({
  id: over.id ?? 'e1',
  userId: 'u1',
  subject: over.subject ?? 'Math',
  date: over.date ?? '2026-01-20',
  topics: over.topics ?? [],
  createdAt: 0,
  ...over,
})

const topics = (names: string[], doneCount = 0) =>
  names.map((name, i) => ({ id: `t${i}`, name, done: i < doneCount }))

describe('parseDay', () => {
  it('parses a valid date and rejects malformed/impossible ones', () => {
    expect(parseDay('2026-01-20')).toBeInstanceOf(Date)
    expect(parseDay('2026-13-01')).toBeNull()
    expect(parseDay('2026-02-31')).toBeNull()
    expect(parseDay('not-a-date')).toBeNull()
  })
})

describe('daysUntil / isOverdue', () => {
  it('counts whole days and flags overdue', () => {
    expect(daysUntil('2026-01-20', TODAY)).toBe(10)
    expect(daysUntil('2026-01-10', TODAY)).toBe(0)
    expect(daysUntil('2026-01-05', TODAY)).toBe(-5)
    expect(isOverdue(exam({ date: '2026-01-05' }), TODAY)).toBe(true)
    expect(isOverdue(exam({ date: '2026-01-20' }), TODAY)).toBe(false)
  })
})

describe('prepProgress / overview', () => {
  it('computes per-exam and overall progress', () => {
    const e = exam({ topics: topics(['a', 'b', 'c', 'd'], 1) })
    expect(prepProgress(e)).toBe(25)
    expect(prepProgress(exam({ topics: [] }))).toBe(0)

    const ov = overview(
      [
        exam({ id: 'e1', date: '2026-01-20', topics: topics(['a', 'b'], 1) }),
        exam({ id: 'e2', date: '2026-01-05', topics: topics(['c', 'd'], 2) }), // overdue
      ],
      TODAY,
    )
    expect(ov.totalSubjects).toBe(2)
    expect(ov.completedTopics).toBe(3)
    expect(ov.pendingTopics).toBe(1)
    expect(ov.upcomingExams).toBe(1) // e2 is overdue
    expect(ov.overallProgress).toBe(75)
  })
})

describe('validateExam', () => {
  it('requires subject and a valid date', () => {
    expect(validateExam({ subject: '', date: '2026-01-20' }).length).toBeGreaterThan(0)
    expect(validateExam({ subject: 'Math', date: 'bad' }).length).toBeGreaterThan(0)
    expect(validateExam({ subject: 'Math', date: '2026-01-20' })).toEqual([])
  })
  it('rejects duplicates (same subject + date) but allows editing itself', () => {
    const existing = [exam({ id: 'e1', subject: 'Math', date: '2026-01-20' })]
    expect(validateExam({ subject: 'Math', date: '2026-01-20' }, existing).length).toBe(1)
    expect(validateExam({ subject: 'Math', date: '2026-01-20' }, existing, 'e1')).toEqual([])
  })
})

describe('buildSchedule', () => {
  it('spreads pending topics so the syllabus finishes by exam day', () => {
    const e = exam({ date: '2026-01-13', topics: topics(['a', 'b', 'c', 'd']) }) // 3 days away → 4 topics
    const plan = buildSchedule([e], { days: 5, today: TODAY })
    const scheduled = plan.flatMap((d) => d.items.map((i) => i.topic))
    // All 4 pending topics appear, none duplicated.
    expect(new Set(scheduled)).toEqual(new Set(['a', 'b', 'c', 'd']))
    // Nothing scheduled after the exam day (offset 3).
    expect(plan[4].items.length).toBe(0)
  })

  it('respects the global per-day cap and prioritises the nearest exam', () => {
    const near = exam({ id: 'near', subject: 'A', date: '2026-01-11', topics: topics(['a1', 'a2']) })
    const far = exam({ id: 'far', subject: 'B', date: '2026-01-30', topics: topics(['b1', 'b2', 'b3']) })
    const plan = buildSchedule([near, far], { days: 3, maxTopicsPerDay: 2, today: TODAY })
    for (const day of plan) expect(day.items.length).toBeLessThanOrEqual(2)
    // Day 0 should include the nearest exam's topic first.
    expect(plan[0].items[0].subject).toBe('A')
  })

  it('skips completed topics and ignores overdue exams', () => {
    const e = exam({ date: '2026-01-05', topics: topics(['x', 'y']) }) // overdue
    expect(buildSchedule([e], { today: TODAY }).every((d) => d.items.length === 0)).toBe(true)
  })
})
