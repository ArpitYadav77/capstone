import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Play, Square, ShieldCheck, Camera, Cpu, Send, CameraOff, Loader2 } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { recommendationService, sessionService, settingsService } from '@/services'
import type { FocusPlan, GoalOutcome, Measurement, Recommendation, SessionRecord } from '@/services'
import type { NeoMetrics, PerceptionMode } from '@/services/neoTypes'
import { neoApi } from '@/services/neoApi'
import { useBrowserCV } from '@/cv/useBrowserCV'
import { Panel } from '@/components/ui/Panel'
import { FocusPlanPanel } from '@/components/ui/FocusPlanPanel'
import { FocusSummary } from '@/components/ui/FocusSummary'
import { Button } from '@/components/ui/Button'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Stat } from '@/components/ui/Stat'
import { TrendBars } from '@/components/ui/TrendBars'
import { AnimatedNumber } from '@/components/ui/AnimatedNumber'
import { cn } from '@/lib/cn'

function fmt(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

/** Map a live NeoMetrics sample onto the existing Measurement model. */
function metricToMeasurement(m: NeoMetrics): Measurement {
  return {
    t: m.timestamp,
    cognitiveLoad: clamp(100 - m.attentionScore),
    attentionStability: clamp(m.attentionScore),
    confidence: m.faceDetected ? 0.85 : 0.4,
  }
}

const STATUS_COLOR: Record<NeoMetrics['status'], string> = {
  FOCUSED: 'text-positive',
  DISTRACTED: 'text-teal',
  FATIGUED: 'text-warm',
}

function pickRecommendation(status: NeoMetrics['status']): Recommendation {
  const list = recommendationService.list()
  const id = status === 'FATIGUED' ? 'rec-gaze' : 'rec-journal'
  return list.find((r) => r.id === id) ?? list[0]
}

export function LiveSession() {
  const { user } = useAuth()
  const uid = user!.id
  const navigate = useNavigate()

  const [mode, setMode] = useState<PerceptionMode>(() =>
    settingsService.get(uid).session.demoPerception ? 'DEMO' : 'LIVE',
  )
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [demoCurrent, setDemoCurrent] = useState<Measurement | null>(null)
  const [summary, setSummary] = useState<SessionRecord | null>(() =>
    sessionService.listSessions(uid).find((record) => record.finalizationPending || (!!record.focusPlan?.title && !record.focusPlan.outcome)) ?? null,
  )
  const [interrupted, setInterrupted] = useState(() => !!sessionService.getCurrent(uid))
  const [planEnabled, setPlanEnabled] = useState(false)
  const [plan, setPlan] = useState<FocusPlan>({ title: '', category: 'Study', plannedMinutes: 25, subtasks: [] })
  const [durationChoice, setDurationChoice] = useState('25')
  const [customDuration, setCustomDuration] = useState('')
  const [durationError, setDurationError] = useState(false)
  const [storageError, setStorageError] = useState<string | null>(null)
  const [history, setHistory] = useState<number[]>([])
  const [deviceMsg, setDeviceMsg] = useState<string | null>(null)

  const samplesRef = useRef<Measurement[]>([])
  const intervalRef = useRef<number | null>(null)
  const liveMetricsRef = useRef<NeoMetrics | null>(null)
  const activeSessionIdRef = useRef<string | null>(null)

  // The summary replaces the video element. Stop the stream while it is absent
  // and reinitialize it when the monitor is shown again.
  const cv = useBrowserCV(mode === 'LIVE' && !summary)

  // Keep a ref of the latest metric + a rolling attention timeline.
  useEffect(() => {
    liveMetricsRef.current = cv.metrics
    if (cv.metrics) setHistory((h) => [...h, cv.metrics!.attentionScore].slice(-60))
  }, [cv.metrics])

  useEffect(() => {
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current)
    }
  }, [])

  const start = () => {
    if (activeSessionIdRef.current) return
    const minutes = Number(durationChoice === 'custom' ? customDuration : durationChoice)
    if (planEnabled && (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)) {
      setDurationError(true)
      return
    }
    setDurationError(false)
    setStorageError(null)
    const focusPlan = planEnabled ? {
      ...plan, title: plan.title?.trim() || undefined, plannedMinutes: minutes,
      subtasks: plan.subtasks.map((task) => ({ ...task, title: task.title.trim() })).filter((task) => task.title),
    } : undefined
    try {
      const current = sessionService.startSession(uid, focusPlan)
      if (sessionService.getCurrent(uid)?.id !== current.id) throw new Error('Local storage is unavailable.')
      activeSessionIdRef.current = current.id
    } catch {
      setStorageError('Could not start the session because local storage is unavailable.')
      return
    }
    const startedAt = sessionService.getCurrent(uid)!.startedAt
    if (focusPlan) setPlan(focusPlan)
    setInterrupted(false)
    samplesRef.current = []
    setSummary(null)
    setElapsed(0)
    setRunning(true)

    if (mode === 'DEMO') {
      const first = sessionService.generateSample(0)
      samplesRef.current.push(first)
      setDemoCurrent(first)
    } else {
      neoApi.startMonitoring().catch(() => undefined) // best-effort (backend optional)
    }

    let e = 0
    intervalRef.current = window.setInterval(() => {
      e = Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
      setElapsed(e)
      if (mode === 'DEMO') {
        const m = sessionService.generateSample(e)
        samplesRef.current.push(m)
        setDemoCurrent(m)
      } else if (liveMetricsRef.current) {
        samplesRef.current.push(metricToMeasurement(liveMetricsRef.current))
      }
    }, 1000)
  }

  const stop = () => {
    const sessionId = activeSessionIdRef.current
    if (!sessionId) return
    try {
      const record = sessionService.endSession(uid, samplesRef.current, sessionId)
      if (intervalRef.current) window.clearInterval(intervalRef.current)
      intervalRef.current = null
      activeSessionIdRef.current = null
      setRunning(false)
      if (mode === 'LIVE') neoApi.stopMonitoring().catch(() => undefined)
      setSummary(record)
      setStorageError(null)
    } catch {
      setStorageError('The session could not be fully saved. Check browser storage and try ending it again.')
    }
  }

  const updatePlan = (next: FocusPlan) => {
    if (running && activeSessionIdRef.current) {
      try {
        sessionService.updateCurrentPlan(uid, activeSessionIdRef.current, next)
        setStorageError(null)
      } catch {
        setStorageError('The checklist could not be saved. Check browser storage and try again.')
        return
      }
    }
    setPlan(next)
  }

  const saveOutcome = (outcome: GoalOutcome) => {
    if (!summary) return
    try {
      setSummary(sessionService.confirmOutcome(uid, summary.id, outcome))
      setStorageError(null)
    } catch {
      setStorageError('The outcome could not be saved. Check browser storage and try again.')
    }
  }

  const sendBreak = async () => {
    try {
      await neoApi.command('BREAK')
      setDeviceMsg('Sent BREAK to NEO device.')
    } catch (err) {
      setDeviceMsg((err as Error).message)
    }
    window.setTimeout(() => setDeviceMsg(null), 3000)
  }

  const m = cv.metrics
  const recommendation = m && m.status !== 'FOCUSED' ? pickRecommendation(m.status) : null

  const cameraLabel: Record<typeof cv.status, string> = {
    idle: 'Camera idle',
    requesting: 'Requesting camera…',
    loading: 'Loading face model…',
    running: 'Live · processed locally',
    denied: 'Camera permission denied',
    error: cv.error ?? 'Camera error',
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Live session</Eyebrow>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
            NEO monitor
          </h1>
        </div>
        {/* Mode toggle — selecting Live requests the camera */}
        <div className="inline-flex rounded-full border border-line bg-card p-1">
          {(['DEMO', 'LIVE'] as const).map((opt) => (
            <button
              key={opt}
              disabled={running}
              onClick={() => setMode(opt)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm transition-colors disabled:opacity-50',
                mode === opt ? 'bg-teal text-white' : 'text-ink-soft hover:text-ink',
              )}
            >
              {opt === 'DEMO' ? <Cpu className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
              {opt === 'DEMO' ? 'Demo' : 'Live'}
            </button>
          ))}
        </div>
      </div>

      {/* Status strip */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-teal/25 bg-teal/[0.07] px-3 py-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-teal" />
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal">
            {mode === 'DEMO' ? 'Demo Perception · no camera' : 'Live Perception · webcam + MediaPipe (local)'}
          </span>
        </span>
        {mode === 'LIVE' && (
          <span
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em]',
              cv.status === 'running'
                ? 'border-positive/30 bg-positive/[0.08] text-positive'
                : cv.status === 'denied' || cv.status === 'error'
                  ? 'border-warm/30 bg-warm/[0.10] text-warm'
                  : 'border-line bg-card text-ink-soft',
            )}
          >
            {cv.status === 'requesting' || cv.status === 'loading' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : cv.status === 'running' ? (
              <Camera className="h-3.5 w-3.5" />
            ) : (
              <CameraOff className="h-3.5 w-3.5" />
            )}
            {cameraLabel[cv.status]}
          </span>
        )}
      </div>

      {interrupted && !summary && <p role="status" className="mt-4 rounded-xl border border-warm/30 bg-warm/10 p-4 text-sm text-ink-soft">A previous session was interrupted by leaving or refreshing this page. It cannot be resumed or saved; starting a new session replaces it.</p>}
      {storageError && <p role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{storageError}</p>}
      {summary ? (
        <Panel className="mt-6 p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-positive">
            {summary.finalizationPending ? 'Session partially saved' : 'Session saved'}
          </p>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat label="Duration" value={fmt(summary.durationSec)} />
            <Stat label="Avg Load" value={summary.avgLoad} accent="warm" />
            <Stat label="Avg Attention" value={`${summary.avgAttention}%`} accent="green" />
            <Stat label="Confidence" value={summary.avgConfidence.toFixed(2)} accent="cyan" />
          </div>
          {summary.finalizationPending && <p role="alert" className="mt-4 rounded-xl border border-warm/30 bg-warm/10 p-4 text-sm text-ink-soft">The session record was saved, but optional measurements or notifications were not fully saved. This interrupted session cannot be retried after leaving the page.</p>}
          <FocusSummary record={summary} onSave={saveOutcome} />
          <div className="mt-8 flex flex-wrap gap-3">
            <Button disabled={!!summary.focusPlan?.title && !summary.focusPlan.outcome} onClick={() => navigate('/app/dashboard')}>Back to dashboard</Button>
            <Button variant="secondary" disabled={!!summary.focusPlan?.title && !summary.focusPlan.outcome} onClick={() => { setSummary(null); setPlanEnabled(false); setPlan({ title: '', category: 'Study', plannedMinutes: 25, subtasks: [] }); setDurationChoice('25'); setCustomDuration('') }}>
              New session
            </Button>
          </div>
        </Panel>
      ) : (
        <>
          {!running && <label className="mt-5 inline-flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" checked={planEnabled} onChange={(e) => setPlanEnabled(e.target.checked)} className="h-4 w-4 accent-teal" />Add a focus plan</label>}
          {planEnabled && <FocusPlanPanel plan={plan} onChange={updatePlan} running={running} durationChoice={durationChoice} onDurationChoice={(value) => { setDurationChoice(value); setDurationError(false) }} customDuration={customDuration} onCustomDuration={(value) => { setCustomDuration(value); setDurationError(false) }} durationError={durationError} />}
          {/* LIVE camera feed + metrics */}
          {mode === 'LIVE' && (
            <motion.div
              className="mt-6 grid gap-4 lg:grid-cols-2"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Camera feed */}
              <Panel className="relative overflow-hidden p-0">
                <div className="relative aspect-video w-full bg-ink/[0.06]">
                  {/* Video is mirrored for a natural selfie view. */}
                  <video
                    ref={cv.videoRef}
                    muted
                    playsInline
                    autoPlay
                    className="h-full w-full object-cover"
                    style={{ transform: 'scaleX(-1)' }}
                  />
                  {/* Overlays for non-running states */}
                  {cv.status !== 'running' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-card-soft/95 px-6 text-center">
                      {cv.status === 'requesting' && (
                        <>
                          <Camera className="h-6 w-6 text-teal" />
                          <p className="text-sm text-ink-soft">Allow camera access to start the live feed.</p>
                        </>
                      )}
                      {cv.status === 'loading' && (
                        <>
                          <Loader2 className="h-6 w-6 animate-spin text-teal" />
                          <p className="text-sm text-ink-soft">Loading on-device face model…</p>
                        </>
                      )}
                      {cv.status === 'denied' && (
                        <>
                          <CameraOff className="h-6 w-6 text-warm" />
                          <p className="text-sm text-ink-soft">
                            Camera permission was blocked. Allow it in your browser, then retry.
                          </p>
                          <Button size="sm" variant="secondary" onClick={cv.retry}>
                            Retry camera
                          </Button>
                        </>
                      )}
                      {cv.status === 'error' && (
                        <>
                          <CameraOff className="h-6 w-6 text-warm" />
                          <p className="text-sm text-ink-soft">{cv.error}</p>
                          <Button size="sm" variant="secondary" onClick={cv.retry}>
                            Retry
                          </Button>
                        </>
                      )}
                      {cv.status === 'idle' && (
                        <p className="text-sm text-ink-muted">Starting camera…</p>
                      )}
                      {cv.embedded && (cv.status === 'denied' || cv.status === 'error') && (
                        <p className="mt-1 max-w-xs text-[12px] leading-relaxed text-ink-muted">
                          You&apos;re viewing this inside an embedded preview, which blocks the camera.
                          Open <span className="text-teal">{`${location.origin}/app/session`}</span>{' '}
                          in a normal Chrome or Edge tab.
                        </p>
                      )}
                    </div>
                  )}
                  {/* Live badge + face indicator */}
                  {cv.status === 'running' && (
                    <>
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-positive shadow-sm backdrop-blur">
                        <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-positive" /> Live
                      </span>
                      <span
                        className={cn(
                          'absolute right-3 top-3 rounded-full bg-white/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] shadow-sm backdrop-blur',
                          m?.faceDetected ? 'text-positive' : 'text-warm',
                        )}
                      >
                        {m?.faceDetected ? 'Face detected' : 'No face'}
                      </span>
                    </>
                  )}
                </div>
                <p className="px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                  Processed locally · no video is stored
                </p>
              </Panel>

              {/* Metrics */}
              <div className="flex flex-col gap-4">
                <Panel className="p-6">
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                      Attention
                    </p>
                    {m && (
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={m.status}
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 4 }}
                          transition={{ duration: 0.25 }}
                          className={cn('font-mono text-[11px] uppercase tracking-[0.16em]', STATUS_COLOR[m.status])}
                        >
                          {m.status}
                        </motion.span>
                      </AnimatePresence>
                    )}
                  </div>
                  <p className="mt-2 font-display text-5xl font-semibold text-ink">
                    {m ? <AnimatedNumber value={m.attentionScore} /> : '—'}
                    <span className="text-2xl text-ink-muted">/100</span>
                  </p>
                  {history.length > 1 && (
                    <div className="mt-4 h-16">
                      <TrendBars values={history} max={100} highlightLast={false} color="#55B889" />
                    </div>
                  )}
                </Panel>
                <div className="grid grid-cols-2 gap-4">
                  <Stat label="Gaze" value={m ? m.gaze.direction : '—'} accent="cyan" />
                  <Stat label="Blink Rate" value={m ? `${Math.round(m.blinkRate)}/m` : '—'} />
                  <Stat label="Fatigue" value={m ? m.fatigueIndicator : '—'} accent="warm" />
                  <Stat label="Eyes" value={m ? (m.eyes.open ? 'Open' : 'Closed') : '—'} accent="green" />
                </div>
              </div>
            </motion.div>
          )}

          {/* Timer + primary control */}
          <Panel className="mt-4 p-8">
            <div className="flex flex-col items-center text-center">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
                {running ? 'Session in progress' : 'Ready when you are'}
              </p>
              <p className="mt-4 font-mono text-5xl font-medium tabular-nums text-ink">
                {fmt(elapsed)}
              </p>
              {running && planEnabled && <div className="mt-5 w-full max-w-sm text-left">
                <div className="flex justify-between gap-3 text-xs text-ink-soft"><span>Planned time</span><span>{fmt(elapsed)} / {plan.plannedMinutes} min</span></div>
                <progress className="mt-2 h-2 w-full overflow-hidden rounded-full accent-teal" value={Math.min(elapsed, plan.plannedMinutes * 60)} max={plan.plannedMinutes * 60} aria-label="Progress toward planned duration" />
                <p className="mt-2 text-xs text-ink-muted">{elapsed >= plan.plannedMinutes * 60 ? 'Planned time reached. Your session continues until you end it.' : 'Your planned duration is a guide; the session will not stop automatically.'}</p>
              </div>}
              <div className="mt-8">
                {running ? (
                  <Button variant="secondary" onClick={stop} leftIcon={<Square className="h-4 w-4" />}>
                    End session
                  </Button>
                ) : (
                  <Button
                    onClick={start}
                    disabled={mode === 'LIVE' && cv.status !== 'running'}
                    leftIcon={<Play className="h-4 w-4" />}
                  >
                    Start session
                  </Button>
                )}
              </div>
              {mode === 'LIVE' && cv.status !== 'running' && !running && (
                <p className="mt-4 max-w-sm text-[13px] text-ink-muted">
                  The live feed starts automatically. Allow camera access to begin.
                </p>
              )}
            </div>
          </Panel>

          {/* DEMO live readout */}
          {mode === 'DEMO' && running && demoCurrent && (
            <Panel className="mt-4 p-6">
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-soft">Estimated cognitive load</span>
                <span className="font-medium text-warm">{demoCurrent.cognitiveLoad}</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-ink/[0.08]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-positive via-highlight to-warm transition-all duration-500"
                  style={{ width: `${demoCurrent.cognitiveLoad}%` }}
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <Stat label="Attention" value={`${demoCurrent.attentionStability}%`} accent="green" />
                <Stat label="Confidence" value={demoCurrent.confidence.toFixed(2)} accent="cyan" />
              </div>
            </Panel>
          )}

          {/* Recommendation (LIVE, when not focused) */}
          {mode === 'LIVE' && recommendation && (
            <Panel className="mt-4 p-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal">
                Recommendation · {recommendation.category}
              </p>
              <h3 className="mt-3 font-display text-lg font-semibold text-ink">
                {recommendation.title}
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
                {recommendation.description}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button size="sm" onClick={() => recommendationService.complete(uid, recommendation)}>
                  Mark complete
                </Button>
                <Button size="sm" variant="secondary" onClick={sendBreak} leftIcon={<Send className="h-4 w-4" />}>
                  Send BREAK to NEO
                </Button>
                {deviceMsg && <span className="text-[13px] text-ink-soft">{deviceMsg}</span>}
              </div>
            </Panel>
          )}
        </>
      )}
    </div>
  )
}
