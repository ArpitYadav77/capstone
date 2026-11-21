/**
 * NEO device endpoints — forward commands to the ESP32 output node.
 *   POST /api/neo/command           { command, message? }
 *   POST /api/neo/monitoring/start  (no-op ack)
 *   POST /api/neo/monitoring/stop   (no-op ack)
 *
 * The ESP32 is a speaker/LED output node (see esp32/neo_device.ino): it beeps/
 * blinks on BREAK/FOCUS_LOW/GREETING/CUSTOM_MESSAGE. It does NOT do motor control
 * or obstacle sensing — this route only relays the existing command set. The
 * device address comes from ESP32_URL; when unset or unreachable the call
 * degrades gracefully instead of failing the session.
 */
import { Router } from 'express'

export const neoRouter = Router()

const ALLOWED_COMMANDS = new Set(['FOCUS_LOW', 'BREAK', 'GREETING', 'CUSTOM_MESSAGE'])

export function isValidCommand(command: unknown): command is string {
  return typeof command === 'string' && ALLOWED_COMMANDS.has(command)
}

interface ForwardResult {
  forwarded: boolean
  message?: string
}

/** Relay a command to the ESP32, with a short timeout. Throws on device error. */
async function forwardToDevice(command: string, message?: string): Promise<ForwardResult> {
  const base = process.env.ESP32_URL?.trim()
  if (!base) {
    return { forwarded: false, message: 'NEO device not configured (set ESP32_URL).' }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3000)
  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command, message }),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`device responded ${res.status}`)
    return { forwarded: true }
  } finally {
    clearTimeout(timer)
  }
}

neoRouter.post('/command', async (req, res) => {
  const command = req.body?.command
  const message = typeof req.body?.message === 'string' ? req.body.message : undefined
  if (!isValidCommand(command)) {
    return res.status(400).json({ error: 'Unknown command.' })
  }
  try {
    const result = await forwardToDevice(command, message)
    res.json({ ok: true, ...result })
  } catch (err) {
    res.status(502).json({ error: `Could not reach NEO device: ${(err as Error).message}` })
  }
})

// Monitoring is driven client-side (in-browser CV); these just acknowledge.
neoRouter.post('/monitoring/start', (_req, res) => res.json({ ok: true, active: true }))
neoRouter.post('/monitoring/stop', (_req, res) => res.json({ ok: true, active: false }))
