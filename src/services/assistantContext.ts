/**
 * assistantContext — builds the short text context sent to the NEO assistant.
 *
 * Only derived, user-provided text is assembled here — never webcam frames.
 * Pure and unit-testable; the Assistant page gathers the inputs from the local
 * services and the backend forwards the resulting string to Gemini.
 */
import type { Mood, Scale5 } from './types'
import { moodLabel } from './wellbeingService'

export interface AssistantContextInput {
  mood?: Mood
  stress?: Scale5
  recentSession?: { avgAttention: number; avgLoad: number }
  upcomingExams?: { subject: string; daysUntil: number; pendingTopics: number }[]
}

export function buildAssistantContext(input: AssistantContextInput): string {
  const parts: string[] = []

  if (input.mood || input.stress != null) {
    const bits: string[] = []
    if (input.mood) bits.push(`mood ${moodLabel(input.mood).toLowerCase()}`)
    if (input.stress != null) bits.push(`self-reported stress ${input.stress}/5`)
    parts.push(`Student well-being — ${bits.join(', ')}.`)
  }

  if (input.recentSession) {
    parts.push(
      `Last study session — attention ${input.recentSession.avgAttention}%, estimated load ${input.recentSession.avgLoad}.`,
    )
  }

  if (input.upcomingExams && input.upcomingExams.length) {
    const ex = input.upcomingExams
      .slice(0, 3)
      .map(
        (e) =>
          `${e.subject} in ${e.daysUntil} day${e.daysUntil === 1 ? '' : 's'}` +
          (e.pendingTopics ? ` (${e.pendingTopics} topics pending)` : ''),
      )
      .join('; ')
    parts.push(`Upcoming exams — ${ex}.`)
  }

  if (parts.length === 0) {
    return 'Student context — no recent well-being, session, or exam data provided.'
  }
  return parts.join(' ')
}
