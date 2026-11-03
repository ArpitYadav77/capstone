import { Plus, Trash2 } from 'lucide-react'
import type { FocusPlan, SessionCategory } from '@/services/types'
import { makeId } from '@/services/storageService'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Panel } from '@/components/ui/Panel'
import { cn } from '@/lib/cn'

const categories: SessionCategory[] = ['Study', 'Coding', 'Work', 'Other']
const fieldClass = 'h-11 w-full rounded-xl border border-line bg-card px-4 text-sm text-ink focus:border-teal/60 focus:outline-none focus:ring-2 focus:ring-teal/15'

interface Props {
  plan: FocusPlan
  onChange: (plan: FocusPlan) => void
  running: boolean
  durationChoice: string
  onDurationChoice: (value: string) => void
  customDuration: string
  onCustomDuration: (value: string) => void
  durationError: boolean
}

export function FocusPlanPanel({ plan, onChange, running, durationChoice, onDurationChoice, customDuration, onCustomDuration, durationError }: Props) {
  const updateTask = (id: string, patch: Partial<FocusPlan['subtasks'][number]>) =>
    onChange({ ...plan, subtasks: plan.subtasks.map((task) => task.id === id ? { ...task, ...patch } : task) })
  const completed = plan.subtasks.filter((task) => task.completed).length

  return (
    <Panel className="mt-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal">{running ? 'Your focus' : 'Focus plan · optional'}</p>
          <h2 className="mt-2 font-display text-xl font-semibold text-ink">{running ? (plan.title || 'Focus session') : 'Set an intention'}</h2>
        </div>
        {running && <span className="rounded-full bg-teal-soft px-3 py-1 text-xs font-medium text-teal">{plan.category}</span>}
      </div>
      {!running && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Input label="Primary goal (optional)" id="focus-goal" value={plan.title ?? ''} maxLength={160} placeholder="What would you like to accomplish?" onChange={(e) => onChange({ ...plan, title: e.target.value })} /></div>
          <label className="block"><span className="mb-2 block font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft">Session type</span>
            <select className={fieldClass} value={plan.category} onChange={(e) => onChange({ ...plan, category: e.target.value as SessionCategory })}>{categories.map((category) => <option key={category}>{category}</option>)}</select>
          </label>
          <label className="block"><span className="mb-2 block font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft">Planned duration</span>
            <select className={fieldClass} value={durationChoice} onChange={(e) => onDurationChoice(e.target.value)}><option value="25">25 minutes</option><option value="45">45 minutes</option><option value="60">60 minutes</option><option value="custom">Custom</option></select>
          </label>
          {durationChoice === 'custom' && <div className="sm:col-span-2"><Input label="Custom duration in minutes (1–1440)" id="custom-duration" type="number" min={1} max={1440} step={1} value={customDuration} onChange={(e) => onCustomDuration(e.target.value)} aria-invalid={durationError} aria-describedby={durationError ? 'duration-error' : undefined} />{durationError && <p id="duration-error" role="alert" className="mt-2 text-sm text-danger">Enter a whole number from 1 to 1440 minutes.</p>}</div>}
        </div>
      )}
      <div className="mt-5 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-medium text-ink">Subtasks <span className="font-normal text-ink-muted">{running ? `· ${completed}/${plan.subtasks.length} complete` : '· optional'}</span></h3>
          {!running && <Button size="sm" variant="ghost" onClick={() => onChange({ ...plan, subtasks: [...plan.subtasks, { id: makeId(), title: '', completed: false }] })} leftIcon={<Plus className="h-4 w-4" />}>Add</Button>}
        </div>
        {plan.subtasks.length === 0 && <p className="mt-2 text-sm text-ink-muted">{running ? 'No subtasks added.' : 'Break your goal into smaller steps if you like.'}</p>}
        <ul className="mt-2 space-y-2">{plan.subtasks.map((task, index) => (
          <li key={task.id} className="flex items-center gap-2">
            <input type="checkbox" checked={task.completed} onChange={(e) => updateTask(task.id, { completed: e.target.checked })} aria-label={`${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${task.title || `subtask ${index + 1}`}`} className="h-4 w-4 shrink-0 accent-teal focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal" />
            {running ? <span className={cn('min-w-0 break-words text-sm text-ink', task.completed && 'text-ink-muted line-through')}>{task.title}</span> : <><input className={fieldClass} value={task.title} maxLength={160} aria-label={`Subtask ${index + 1}`} placeholder="Add a small step" onChange={(e) => updateTask(task.id, { title: e.target.value })} /><button type="button" className="rounded-lg p-2 text-ink-muted hover:text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal" aria-label={`Remove subtask ${index + 1}`} onClick={() => onChange({ ...plan, subtasks: plan.subtasks.filter((item) => item.id !== task.id) })}><Trash2 className="h-4 w-4" /></button></>}
          </li>
        ))}</ul>
      </div>
    </Panel>
  )
}
