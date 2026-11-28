import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarHeart, Check, Flame, NotebookPen, Trash2 } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { moodService, moodStreak, dailyMoodSeries, MOODS, moodLabel } from '@/services'
import type { Mood } from '@/services'
import { Panel } from '@/components/ui/Panel'
import { Button } from '@/components/ui/Button'
import { Stat } from '@/components/ui/Stat'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { AreaLineChart } from '@/components/charts/AreaLineChart'
import { fadeUp, staggerContainer } from '@/lib/motion'
import { cn } from '@/lib/cn'

function lastNDays(n: number): string[] {
  const out: string[] = []
  const p = (x: number) => String(x).padStart(2, '0')
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    out.push(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`)
  }
  return out
}

export function Mood() {
  const { user } = useAuth()
  const uid = user!.id
  const [version, setVersion] = useState(0)
  const [mood, setMood] = useState<Mood | null>(null)
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState(false)

  const entries = useMemo(() => moodService.list(uid), [uid, version])
  const streak = useMemo(() => moodStreak(entries), [entries])
  const series = useMemo(
    () => dailyMoodSeries(entries, lastNDays(14)).filter((d) => d.count > 0).map((d) => ({ date: d.date, mood: d.score })),
    [entries],
  )

  const log = () => {
    if (!mood) return
    moodService.add(uid, mood, note)
    setMood(null)
    setNote('')
    setSaved(true)
    setVersion((v) => v + 1)
    window.setTimeout(() => setSaved(false), 2500)
  }

  return (
    <motion.div className="mx-auto max-w-4xl" variants={staggerContainer} initial="hidden" animate="show">
      <motion.div variants={fadeUp}>
        <Eyebrow>Mood</Eyebrow>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
          How are you feeling?
        </h1>
        <p className="mt-2 max-w-xl text-sm text-ink-soft">
          A quick daily check-in with yourself. Add a note if you&apos;d like — it stays private on this device.
        </p>
      </motion.div>

      {/* Quick log */}
      <motion.div variants={fadeUp} className="mt-6">
        <Panel className="p-6">
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <button
                key={m.value}
                type="button"
                aria-pressed={mood === m.value}
                onClick={() => setMood(m.value)}
                className={cn(
                  'rounded-full border px-3.5 py-2 text-sm transition-colors',
                  mood === m.value
                    ? 'border-teal bg-teal text-white'
                    : 'border-line bg-card text-ink-soft hover:border-teal/40 hover:text-ink',
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
          <label className="mt-4 block">
            <span className="mb-2 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft">
              <NotebookPen className="h-3.5 w-3.5" /> Journal (optional)
            </span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="What's on your mind today?"
              className="w-full rounded-xl border border-line bg-card px-4 py-2.5 text-[15px] leading-relaxed text-ink placeholder:text-ink-muted outline-none transition-colors focus:border-teal/60 focus:ring-2 focus:ring-teal/15"
            />
          </label>
          <div className="mt-4 flex items-center gap-3">
            <Button size="sm" onClick={log} disabled={!mood} leftIcon={<Check className="h-4 w-4" />}>
              Log mood
            </Button>
            {saved && <span className="text-sm text-positive">Saved — thanks for checking in.</span>}
          </div>
        </Panel>
      </motion.div>

      {/* Stats */}
      <motion.div variants={staggerContainer} className="mt-4 grid grid-cols-3 gap-4">
        <motion.div variants={fadeUp}>
          <Stat label="Entries" value={entries.length} accent="teal" icon={CalendarHeart} />
        </motion.div>
        <motion.div variants={fadeUp}>
          <Stat label="Day streak" value={streak} accent="warm" icon={Flame} />
        </motion.div>
        <motion.div variants={fadeUp}>
          <Stat
            label="Logged today"
            value={moodService.loggedToday(uid) ? 'Yes' : 'Not yet'}
            accent={moodService.loggedToday(uid) ? 'green' : 'charcoal'}
            icon={Check}
          />
        </motion.div>
      </motion.div>

      {/* Trend */}
      <motion.div variants={fadeUp} className="mt-4">
        <Panel chart className="p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Mood trend · last 14 days</p>
          {series.length >= 2 ? (
            <div className="mt-3">
              <AreaLineChart
                data={series}
                yMax={5}
                height={180}
                ariaLabel="Mood valence over the last 14 days"
                series={[{ key: 'mood', color: '#FF6B58', label: 'Mood', fill: true }]}
                tooltipFields={[{ key: 'mood', label: 'Mood', unit: '/5', color: '#FF6B58' }]}
              />
            </div>
          ) : (
            <p className="mt-4 text-sm text-ink-muted">Log your mood on at least two days to see your trend.</p>
          )}
        </Panel>
      </motion.div>

      {/* History */}
      <motion.div variants={fadeUp} className="mt-4">
        <Panel className="p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Recent entries</p>
          {entries.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">No entries yet — log how you&apos;re feeling above.</p>
          ) : (
            <div className="mt-4 divide-y divide-line">
              {entries.slice(0, 10).map((e) => (
                <div key={e.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-ink">{moodLabel(e.mood)}</span>
                      <span className="text-[12px] text-ink-muted">
                        {new Date(e.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        {' · '}
                        {new Date(e.createdAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                      </span>
                    </p>
                    {e.note && <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">{e.note}</p>}
                  </div>
                  <button
                    onClick={() => { moodService.remove(uid, e.id); setVersion((v) => v + 1) }}
                    aria-label="Delete entry"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </motion.div>
    </motion.div>
  )
}
