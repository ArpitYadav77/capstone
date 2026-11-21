import { describe, expect, it } from 'vitest'
import { buildAssistantContext } from './assistantContext'

describe('buildAssistantContext', () => {
  it('returns a clear fallback when nothing is provided', () => {
    expect(buildAssistantContext({})).toMatch(/no recent/i)
  })

  it('includes mood and stress', () => {
    const s = buildAssistantContext({ mood: 'ANXIOUS', stress: 4 })
    expect(s).toMatch(/anxious/i)
    expect(s).toContain('4/5')
  })

  it('includes recent session and upcoming exams (capped at 3)', () => {
    const s = buildAssistantContext({
      recentSession: { avgAttention: 72, avgLoad: 61 },
      upcomingExams: [
        { subject: 'Chem', daysUntil: 5, pendingTopics: 3 },
        { subject: 'Physics', daysUntil: 11, pendingTopics: 0 },
        { subject: 'Bio', daysUntil: 14, pendingTopics: 2 },
        { subject: 'Math', daysUntil: 20, pendingTopics: 1 },
      ],
    })
    expect(s).toContain('attention 72%')
    expect(s).toContain('Chem in 5 days (3 topics pending)')
    expect(s).toContain('Physics in 11 days')
    expect(s).not.toContain('Math') // capped at 3
  })
})
