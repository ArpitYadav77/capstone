import { useState } from 'react'
import { Check } from 'lucide-react'
import { wellbeingService, MOODS, STRESS_LABELS } from '@/services'
import type { CheckInPhase, Mood, Scale5 } from '@/services'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

interface CheckInFormProps {
  userId: string
  phase: CheckInPhase
  /** Links a POST check-in to its saved session. */
  sessionId?: string
  /** Called after a successful submit. */
  onDone?: () => void
  /** Allow the user to skip (PRE only). */
  onSkip?: () => void
  className?: string
}

const SCALE: Scale5[] = [1, 2, 3, 4, 5]

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft">{label}</p>
      {children}
    </div>
  )
}

function MoodPicker({ value, onChange }: { value: Mood | null; onChange: (m: Mood) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {MOODS.map((m) => (
        <button
          key={m.value}
          type="button"
          aria-pressed={value === m.value}
          onClick={() => onChange(m.value)}
          className={cn(
            'rounded-full border px-3 py-1.5 text-[13px] transition-colors',
            value === m.value
              ? 'border-teal bg-teal text-white'
              : 'border-line bg-card text-ink-soft hover:border-teal/40 hover:text-ink',
          )}
        >
          {m.label}
        </button>
      ))}
    </div>
  )
}

function ScalePicker({
  value,
  onChange,
  ariaLabel,
}: {
  value: Scale5 | null
  onChange: (n: Scale5) => void
  ariaLabel: string
}) {
  return (
    <div>
      <div className="flex gap-2" role="group" aria-label={ariaLabel}>
        {SCALE.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            onClick={() => onChange(n)}
            className={cn(
              'h-10 flex-1 rounded-xl border text-sm font-medium transition-colors',
              value === n
                ? 'border-teal bg-teal text-white'
                : 'border-line bg-card text-ink-soft hover:border-teal/40 hover:text-ink',
            )}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-ink-muted">
        <span>1 · {STRESS_LABELS[1]}</span>
        <span>5 · {STRESS_LABELS[5]}</span>
      </div>
      {value && <p className="mt-1 text-[12px] text-ink-soft">{STRESS_LABELS[value]}</p>}
    </div>
  )
}

/** Compact pre/post study-session well-being check-in. */
export function CheckInForm({ userId, phase, sessionId, onDone, onSkip, className }: CheckInFormProps) {
  const isPre = phase === 'PRE'
  const [mood, setMood] = useState<Mood | null>(null)
  const [stress, setStress] = useState<Scale5 | null>(null)
  const [tiredness, setTiredness] = useState<Scale5 | null>(null)
  const [satisfaction, setSatisfaction] = useState<Scale5 | null>(null)
  const [subject, setSubject] = useState('')
  const [exam, setExam] = useState('')
  const [objective, setObjective] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const submit = () => {
    setError(null)
    try {
      if (isPre) {
        wellbeingService.addPre(userId, {
          mood: mood as Mood,
          stress: stress as Scale5,
          subject,
          exam,
          objective,
        })
      } else {
        wellbeingService.addPost(userId, {
          mood: mood as Mood,
          stress: stress as Scale5,
          tiredness: tiredness as Scale5,
          satisfaction: satisfaction as Scale5,
          sessionId,
        })
      }
      setDone(true)
      onDone?.()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  if (done) {
    return (
      <div className={cn('flex items-center gap-2 text-sm text-positive', className)}>
        <Check className="h-4 w-4" /> Check-in saved. Thanks for sharing.
      </div>
    )
  }

  return (
    <div className={cn('space-y-5', className)}>
      <Field label="How are you feeling?">
        <MoodPicker value={mood} onChange={setMood} />
      </Field>

      <Field label="Stress level (1–5)">
        <ScalePicker value={stress} onChange={setStress} ariaLabel="Stress level" />
      </Field>

      {isPre ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="mb-2 block font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft">
              Subject (optional)
            </span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Calculus"
              className="h-11 w-full rounded-xl border border-line bg-card px-4 text-[15px] text-ink placeholder:text-ink-muted outline-none transition-colors focus:border-teal/60 focus:ring-2 focus:ring-teal/15"
            />
          </label>
          <label className="block">
            <span className="mb-2 block font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft">
              Upcoming exam (optional)
            </span>
            <input
              value={exam}
              onChange={(e) => setExam(e.target.value)}
              placeholder="e.g. Midterm"
              className="h-11 w-full rounded-xl border border-line bg-card px-4 text-[15px] text-ink placeholder:text-ink-muted outline-none transition-colors focus:border-teal/60 focus:ring-2 focus:ring-teal/15"
            />
          </label>
          <label className="block">
            <span className="mb-2 block font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft">
              Objective (optional)
            </span>
            <input
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="e.g. Finish ch. 4"
              className="h-11 w-full rounded-xl border border-line bg-card px-4 text-[15px] text-ink placeholder:text-ink-muted outline-none transition-colors focus:border-teal/60 focus:ring-2 focus:ring-teal/15"
            />
          </label>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Tiredness (1–5)">
            <ScalePicker value={tiredness} onChange={setTiredness} ariaLabel="Tiredness" />
          </Field>
          <Field label="Session satisfaction (1–5)">
            <ScalePicker value={satisfaction} onChange={setSatisfaction} ariaLabel="Satisfaction" />
          </Field>
        </div>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="flex items-center gap-3">
        <Button size="sm" onClick={submit}>
          Save check-in
        </Button>
        {isPre && onSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="text-sm text-ink-soft transition-colors hover:text-ink"
          >
            Skip
          </button>
        )}
      </div>
    </div>
  )
}
