import { useState } from 'react'
import type { GoalOutcome, SessionRecord } from '@/services/types'
import { Button } from '@/components/ui/Button'

export function FocusSummary({ record, onSave }: { record: SessionRecord; onSave: (value: GoalOutcome) => void }) {
  const [outcome, setOutcome] = useState<GoalOutcome | ''>('')
  const plan = record.focusPlan
  if (!plan) return null
  const mins = Math.floor(record.durationSec / 60)
  const secs = String(record.durationSec % 60).padStart(2, '0')
  return <div className="mt-6 rounded-xl border border-line bg-card-soft p-4 sm:p-5">
    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal">Focus plan · {plan.category}</p>
    <h2 className="mt-2 break-words font-display text-lg font-semibold text-ink">{plan.title || 'Focus session'}</h2>
    <p className="mt-2 text-sm text-ink-soft">Planned {plan.plannedMinutes} min · Actual {mins}:{secs} · {plan.subtasks.filter((task) => task.completed).length}/{plan.subtasks.length} subtasks complete</p>
    {plan.subtasks.length > 0 && <ul className="mt-3 space-y-1 text-sm text-ink-soft">{plan.subtasks.map((task) => <li key={task.id} className="break-words">{task.completed ? '✓' : '○'} {task.title}</li>)}</ul>}
    {plan.title && (plan.outcome ? <p className="mt-4 text-sm font-medium text-teal">Goal outcome: {plan.outcome}</p> : <fieldset className="mt-5"><legend className="text-sm font-medium text-ink">How did your goal go?</legend>
      <div className="mt-3 flex flex-wrap gap-3">{(['Completed', 'Partially Completed', 'Not Completed'] as const).map((value) => <label key={value} className="inline-flex items-center gap-2 text-sm text-ink-soft"><input type="radio" name="goal-outcome" value={value} checked={outcome === value} onChange={() => setOutcome(value)} className="accent-teal" />{value}</label>)}</div>
      <Button size="sm" className="mt-4" disabled={!outcome} onClick={() => { if (outcome) onSave(outcome) }}>Save outcome</Button>
    </fieldset>)}
  </div>
}
