import { useMemo, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Check,
  ExternalLink,
  Heart,
  LifeBuoy,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import {
  safetyService,
  validateContact,
  validateResource,
  telHref,
  smsHref,
  mailtoHref,
  buildSosMessage,
} from '@/services'
import type {
  CampusResourceInput,
  ResourceCategory,
  TrustedContactInput,
} from '@/services'
import { Panel } from '@/components/ui/Panel'
import { Button } from '@/components/ui/Button'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { fadeUp, staggerContainer } from '@/lib/motion'
import { cn } from '@/lib/cn'

const inputCls =
  'h-11 w-full rounded-xl border border-line bg-card px-4 text-[15px] text-ink placeholder:text-ink-muted outline-none transition-colors focus:border-teal/60 focus:ring-2 focus:ring-teal/15'
const labelCls = 'mb-2 block font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft'
const CATEGORIES: ResourceCategory[] = ['Counselling', 'Wellness', 'Emergency', 'Other']

function ContactForm({ onSubmit, onCancel }: { onSubmit: (i: TrustedContactInput) => void; onCancel: () => void }) {
  const [name, setName] = useState('')
  const [relationship, setRelationship] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const input = { name, relationship, phone, email }
    const errors = validateContact(input)
    if (errors.length) return setError(errors[0])
    onSubmit(input)
  }
  return (
    <Panel className="p-6">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Name</span>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mum" />
          </label>
          <label className="block">
            <span className={labelCls}>Relationship (optional)</span>
            <input className={inputCls} value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="e.g. Parent" />
          </label>
          <label className="block">
            <span className={labelCls}>Phone (optional)</span>
            <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. +1 555 123 4567" />
          </label>
          <label className="block">
            <span className={labelCls}>Email (optional)</span>
            <input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </label>
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" size="sm" leftIcon={<Check className="h-4 w-4" />}>Add contact</Button>
          <button type="button" onClick={onCancel} className="text-sm text-ink-soft transition-colors hover:text-ink">Cancel</button>
        </div>
      </form>
    </Panel>
  )
}

function ResourceForm({ onSubmit, onCancel }: { onSubmit: (i: CampusResourceInput) => void; onCancel: () => void }) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState<ResourceCategory>('Counselling')
  const [phone, setPhone] = useState('')
  const [url, setUrl] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const input = { name, category, phone, url, notes }
    const errors = validateResource(input)
    if (errors.length) return setError(errors[0])
    onSubmit(input)
  }
  return (
    <Panel className="p-6">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Service name</span>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Campus Counselling Centre" />
          </label>
          <label className="block">
            <span className={labelCls}>Category</span>
            <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as ResourceCategory)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Phone (optional)</span>
            <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="verified number" />
          </label>
          <label className="block">
            <span className={labelCls}>Link (optional)</span>
            <input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
          </label>
        </div>
        <label className="block">
          <span className={labelCls}>Notes (optional)</span>
          <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Building A, open 9–5" />
        </label>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" size="sm" leftIcon={<Check className="h-4 w-4" />}>Add resource</Button>
          <button type="button" onClick={onCancel} className="text-sm text-ink-soft transition-colors hover:text-ink">Cancel</button>
        </div>
      </form>
    </Panel>
  )
}

