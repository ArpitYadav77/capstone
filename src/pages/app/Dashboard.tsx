import { useMemo, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, CalendarClock, HeartHandshake, HeartPulse, LifeBuoy, Radio } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import {
  analyticsService,
  sessionService,
  wellbeingService,
  moodLabel,
  STRESS_LABELS,
  examPlannerService,
  daysUntil,
  prepProgress,
} from '@/services'
import { Panel } from '@/components/ui/Panel'
import { Button } from '@/components/ui/Button'
import { Stat } from '@/components/ui/Stat'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { AreaLineChart } from '@/components/charts/AreaLineChart'
import { fadeUp, staggerContainer } from '@/lib/motion'
import { cn } from '@/lib/cn'

/** Grid item wrapper: staggered fade-up entrance (hover handled by the cards). */
function Tile({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={fadeUp} className={className}>
      {children}
    </motion.div>
  )
}

function loadBand(load: number): string {
  if (load < 40) return 'LOW'
  if (load < 70) return 'MODERATE'
  return 'ELEVATED'
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function Dashboard() {
  const { user } = useAuth()
  const uid = user!.id
  const navigate = useNavigate()

  const week = useMemo(() => analyticsService.get7Day(uid), [uid])
  const sessions = useMemo(() => sessionService.listSessions(uid), [uid])
  const checkins = useMemo(() => wellbeingService.list(uid), [uid])
  const upcomingExams = useMemo(
    () => examPlannerService.list(uid).filter((e) => daysUntil(e.date) >= 0).slice(0, 3),
    [uid],
  )
  const latest = sessions[0]
  const latestCheckIn = checkins[0]

  const currentLoad = latest?.avgLoad ?? week.avgLoad
  const currentAttention = latest?.avgAttention ?? week.avgAttention

  return (
    <motion.div
      className="mx-auto max-w-5xl"
      variants={staggerContainer}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={fadeUp} className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Wellbeing</Eyebrow>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
            How you&apos;re doing
          </h1>
          {week.isDemo && (
            <p className="mt-2 text-sm text-ink-soft">
              Showing sample data — start a check-in to see your own.
            </p>
          )}
        </div>
        <Button onClick={() => navigate('/app/session')} leftIcon={<Radio className="h-4 w-4" />}>
          Start a check-in
        </Button>
      </motion.div>

      <motion.div variants={staggerContainer} className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile>
          <Stat label="Cognitive Load" value={loadBand(currentLoad)} accent="warm" hint={`${currentLoad} / 100`} />
        </Tile>
        <Tile>
          <Stat label="Attention Stability" value={`${currentAttention}%`} accent="green" />
        </Tile>
        <Tile>
          <Stat label="Sessions · 7d" value={week.totalSessions} accent="cyan" />
        </Tile>
        <Tile>
          <Stat label="Focus · 7d" value={`${week.focusMinutes}m`} accent="plain" />
        </Tile>
      </motion.div>

      <motion.div variants={staggerContainer} className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Tile>
          <Panel chart className="h-full p-6">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
              Estimated load · last 7 days
            </p>
            <span className="text-[12px] text-ink-muted">
              trend {week.loadTrend > 0 ? '+' : ''}
              {week.loadTrend}%
            </span>
          </div>
          <div className="mt-3">
            <AreaLineChart
              data={week.summaries.map((s) => ({ date: s.date, load: s.avgLoad, attention: s.avgAttention }))}
              yMax={100}
              height={150}
              ariaLabel="Estimated cognitive load, last 7 days"
              series={[{ key: 'load', color: '#12AFC2', label: 'Cognitive Load', fill: true }]}
              tooltipFields={[
                { key: 'load', label: 'Cognitive Load', color: '#12AFC2' },
                { key: 'attention', label: 'Attention', unit: '%', color: '#55B889' },
              ]}
            />
          </div>
          </Panel>
        </Tile>

        <Tile>
          <Panel interactive className="h-full p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
            Recent sessions
          </p>
          <div className="mt-4 space-y-2.5">
            {sessions.length === 0 ? (
              <p className="text-sm text-ink-muted">No sessions yet.</p>
            ) : (
              sessions.slice(0, 4).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-sm">
                  <span className="text-ink-soft">
                    {new Date(s.startedAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <span className="font-mono text-ink-muted">{formatDuration(s.durationSec)}</span>
                  <span className="text-teal">load {s.avgLoad}</span>
                </div>
              ))
            )}
          </div>
          <button
            onClick={() => navigate('/app/analytics')}
            className="mt-5 inline-flex items-center gap-1.5 text-sm text-teal hover:text-[#0f9aab]"
          >
            View analytics <ArrowRight className="h-3.5 w-3.5" />
          </button>
          </Panel>
        </Tile>
      </motion.div>

      {/* Well-being check-ins */}
      <motion.div variants={fadeUp} className="mt-4">
        <Panel interactive className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal/10 text-teal">
                <HeartPulse className="h-[18px] w-[18px]" strokeWidth={1.7} />
              </span>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  Well-being
                </p>
                <h2 className="font-display text-lg font-semibold text-ink">How you&apos;ve been feeling</h2>
              </div>
            </div>
            <Button size="sm" variant="secondary" onClick={() => navigate('/app/session')}>
              New check-in
            </Button>
          </div>

          {latestCheckIn ? (
            <div className="mt-5 space-y-2.5">
              {checkins.slice(0, 4).map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-ink-soft">
                    {new Date(c.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                      {c.phase === 'PRE' ? 'before' : 'after'}
                    </span>
                  </span>
                  <span className="text-ink">{moodLabel(c.mood)}</span>
                  <span className="text-ink-muted">stress {STRESS_LABELS[c.stress].toLowerCase()}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-ink-muted">
              No check-ins yet. Add one before your next study session to track how you feel.
            </p>
          )}
        </Panel>
      </motion.div>

      {/* Upcoming exams */}
      <motion.div variants={fadeUp} className="mt-4">
        <Panel interactive className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal/10 text-teal">
                <CalendarClock className="h-[18px] w-[18px]" strokeWidth={1.7} />
              </span>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Exams</p>
                <h2 className="font-display text-lg font-semibold text-ink">Upcoming exams</h2>
              </div>
            </div>
            <button
              onClick={() => navigate('/app/exam-planner')}
              className="inline-flex items-center gap-1.5 text-sm text-teal hover:text-[#0f9aab]"
            >
              Open planner <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {upcomingExams.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">
              No upcoming exams. Add one in the planner to get a daily study plan.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {upcomingExams.map((e) => {
                const d = daysUntil(e.date)
                return (
                  <div key={e.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-ink">{e.subject}</span>
                    <span className="flex items-center gap-3">
                      <span className="text-ink-muted">{prepProgress(e)}% ready</span>
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]',
                          d <= 3 ? 'bg-warm/10 text-warm' : 'bg-teal/10 text-teal',
                        )}
                      >
                        {d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `${d}d`}
                      </span>
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </Panel>
      </motion.div>

      {/* Reflect & support */}
      <motion.div variants={staggerContainer} className="mt-4 grid gap-4 sm:grid-cols-2">
        <Tile>
          <button
            onClick={() => navigate('/app/wellbeing-check')}
            className="interactive-card group block h-full w-full rounded-card border border-line bg-card p-6 text-left shadow-card"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal/10 text-teal">
              <HeartHandshake className="h-[18px] w-[18px]" strokeWidth={1.7} />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold text-ink">Wellbeing check</h2>
            <p className="mt-1 text-sm text-ink-soft">
              A six-question reflection on how you&apos;ve been — private, and never a diagnosis.
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 text-sm text-teal">
              Take a moment <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          </button>
        </Tile>
        <Tile>
          <button
            onClick={() => navigate('/app/safety')}
            className="interactive-card group block h-full w-full rounded-card border border-line bg-card p-6 text-left shadow-card"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-positive/10 text-positive">
              <LifeBuoy className="h-[18px] w-[18px]" strokeWidth={1.7} />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold text-ink">Support &amp; resources</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Trusted contacts, campus services, and recovery activities — there when you need them.
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 text-sm text-teal">
              Find support <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          </button>
        </Tile>
      </motion.div>
    </motion.div>
  )
}
