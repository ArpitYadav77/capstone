/**
 * safetyService — voluntary student safety + campus resources (Modules 7 & 8).
 *
 * Safety-first design:
 *  - Opt-in only. Nothing is active until the student explicitly enables it.
 *  - Local-only. Trusted contacts and resources never leave this device.
 *  - Nothing is ever sent automatically. "SOS" only PREPARES tel/sms/mailto
 *    links that the student taps themselves — NEO never contacts anyone.
 *  - No risk inference. Nothing here infers danger from behaviour, sound, or
 *    inactivity, and no location is tracked.
 *
 * Pure helpers (validation, link builders, SOS message) are separated from
 * storage so they can be unit-tested.
 */
import { makeId, storageService } from './storageService'
import type {
  CampusResource,
  CampusResourceInput,
  SafetyConfig,
  TrustedContact,
  TrustedContactInput,
} from './types'

const EMPTY: SafetyConfig = { enabled: false, contacts: [], resources: [] }

// ── Validation (pure) ──

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
const phoneDigits = (p: string) => p.replace(/[^\d+]/g, '')

export function validateContact(input: Partial<TrustedContactInput>): string[] {
  const errors: string[] = []
  if (!input.name?.trim()) errors.push('A name is required.')
  const hasPhone = !!input.phone?.trim()
  const hasEmail = !!input.email?.trim()
  if (!hasPhone && !hasEmail) errors.push('Add a phone number or an email so you can reach them.')
  if (hasPhone && phoneDigits(input.phone!).replace(/\+/g, '').length < 6) {
    errors.push('That phone number looks too short.')
  }
  if (hasEmail && !emailOk(input.email!.trim())) errors.push('That email address looks invalid.')
  return errors
}

export function validateResource(input: Partial<CampusResourceInput>): string[] {
  const errors: string[] = []
  if (!input.name?.trim()) errors.push('A name is required.')
  if (!input.category) errors.push('Pick a category.')
  if (input.url?.trim() && !/^https?:\/\//i.test(input.url.trim())) {
    errors.push('Links must start with http:// or https://')
  }
  return errors
}

// ── Link builders (pure) — the student taps these; nothing auto-sends ──

export function telHref(phone: string): string {
  return `tel:${phoneDigits(phone)}`
}

export function smsHref(phone: string, body?: string): string {
  const b = body ? `?&body=${encodeURIComponent(body)}` : ''
  return `sms:${phoneDigits(phone)}${b}`
}

export function mailtoHref(email: string, subject?: string, body?: string): string {
  const params: string[] = []
  if (subject) params.push(`subject=${encodeURIComponent(subject)}`)
  if (body) params.push(`body=${encodeURIComponent(body)}`)
  return `mailto:${email.trim()}${params.length ? `?${params.join('&')}` : ''}`
}

/** A gentle, pre-filled reach-out message the student can edit before sending. */
export function buildSosMessage(name?: string): string {
  const who = name?.trim() ? name.trim() : 'a friend'
  return `Hi, it's ${who}. I'm having a really hard time right now and could use some support. Are you free to talk?`
}

// ── Persistence + CRUD (thin) ──

function get(userId: string): SafetyConfig {
  const cfg = storageService.getScoped<SafetyConfig>(userId, 'safety', EMPTY)
  // Defensive defaults for older/partial records.
  return { ...EMPTY, ...cfg, contacts: cfg.contacts ?? [], resources: cfg.resources ?? [] }
}

function save(userId: string, cfg: SafetyConfig): void {
  storageService.setScoped(userId, 'safety', cfg)
}

function setEnabled(userId: string, enabled: boolean): SafetyConfig {
  const cfg = get(userId)
  const next: SafetyConfig = {
    ...cfg,
    enabled,
    consentAt: enabled ? (cfg.consentAt ?? Date.now()) : cfg.consentAt,
  }
  save(userId, next)
  return next
}

function addContact(userId: string, input: TrustedContactInput): TrustedContact {
  const errors = validateContact(input)
  if (errors.length) throw new Error(errors[0])
  const contact: TrustedContact = {
    id: makeId(),
    name: input.name.trim(),
    relationship: input.relationship?.trim() || undefined,
    phone: input.phone?.trim() || undefined,
    email: input.email?.trim() || undefined,
  }
  const cfg = get(userId)
  save(userId, { ...cfg, contacts: [...cfg.contacts, contact] })
  return contact
}

function removeContact(userId: string, id: string): void {
  const cfg = get(userId)
  save(userId, { ...cfg, contacts: cfg.contacts.filter((c) => c.id !== id) })
}

function addResource(userId: string, input: CampusResourceInput): CampusResource {
  const errors = validateResource(input)
  if (errors.length) throw new Error(errors[0])
  const resource: CampusResource = {
    id: makeId(),
    name: input.name.trim(),
    category: input.category,
    phone: input.phone?.trim() || undefined,
    url: input.url?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
  }
  const cfg = get(userId)
  save(userId, { ...cfg, resources: [...cfg.resources, resource] })
  return resource
}

function removeResource(userId: string, id: string): void {
  const cfg = get(userId)
  save(userId, { ...cfg, resources: cfg.resources.filter((r) => r.id !== id) })
}

function logOkay(userId: string): SafetyConfig {
  const cfg = get(userId)
  const next = { ...cfg, lastOkAt: Date.now() }
  save(userId, next)
  return next
}

export const safetyService = {
  get,
  setEnabled,
  addContact,
  removeContact,
  addResource,
  removeResource,
  logOkay,
}
