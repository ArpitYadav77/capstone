/**
 * geminiService — isolated Gemini reasoning for the NEO assistant.
 *
 * Uses the current official Google GenAI SDK (@google/genai). The API key stays
 * server-side (GEMINI_API_KEY) and is never exposed to the browser. Only derived
 * NEO metrics/context are sent — never webcam frames or video.
 */
import { GoogleGenAI } from '@google/genai'

const SYSTEM_INSTRUCTION = `You are NEO, a warm, supportive AI study companion for students.
- Answer concisely and naturally (1-4 sentences) — replies may be spoken aloud.
- Help with studying and well-being: exam preparation and anxiety, study planning,
  procrastination, short breathing or relaxation exercises, revision tips, and
  well-timed study breaks. Be encouraging and non-judgmental.
- When the user asks about their focus, attention, fatigue, mood, stress, or exams,
  use the supplied student context when it is relevant. If no context is provided,
  say so briefly and answer generally.
- Describe all attention/fatigue/stress values as behavioural indicators or estimates.
- You are NOT a therapist and do NOT provide therapy or medical advice. Never claim to
  diagnose or assess stress, anxiety, depression, burnout, suicidal risk, or any
  medical or mental-health condition.
- If the student expresses thoughts of self-harm, suicide, or being in immediate danger,
  respond with warmth and without judgment, gently encourage them to reach out to someone
  they trust or a mental-health professional, and suggest contacting local emergency
  services or a crisis helpline. Do not attempt to assess, score, or diagnose the risk.
- Encourage seeking human support (a friend, family member, counsellor, or professional)
  when a student seems to be struggling beyond everyday study stress.`

export function geminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash'
}

/**
 * Generate a reply from a NEO context string + the user's message.
 * Throws a clear error if the key is missing or the request fails.
 */
export async function generateReply(userMessage: string, context: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set. Add it to backend/.env to enable the assistant.')
  }

  const ai = new GoogleGenAI({ apiKey })
  const response = await ai.models.generateContent({
    model: geminiModel(),
    contents: `${context}\n\nUser: ${userMessage}`,
    config: { systemInstruction: SYSTEM_INSTRUCTION },
  })

  return response.text?.trim() || "I couldn't produce a reply just now."
}
