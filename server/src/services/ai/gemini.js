import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';

let client;
// hard timeout so a slow model can never block a player forever
const ai = () => (client ??= new GoogleGenAI({ apiKey: env.AI_API_KEY, httpOptions: { timeout: env.AI_TIMEOUT_MS } }));

/** chat-style JSON generation: messages = [{ role: 'user'|'model', text }] */
export async function generateJson({ system, messages, temperature = 1 }) {
  const res = await ai().models.generateContent({
    model: env.AI_MODEL,
    contents: messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    config: {
      systemInstruction: system,
      responseMimeType: 'application/json',
      temperature,
      maxOutputTokens: 16384,
    },
  });
  const text = res.text ?? '';
  return { text, json: parseJson(text) };
}

export function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    // tolerate stray fences or prose around the object
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start === -1 || end <= start) return null;
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}
