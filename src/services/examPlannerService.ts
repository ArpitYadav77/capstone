/**
 * examPlannerService — exam preparation planner (Module 2).
 *
 * Student-entered exams, topics, and a simple, explainable daily study schedule.
 * Persistence reuses the localStorage boundary (storageService 'exams' scope).
 *
 * All date math and scheduling live in pure, unit-tested helpers so the logic is
 * verifiable without storage and without "AI" magic — a deterministic plan the
 * student can understand.
 */
import { makeId, storageService } from './storageService'
import type { Exam, ExamInput, ExamTopic } from './types'

// ── Date helpers (pure) ──

const DAY_MS = 24 * 60 * 60 * 1000

/** Local midnight for a 'YYYY-MM-DD' string (avoids timezone drift). */
export function parseDay(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  // Reject impossible dates (e.g. 2026-02-31 rolls over).
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null
  return dt
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function toKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Whole days from `today` until the exam. 0 = today, negative = overdue. */
export function daysUntil(dateStr: string, today: Date = new Date()): number {
  const target = parseDay(dateStr)
  if (!target) return NaN
  return Math.round((startOfDay(target).getTime() - startOfDay(today).getTime()) / DAY_MS)
}

export function isOverdue(exam: Exam, today: Date = new Date()): boolean {
  const d = daysUntil(exam.date, today)
  return !Number.isNaN(d) && d < 0
}

// ── Progress (pure) ──

/** Percentage of topics completed (0–100). Empty syllabus = 0. */
export function prepProgress(exam: Exam): number {
  if (exam.topics.length === 0) return 0
  const done = exam.topics.filter((t) => t.done).length
  return Math.round((done / exam.topics.length) * 100)
}

export interface PlannerOverview {
  totalSubjects: number
  pendingTopics: number
  completedTopics: number
  upcomingExams: number
  overallProgress: number // 0–100 across all topics
}

export function overview(exams: Exam[], today: Date = new Date()): PlannerOverview {
  const allTopics = exams.flatMap((e) => e.topics)
  const completed = allTopics.filter((t) => t.done).length
  return {
    totalSubjects: exams.length,
    pendingTopics: allTopics.length - completed,
    completedTopics: completed,
    upcomingExams: exams.filter((e) => daysUntil(e.date, today) >= 0).length,
    overallProgress: allTopics.length ? Math.round((completed / allTopics.length) * 100) : 0,
  }
}

// ── Validation (pure) ──

export function validateExam(input: Partial<ExamInput>, existing: Exam[] = [], editingId?: string): string[] {
  const errors: string[] = []
  const subject = input.subject?.trim() ?? ''
  if (!subject) errors.push('Subject is required.')
  if (!input.date || !parseDay(input.date)) {
    errors.push('A valid exam date is required.')
  }
  if (input.dailyTargetMin != null && (input.dailyTargetMin < 0 || input.dailyTargetMin > 1440)) {
    errors.push('Daily target must be between 0 and 1440 minutes.')
  }
  const dup = existing.some(
    (e) =>
      e.id !== editingId &&
      e.subject.trim().toLowerCase() === subject.toLowerCase() &&
      e.date === input.date,
  )
  if (dup) errors.push('An exam for this subject and date already exists.')
  return errors
}

// ── Schedule (pure, explainable) ──

export interface ScheduleItem {
  examId: string
  subject: string
  topic: string
}
export interface ScheduleDay {
  date: string
  items: ScheduleItem[]
}
export interface ScheduleOptions {
  days?: number // horizon to plan (default 7)
  maxTopicsPerDay?: number // global daily cap (default 6)
  today?: Date
}

/**
 * Build a simple daily plan: for each upcoming exam, spread its pending topics
 * evenly across the days remaining (ceil so everything finishes on time),
 * nearest exams first, capped at `maxTopicsPerDay` across all subjects. No topic
 * is scheduled on or after its exam day's following day. Deterministic.
 */
export function buildSchedule(exams: Exam[], opts: ScheduleOptions = {}): ScheduleDay[] {
  const days = opts.days ?? 7
  const cap = opts.maxTopicsPerDay ?? 6
  const today = startOfDay(opts.today ?? new Date())

  // Upcoming exams with pending topics, nearest first.
  const queues = exams
    .map((e) => ({
      exam: e,
      remaining: daysUntil(e.date, today),
      pending: e.topics.filter((t) => !t.done),
    }))
    .filter((q) => q.remaining >= 0 && q.pending.length > 0)
    .sort((a, b) => a.remaining - b.remaining)
    .map((q) => ({
      ...q,
      // Topics to cover per active day so the syllabus finishes by exam day.
      perDay: Math.ceil(q.pending.length / Math.max(1, q.remaining + 1)),
      cursor: 0,
    }))

  const out: ScheduleDay[] = []
  for (let offset = 0; offset < days; offset++) {
    const day = new Date(today.getTime() + offset * DAY_MS)
    const items: ScheduleItem[] = []
    for (const q of queues) {
      if (items.length >= cap) break
      if (offset > q.remaining) continue // exam already passed on this day
      let added = 0
      while (q.cursor < q.pending.length && added < q.perDay && items.length < cap) {
        const topic = q.pending[q.cursor]
        items.push({ examId: q.exam.id, subject: q.exam.subject, topic: topic.name })
        q.cursor++
        added++
      }
    }
    out.push({ date: toKey(day), items })
  }
  return out
}

// ── Persistence + CRUD (thin) ──

function list(userId: string): Exam[] {
  return storageService
    .getScoped<Exam[]>(userId, 'exams', [])
    .sort((a, b) => (daysUntil(a.date) - daysUntil(b.date)))
}

function save(userId: string, exams: Exam[]): void {
  storageService.setScoped(userId, 'exams', exams)
}

function toTopics(names?: string[]): ExamTopic[] {
  return (names ?? [])
    .map((n) => n.trim())
    .filter(Boolean)
    .map((name) => ({ id: makeId(), name, done: false }))
}

function addExam(userId: string, input: ExamInput): Exam {
  const existing = list(userId)
  const errors = validateExam(input, existing)
  if (errors.length) throw new Error(errors[0])
  const exam: Exam = {
    id: makeId(),
    userId,
    subject: input.subject.trim(),
    date: input.date,
    dailyTargetMin: input.dailyTargetMin,
    topics: toTopics(input.topics),
    createdAt: Date.now(),
  }
  save(userId, [exam, ...existing])
  return exam
}

function updateExam(userId: string, id: string, input: ExamInput): Exam {
  const existing = list(userId)
  const errors = validateExam(input, existing, id)
  if (errors.length) throw new Error(errors[0])
  const next = existing.map((e) =>
    e.id === id
      ? { ...e, subject: input.subject.trim(), date: input.date, dailyTargetMin: input.dailyTargetMin }
      : e,
  )
  save(userId, next)
  return next.find((e) => e.id === id)!
}

function deleteExam(userId: string, id: string): void {
  save(userId, list(userId).filter((e) => e.id !== id))
}

function addTopic(userId: string, examId: string, name: string): void {
  const trimmed = name.trim()
  if (!trimmed) return
  const next = list(userId).map((e) =>
    e.id === examId ? { ...e, topics: [...e.topics, { id: makeId(), name: trimmed, done: false }] } : e,
  )
  save(userId, next)
}

function toggleTopic(userId: string, examId: string, topicId: string): void {
  const next = list(userId).map((e) =>
    e.id === examId
      ? { ...e, topics: e.topics.map((t) => (t.id === topicId ? { ...t, done: !t.done } : t)) }
      : e,
  )
  save(userId, next)
}

function removeTopic(userId: string, examId: string, topicId: string): void {
  const next = list(userId).map((e) =>
    e.id === examId ? { ...e, topics: e.topics.filter((t) => t.id !== topicId) } : e,
  )
  save(userId, next)
}

export const examPlannerService = {
  list,
  addExam,
  updateExam,
  deleteExam,
  addTopic,
  toggleTopic,
  removeTopic,
}
