import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, HeartHandshake, Info, RefreshCw } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import {
  wellbeingCheckService,
  CHECK_QUESTIONS,
  CHECK_SCALE,
  MAX_SCORE,
  scoreCheck,
  allAnswered,
  bandFor,
} from '@/services'
import { Panel } from '@/components/ui/Panel'
import { Button } from '@/components/ui/Button'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { fadeUp, staggerContainer } from '@/lib/motion'
import { cn } from '@/lib/cn'

const toneRing: Record<'positive' | 'warm' | 'danger', string> = {
  positive: 'border-positive/30 bg-positive/[0.06]',
  warm: 'border-warm/30 bg-warm/[0.07]',
  danger: 'border-danger/30 bg-danger/[0.06]',
}
const toneText: Record<'positive' | 'warm' | 'danger', string> = {
  positive: 'text-positive',
  warm: 'text-warm',
  danger: 'text-danger',
}

export function WellbeingCheck() {
  const { user } = useAuth()
  const uid = user!.id
  const navigate = useNavigate()
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [result, setResult] = useState<ReturnType<typeof bandFor> | null>(null)

  const ready = useMemo(() => allAnswered(answers), [answers])

  const submit = () => {
    if (!ready) return
    wellbeingCheckService.add(uid, answers)
    setResult(bandFor(scoreCheck(answers)))
  }

  const restart = () => {
    setAnswers({})
    setResult(null)
  }

  return (
    <motion.div className="mx-auto max-w-3xl" variants={staggerContainer} initial="hidden" animate="show">
      <motion.div variants={fadeUp}>
        <Eyebrow>Wellbeing check</Eyebrow>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
          A quiet moment to reflect
        </h1>
        <p className="mt-2 max-w-xl text-sm text-ink-soft">
          Six gentle questions about the last couple of weeks. There are no right answers — it&apos;s just
          a snapshot to help you notice how you&apos;ve been.
        </p>
      </motion.div>

      {/* Non-diagnostic disclaimer */}
      <motion.div variants={fadeUp} className="mt-5">
        <div className="flex items-start gap-2.5 rounded-xl border border-line bg-card-soft p-4 text-[13px] text-ink-soft">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
          <p>
            This is a personal reflection, <span className="font-medium text-ink">not a test, score, or
            diagnosis</span>. It can&apos;t tell you whether you have a condition. If things feel heavy, please
            consider talking to someone you trust or a professional.
          </p>
        </div>
      </motion.div>

      {result ? (
        <motion.div variants={fadeUp} className="mt-6">
          <Panel className={cn('border p-6', toneRing[result.tone])}>
            <span className={cn('inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em]', toneText[result.tone])}>
              <HeartHandshake className="h-3.5 w-3.5" /> Your reflection
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink">{result.title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{result.message}</p>

            <div className="mt-5 rounded-xl border border-line bg-card p-4 text-[13px] text-ink-soft">
              Reaching out is a strength, not a weakness. You can add people and campus services you trust on
              the Student Safety page, and talk things through with NEO any time.
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <Button size="sm" onClick={() => navigate('/app/safety')} rightIcon={<ArrowRight className="h-4 w-4" />}>
                Support &amp; contacts
              </Button>
              <Button size="sm" variant="secondary" onClick={() => navigate('/app/assistant')}>
                Talk to NEO
              </Button>
              <Button size="sm" variant="ghost" onClick={restart} leftIcon={<RefreshCw className="h-4 w-4" />}>
                Start again
              </Button>
            </div>
          </Panel>
        </motion.div>
      ) : (
        <>
          <motion.div variants={staggerContainer} className="mt-6 space-y-4">
            {CHECK_QUESTIONS.map((q, i) => (
              <motion.div key={q.id} variants={fadeUp}>
                <Panel className="p-5">
                  <p className="text-[15px] text-ink">
                    <span className="mr-2 font-mono text-[12px] text-ink-muted">{i + 1}.</span>
                    {q.text}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {CHECK_SCALE.map((s) => (
                      <button
                        key={s.value}
                        type="button"
                        aria-pressed={answers[q.id] === s.value}
                        onClick={() => setAnswers((a) => ({ ...a, [q.id]: s.value }))}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-[13px] transition-colors',
                          answers[q.id] === s.value
                            ? 'border-teal bg-teal text-white'
                            : 'border-line bg-card text-ink-soft hover:border-teal/40 hover:text-ink',
                        )}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </Panel>
              </motion.div>
            ))}
          </motion.div>

          <motion.div variants={fadeUp} className="mt-5 flex items-center gap-3">
            <Button onClick={submit} disabled={!ready}>
              See my reflection
            </Button>
            <span className="text-[13px] text-ink-muted">
              {Object.keys(answers).length}/{CHECK_QUESTIONS.length} answered · max {MAX_SCORE}
            </span>
          </motion.div>
        </>
      )}
    </motion.div>
  )
}
