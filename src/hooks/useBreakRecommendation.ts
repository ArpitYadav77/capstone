/**
 * useBreakRecommendation — drives the break engine from a live session.
 *
 * Maintains a rolling window of CV samples, runs the pure `evaluateBreak` engine,
 * and enforces a cooldown so the student is never spammed. Fires at most one
 * notification per recommendation (respecting the user's alert setting).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DEFAULT_BREAK_CONFIG,
  evaluateBreak,
  type BreakConfig,
  type BreakRecommendation,
  type BreakType,
  type EngineSample,
} from '@/services/breakEngine'
import { notificationService, settingsService } from '@/services'
import type { NeoMetrics } from '@/services/neoTypes'
import type { Scale5 } from '@/services'

interface Options {
  userId: string
  running: boolean
  cameraActive: boolean
  elapsedSec: number
  metrics: NeoMetrics | null
  perceivedStress?: Scale5
  cooldownSec?: number
  windowSec?: number
  config?: BreakConfig
}

export function useBreakRecommendation({
  userId,
  running,
  cameraActive,
  elapsedSec,
  metrics,
  perceivedStress,
  cooldownSec = 120,
  windowSec = 90,
  config = DEFAULT_BREAK_CONFIG,
}: Options) {
  const bufferRef = useRef<EngineSample[]>([])
  const cooldownUntilRef = useRef(0)
  const currentTypeRef = useRef<BreakType | null>(null)
  const [recommendation, setRecommendation] = useState<BreakRecommendation | null>(null)

  // Reset everything whenever a session stops/starts.
  useEffect(() => {
    if (!running) {
      bufferRef.current = []
      cooldownUntilRef.current = 0
      currentTypeRef.current = null
      setRecommendation(null)
    }
  }, [running])

  useEffect(() => {
    if (!running) return

    // Append the latest sample (camera metrics only) and trim the window.
    if (cameraActive && metrics) {
      bufferRef.current.push({
        t: elapsedSec,
        attention: metrics.attentionScore,
        fatigue: metrics.fatigueIndicator,
      })
      const cutoff = elapsedSec - windowSec
      bufferRef.current = bufferRef.current.filter((s) => s.t >= cutoff)
    }

    // Respect the cooldown window.
    if (elapsedSec < cooldownUntilRef.current) return

    const rec = evaluateBreak(
      { samples: bufferRef.current, elapsedSec, perceivedStress, cameraActive },
      config,
    )

    // Only update state when the recommendation actually changes.
    if (rec && rec.type !== currentTypeRef.current) {
      currentTypeRef.current = rec.type
      setRecommendation(rec)
      cooldownUntilRef.current = elapsedSec + cooldownSec
      if (settingsService.get(userId).notifications.loadAlerts) {
        notificationService.add(userId, {
          title: rec.title,
          body: `${rec.reason} ${rec.action}`,
          type: 'alert',
        })
      }
    }
  }, [metrics, elapsedSec, running, cameraActive, perceivedStress, userId, cooldownSec, windowSec, config])

  const dismiss = useCallback(() => {
    setRecommendation(null)
    currentTypeRef.current = null
    cooldownUntilRef.current = elapsedSec + cooldownSec
  }, [elapsedSec, cooldownSec])

  return { recommendation, dismiss }
}
