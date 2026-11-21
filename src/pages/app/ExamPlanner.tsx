import { useMemo, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarClock,
  CalendarPlus,
  Check,
  GraduationCap,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import {
  examPlannerService,
  buildSchedule,
  daysUntil,
  isOverdue,
  plannerOverview,
  prepProgress,
  validateExam,
} from '@/services'
import type { Exam, ExamInput } from '@/services'
import { Panel } from '@/components/ui/Panel'
import { Button } from '@/components/ui/Button'
import { Stat } from '@/components/ui/Stat'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { fadeUp, staggerContainer } from '@/lib/motion'
import { cn } from '@/lib/cn'

const inputCls =
  'h-11 w-full rounded-xl border border-line bg-card px-4 text-[15px] text-ink placeholder:text-ink-muted outline-none transition-colors focus:border-teal/60 focus:ring-2 focus:ring-teal/15'

const labelCls = 'mb-2 block font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft'

function fmtDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`)
  return Number.isNaN(d.getTime())
    ? dateStr
    : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function Countdown({ exam }: { exam: Exam }) {
  const d = daysUntil(exam.date)
  if (Number.isNaN(d)) return null
  if (d < 0)
    return (
      <span className="rounded-full bg-danger/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-danger">
        Overdue
      </span>
    )
  const label = d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `${d} days`
  const tone = d <= 3 ? 'bg-warm/10 text-warm' : 'bg-teal/10 text-teal'
  return (
    <span className={cn('rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em]', tone)}>
      {label}
    </span>
  )
}

/** Create / edit form for an exam. */
function ExamForm({
  initial,
  existing,
  onSubmit,
  onCancel,
}: {
  initial?: Exam
  existing: Exam[]
  onSubmit: (input: ExamInput) => void
  onCancel: () => void
}) {
  const [subject, setSubject] = useState(initial?.subject ?? '')
  const [date, setDate] = useState(initial?.date ?? '')
  const [target, setTarget] = useState(initial?.dailyTargetMin ? String(initial.dailyTargetMin) : '')
  const [topics, setTopics] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const input: ExamInput = {
      subject,
      date,
      dailyTargetMin: target ? Number(target) : undefined,
      topics: initial ? undefined : topics.split('\n'),
    }
    const errors = validateExam(input, existing, initial?.id)
    if (errors.length) {
      setError(errors[0])
      return
    }
    onSubmit(input)
  }

  return (
    <Panel className="p-6">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Subject</span>
            <input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Organic Chemistry" />
          </label>
          <label className="block">
            <span className={labelCls}>Exam date</span>
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Daily target (min, optional)</span>
            <input type="number" min={0} max={1440} className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="e.g. 90" />
          </label>
          {!initial && (
            <label className="block">
              <span className={labelCls}>Topics (one per line, optional)</span>
              <textarea
                className={cn(inputCls, 'h-11 min-h-[44px] py-2.5 leading-snug')}
                rows={1}
                value={topics}
                onChange={(e) => setTopics(e.target.value)}
                placeholder="Alkenes&#10;Reaction mechanisms"
              />
            </label>
          )}
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" size="sm" leftIcon={<Check className="h-4 w-4" />}>
            {initial ? 'Save changes' : 'Add exam'}
          </Button>
          <button type="button" onClick={onCancel} className="text-sm text-ink-soft transition-colors hover:text-ink">
            Cancel
          </button>
        </div>
      </form>
    </Panel>
  )
}

function ExamCard({
  exam,
  existing,
  editing,
  onEdit,
  onCancelEdit,
  onUpdate,
  onDelete,
  onToggleTopic,
  onAddTopic,
  onRemoveTopic,
}: {
  exam: Exam
  existing: Exam[]
  editing: boolean
  onEdit: () => void
  onCancelEdit: () => void
  onUpdate: (input: ExamInput) => void
  onDelete: () => void
  onToggleTopic: (topicId: string) => void
  onAddTopic: (name: string) => void
  onRemoveTopic: (topicId: string) => void
}) {
  const [newTopic, setNewTopic] = useState('')
  const progress = prepProgress(exam)
  const overdue = isOverdue(exam)

  if (editing) {
    return <ExamForm initial={exam} existing={existing} onSubmit={onUpdate} onCancel={onCancelEdit} />
  }

  const addTopic = (e: FormEvent) => {
    e.preventDefault()
    if (!newTopic.trim()) return
    onAddTopic(newTopic)
    setNewTopic('')
  }

  return (
    <Panel interactive className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="font-display text-lg font-semibold text-ink">{exam.subject}</h3>
            <Countdown exam={exam} />
          </div>
          <p className={cn('mt-1 text-sm', overdue ? 'text-danger' : 'text-ink-soft')}>
            {fmtDate(exam.date)}
            {exam.dailyTargetMin ? ` · ${exam.dailyTargetMin} min/day target` : ''}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onEdit}
            aria-label="Edit exam"
            className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-ink/[0.05] hover:text-ink"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={onDelete}
            aria-label="Delete exam"
            className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-[12px] text-ink-muted">
          <span>Preparation</span>
          <span>{progress}%</span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-ink/[0.07]">
          <div className="h-full rounded-full bg-positive transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Topics */}
      <div className="mt-4 space-y-1.5">
        {exam.topics.length === 0 ? (
          <p className="text-sm text-ink-muted">No topics yet — add some below.</p>
        ) : (
          exam.topics.map((t) => (
            <div key={t.id} className="group flex items-center gap-2.5">
              <button
                onClick={() => onToggleTopic(t.id)}
                aria-pressed={t.done}
                aria-label={t.done ? `Mark ${t.name} pending` : `Mark ${t.name} complete`}
                className={cn(
                  'grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors',
                  t.done ? 'border-positive bg-positive text-white' : 'border-line bg-card hover:border-teal/50',
                )}
              >
                {t.done && <Check className="h-3.5 w-3.5" />}
              </button>
              <span className={cn('flex-1 text-sm', t.done ? 'text-ink-muted line-through' : 'text-ink')}>
                {t.name}
              </span>
              <button
                onClick={() => onRemoveTopic(t.id)}
                aria-label={`Remove ${t.name}`}
                className="text-ink-muted opacity-0 transition-opacity hover:text-danger group-hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      <form onSubmit={addTopic} className="mt-4 flex gap-2">
        <input
          className={cn(inputCls, 'h-10')}
          value={newTopic}
          onChange={(e) => setNewTopic(e.target.value)}
          placeholder="Add a topic…"
        />
        <Button type="submit" size="sm" variant="secondary" leftIcon={<Plus className="h-4 w-4" />}>
          Add
        </Button>
      </form>
    </Panel>
  )
}

export function ExamPlanner() {
  const { user } = useAuth()
  const uid = user!.id
  const [version, setVersion] = useState(0)
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const exams = useMemo(() => examPlannerService.list(uid), [uid, version])
  const ov = useMemo(() => plannerOverview(exams), [exams])
  const schedule = useMemo(() => buildSchedule(exams).filter((d) => d.items.length > 0), [exams])

  const refresh = () => setVersion((v) => v + 1)

  const handleAdd = (input: ExamInput) => {
    examPlannerService.addExam(uid, input)
    setAdding(false)
    refresh()
  }
  const handleUpdate = (id: string, input: ExamInput) => {
    examPlannerService.updateExam(uid, id, input)
    setEditingId(null)
    refresh()
  }
  const handleDelete = (id: string) => {
    examPlannerService.deleteExam(uid, id)
    refresh()
  }

  return (
    <motion.div className="mx-auto max-w-5xl" variants={staggerContainer} initial="hidden" animate="show">
      <motion.div variants={fadeUp} className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Exam planner</Eyebrow>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
            Plan your preparation
          </h1>
          <p className="mt-2 max-w-md text-sm text-ink-soft">
            Add your exams and topics — NEO builds a simple daily plan so nothing is left to the last night.
          </p>
        </div>
        {!adding && (
          <Button onClick={() => setAdding(true)} leftIcon={<CalendarPlus className="h-4 w-4" />}>
            Add exam
          </Button>
        )}
      </motion.div>

      {/* Overview */}
      <motion.div variants={staggerContainer} className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <motion.div variants={fadeUp}>
          <Stat label="Subjects" value={ov.totalSubjects} accent="teal" icon={GraduationCap} />
        </motion.div>
        <motion.div variants={fadeUp}>
          <Stat label="Pending topics" value={ov.pendingTopics} accent="warm" icon={ListChecks} />
        </motion.div>
        <motion.div variants={fadeUp}>
          <Stat label="Completed" value={ov.completedTopics} accent="green" icon={Check} />
        </motion.div>
        <motion.div variants={fadeUp}>
          <Stat label="Upcoming exams" value={ov.upcomingExams} accent="charcoal" icon={CalendarClock} />
        </motion.div>
      </motion.div>

      {adding && (
        <motion.div variants={fadeUp} className="mt-4">
          <ExamForm existing={exams} onSubmit={handleAdd} onCancel={() => setAdding(false)} />
        </motion.div>
      )}

      {/* Exam list */}
      {exams.length === 0 && !adding ? (
        <motion.div variants={fadeUp} className="mt-4">
          <Panel className="flex flex-col items-center gap-3 p-10 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-teal/10 text-teal">
              <GraduationCap className="h-6 w-6" strokeWidth={1.6} />
            </span>
            <h2 className="font-display text-lg font-semibold text-ink">No exams yet</h2>
            <p className="max-w-sm text-sm text-ink-soft">
              Add your first examination with its date and topics to start tracking your preparation.
            </p>
            <Button className="mt-1" onClick={() => setAdding(true)} leftIcon={<CalendarPlus className="h-4 w-4" />}>
              Add your first exam
            </Button>
          </Panel>
        </motion.div>
      ) : (
        <motion.div variants={staggerContainer} className="mt-4 grid gap-4">
          {exams.map((exam) => (
            <motion.div key={exam.id} variants={fadeUp}>
              <ExamCard
                exam={exam}
                existing={exams}
                editing={editingId === exam.id}
                onEdit={() => setEditingId(exam.id)}
                onCancelEdit={() => setEditingId(null)}
                onUpdate={(input) => handleUpdate(exam.id, input)}
                onDelete={() => handleDelete(exam.id)}
                onToggleTopic={(tid) => {
                  examPlannerService.toggleTopic(uid, exam.id, tid)
                  refresh()
                }}
                onAddTopic={(name) => {
                  examPlannerService.addTopic(uid, exam.id, name)
                  refresh()
                }}
                onRemoveTopic={(tid) => {
                  examPlannerService.removeTopic(uid, exam.id, tid)
                  refresh()
                }}
              />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Suggested weekly plan */}
      {schedule.length > 0 && (
        <motion.div variants={fadeUp} className="mt-8">
          <h2 className="font-display text-xl font-semibold text-ink">This week&apos;s plan</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Pending topics spread evenly across the days before each exam, nearest first.
          </p>
          <div className="mt-4 grid gap-3">
            {schedule.map((day) => (
              <Panel key={day.date} chart className="p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal">{fmtDate(day.date)}</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {day.items.map((it, i) => (
                    <span
                      key={`${it.examId}-${i}`}
                      className="rounded-full border border-line bg-card-soft px-3 py-1 text-[13px] text-ink"
                    >
                      <span className="text-ink-muted">{it.subject}:</span> {it.topic}
                    </span>
                  ))}
                </div>
              </Panel>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
