/** Public surface of the persistence layer. Components import from here. */
export { storageService } from './storageService'
export { authService } from './authService'
export type { Credentials, RegisterInput } from './authService'
export { sessionService } from './sessionService'
export { analyticsService } from './analyticsService'
export type { RangeAnalytics } from './analyticsService'
export { recommendationService } from './recommendationService'
export type { RecoveryStats } from './recommendationService'
export { notificationService } from './notificationService'
export { settingsService } from './settingsService'
export {
  wellbeingService,
  MOODS,
  STRESS_LABELS,
  moodLabel,
  validatePreCheckIn,
  validatePostCheckIn,
  moodDistribution,
  averageStress,
  stressDeltas,
  dailyAverageStress,
} from './wellbeingService'
export type { MoodCount, StressDelta, DailyStress } from './wellbeingService'
export {
  examPlannerService,
  daysUntil,
  isOverdue,
  prepProgress,
  overview as plannerOverview,
  buildSchedule,
  validateExam,
} from './examPlannerService'
export type { PlannerOverview, ScheduleDay, ScheduleItem } from './examPlannerService'
export { buildAssistantContext } from './assistantContext'
export type { AssistantContextInput } from './assistantContext'
export {
  safetyService,
  validateContact,
  validateResource,
  telHref,
  smsHref,
  mailtoHref,
  buildSosMessage,
} from './safetyService'
export { moodService, MOOD_SCORE, moodScore, dailyMoodSeries, moodStreak } from './moodService'
export type { DailyMood } from './moodService'
export {
  wellbeingCheckService,
  CHECK_QUESTIONS,
  CHECK_SCALE,
  MAX_SCORE,
  scoreCheck,
  allAnswered,
  bandFor,
} from './wellbeingCheckService'
export type { CheckQuestion, Band } from './wellbeingCheckService'
export { evaluateBreak, DEFAULT_BREAK_CONFIG } from './breakEngine'
export type {
  BreakRecommendation,
  BreakType,
  BreakSeverity,
  BreakConfig,
  EngineSample,
} from './breakEngine'
export * from './types'