export function StudentSafety() {
  const { user } = useAuth()
  const uid = user!.id
  const [version, setVersion] = useState(0)
  const [addingContact, setAddingContact] = useState(false)
  const [addingResource, setAddingResource] = useState(false)
  const [sosOpen, setSosOpen] = useState(false)

  const cfg = useMemo(() => safetyService.get(uid), [uid, version])
  const refresh = () => setVersion((v) => v + 1)
  const sosMessage = buildSosMessage(user?.name)

  const copyMessage = () => {
    try {
      void navigator.clipboard?.writeText(sosMessage)
    } catch {
      /* clipboard may be unavailable; the text is visible to copy manually */
    }
  }

  return (
    <motion.div className="mx-auto max-w-4xl" variants={staggerContainer} initial="hidden" animate="show">
      <motion.div variants={fadeUp}>
        <Eyebrow>Student Safety</Eyebrow>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">Your safety net</h1>
        <p className="mt-2 max-w-xl text-sm text-ink-soft">
          An optional, private place to keep people and services you can reach out to. It&apos;s stored only on
          this device, and NEO never contacts anyone for you.
        </p>
      </motion.div>

      {!cfg.enabled ? (
        <motion.div variants={fadeUp} className="mt-6">
          <Panel className="p-6">
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
                <ShieldCheck className="h-5 w-5" strokeWidth={1.7} />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Turn on safety features</h2>
                <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
                  <li>• Completely voluntary — you choose what to add.</li>
                  <li>• Everything stays on this device; nothing is uploaded.</li>
                  <li>• NEO never messages or calls anyone automatically.</li>
                  <li>• NEO does not detect emergencies or infer risk from your behaviour, sound, or inactivity.</li>
                  <li>• In a crisis, contact your local emergency services or a mental-health professional.</li>
                </ul>
                <Button className="mt-5" onClick={() => { safetyService.setEnabled(uid, true); refresh() }} leftIcon={<ShieldCheck className="h-4 w-4" />}>
                  Enable safety features
                </Button>
              </div>
            </div>
          </Panel>
        </motion.div>
      ) : (
        <>
          {/* Reach out / SOS */}
          <motion.div variants={fadeUp} className="mt-6">
            <Panel className="border border-teal/30 bg-teal/[0.04] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal/15 text-teal">
                    <LifeBuoy className="h-[18px] w-[18px]" strokeWidth={1.7} />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal">Reach out</p>
                    <h2 className="font-display text-lg font-semibold text-ink">Talk to someone now</h2>
                  </div>
                </div>
                {cfg.contacts.length > 0 && (
                  <Button size="sm" onClick={() => setSosOpen((o) => !o)}>
                    {sosOpen ? 'Hide contacts' : 'Reach out now'}
                  </Button>
                )}
              </div>

              {cfg.contacts.length === 0 ? (
                <p className="mt-3 text-sm text-ink-soft">Add a trusted contact below so they&apos;re one tap away.</p>
              ) : (
                sosOpen && (
                  <div className="mt-5 space-y-4">
                    <div className="rounded-xl border border-line bg-card p-4">
                      <p className="text-[13px] text-ink-soft">A message you can send — edit it in your own app after tapping Text or Email:</p>
                      <p className="mt-2 rounded-lg bg-card-soft p-3 text-sm text-ink">{sosMessage}</p>
                      <button onClick={copyMessage} className="mt-2 text-[13px] text-teal hover:text-[#0f9aab]">Copy message</button>
                    </div>
                    {cfg.contacts.map((c) => (
                      <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card p-4">
                        <div>
                          <p className="font-medium text-ink">{c.name}</p>
                          {c.relationship && <p className="text-[12px] text-ink-muted">{c.relationship}</p>}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {c.phone && (
                            <a href={telHref(c.phone)} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-[13px] text-ink transition-colors hover:border-teal/40">
                              <Phone className="h-3.5 w-3.5 text-teal" /> Call
                            </a>
                          )}
                          {c.phone && (
                            <a href={smsHref(c.phone, sosMessage)} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-[13px] text-ink transition-colors hover:border-teal/40">
                              <MessageSquare className="h-3.5 w-3.5 text-teal" /> Text
                            </a>
                          )}
                          {c.email && (
                            <a href={mailtoHref(c.email, 'Checking in', sosMessage)} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-[13px] text-ink transition-colors hover:border-teal/40">
                              <Mail className="h-3.5 w-3.5 text-teal" /> Email
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-warm/30 bg-warm/[0.07] p-3 text-[13px] text-ink-soft">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warm" />
                <span>
                  This only prepares a message for you to send — nothing is sent automatically. If you&apos;re in
                  immediate danger, call your local emergency number.
                </span>
              </div>
            </Panel>
          </motion.div>

          {/* I'm okay check-in */}
          <motion.div variants={fadeUp} className="mt-4">
            <Panel interactive className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-positive/10 text-positive">
                  <Heart className="h-[18px] w-[18px]" strokeWidth={1.7} />
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">Safety check-in</p>
                  <p className="text-[12px] text-ink-muted">
                    {cfg.lastOkAt ? `Last marked okay ${new Date(cfg.lastOkAt).toLocaleString()}` : 'Optional — let yourself note you’re doing okay.'}
                  </p>
                </div>
              </div>
              <Button size="sm" variant="secondary" onClick={() => { safetyService.logOkay(uid); refresh() }} leftIcon={<Check className="h-4 w-4" />}>
                I&apos;m okay
              </Button>
            </Panel>
          </motion.div>

          {/* Trusted contacts */}
          <motion.div variants={fadeUp} className="mt-8">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-ink">Trusted contacts</h2>
              {!addingContact && <Button size="sm" variant="secondary" onClick={() => setAddingContact(true)} leftIcon={<Plus className="h-4 w-4" />}>Add contact</Button>}
            </div>
            {addingContact && (
              <div className="mt-4">
                <ContactForm
                  onSubmit={(i) => { safetyService.addContact(uid, i); setAddingContact(false); refresh() }}
                  onCancel={() => setAddingContact(false)}
                />
              </div>
            )}
            <div className="mt-4 grid gap-3">
              {cfg.contacts.length === 0 && !addingContact ? (
                <p className="text-sm text-ink-muted">No trusted contacts yet.</p>
              ) : (
                cfg.contacts.map((c) => (
                  <Panel key={c.id} interactive className="flex items-center justify-between gap-3 p-4">
                    <div>
                      <p className="font-medium text-ink">{c.name} {c.relationship && <span className="text-[12px] font-normal text-ink-muted">· {c.relationship}</span>}</p>
                      <p className="text-[13px] text-ink-soft">{[c.phone, c.email].filter(Boolean).join(' · ')}</p>
                    </div>
                    <button onClick={() => { safetyService.removeContact(uid, c.id); refresh() }} aria-label={`Remove ${c.name}`} className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-danger/10 hover:text-danger">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </Panel>
                ))
              )}
            </div>
          </motion.div>

          {/* Campus resources (Module 8) */}
          <motion.div variants={fadeUp} className="mt-8">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-ink">Campus &amp; support resources</h2>
              {!addingResource && <Button size="sm" variant="secondary" onClick={() => setAddingResource(true)} leftIcon={<Plus className="h-4 w-4" />}>Add resource</Button>}
            </div>
            <p className="mt-1 text-sm text-ink-soft">Add your campus&apos;s verified services. NEO doesn&apos;t invent locations or numbers — you enter the ones you trust.</p>
            {addingResource && (
              <div className="mt-4">
                <ResourceForm
                  onSubmit={(i) => { safetyService.addResource(uid, i); setAddingResource(false); refresh() }}
                  onCancel={() => setAddingResource(false)}
                />
              </div>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {cfg.resources.length === 0 && !addingResource ? (
                <p className="text-sm text-ink-muted">No resources added yet.</p>
              ) : (
                cfg.resources.map((r) => (
                  <Panel key={r.id} interactive className="flex flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-teal/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-teal">{r.category}</span>
                        <p className="mt-2 font-medium text-ink">{r.name}</p>
                      </div>
                      <button onClick={() => { safetyService.removeResource(uid, r.id); refresh() }} aria-label={`Remove ${r.name}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-danger/10 hover:text-danger">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {r.notes && <p className="mt-1.5 text-[13px] text-ink-soft">{r.notes}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {r.phone && (
                        <a href={telHref(r.phone)} className="inline-flex items-center gap-1.5 text-[13px] text-teal hover:text-[#0f9aab]">
                          <Phone className="h-3.5 w-3.5" /> {r.phone}
                        </a>
                      )}
                      {r.url && (
                        <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[13px] text-teal hover:text-[#0f9aab]">
                          <ExternalLink className="h-3.5 w-3.5" /> Visit
                        </a>
                      )}
                    </div>
                  </Panel>
                ))
              )}
            </div>
          </motion.div>

          {/* Turn off */}
          <motion.div variants={fadeUp} className="mt-8">
            <button onClick={() => { safetyService.setEnabled(uid, false); refresh() }} className="text-sm text-ink-muted transition-colors hover:text-danger">
              Turn off safety features
            </button>
            <p className="mt-1 text-[12px] text-ink-muted">Your contacts and resources stay saved on this device unless you remove them.</p>
          </motion.div>
        </>
      )}
    </motion.div>
  )
}
