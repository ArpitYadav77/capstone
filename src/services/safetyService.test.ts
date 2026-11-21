import { describe, expect, it } from 'vitest'
import {
  buildSosMessage,
  mailtoHref,
  smsHref,
  telHref,
  validateContact,
  validateResource,
} from './safetyService'

describe('validateContact', () => {
  it('requires a name and at least one contact method', () => {
    expect(validateContact({ name: '', phone: '123456' }).length).toBeGreaterThan(0)
    expect(validateContact({ name: 'Mum' }).length).toBeGreaterThan(0) // no phone/email
    expect(validateContact({ name: 'Mum', phone: '+1 555 123 4567' })).toEqual([])
  })
  it('rejects obviously invalid phone/email', () => {
    expect(validateContact({ name: 'A', phone: '12' }).length).toBe(1)
    expect(validateContact({ name: 'A', email: 'not-an-email' }).length).toBe(1)
    expect(validateContact({ name: 'A', email: 'a@b.co' })).toEqual([])
  })
})

describe('validateResource', () => {
  it('requires name + category and a valid URL when present', () => {
    expect(validateResource({ name: '', category: 'Wellness' }).length).toBeGreaterThan(0)
    expect(validateResource({ name: 'Centre', category: 'Wellness', url: ' example.com' }).length).toBe(1)
    expect(validateResource({ name: 'Centre', category: 'Wellness', url: 'https://example.com' })).toEqual([])
  })
})

describe('link builders', () => {
  it('builds tel/sms/mailto hrefs with encoding', () => {
    expect(telHref('+1 (555) 123-4567')).toBe('tel:+15551234567')
    expect(smsHref('555 1234', 'hi there')).toBe('sms:5551234?&body=hi%20there')
    expect(mailtoHref('a@b.co', 'Check in', 'are you ok?')).toBe(
      'mailto:a@b.co?subject=Check%20in&body=are%20you%20ok%3F',
    )
  })
})

describe('buildSosMessage', () => {
  it('personalises when a name is given and falls back otherwise', () => {
    expect(buildSosMessage('Sam')).toContain("it's Sam")
    expect(buildSosMessage()).toContain('a friend')
  })
})
