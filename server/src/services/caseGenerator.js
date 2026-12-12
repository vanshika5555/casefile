import { env } from '../config/env.js';
import { OCCASIONS, ERAS, WEATHER } from '../data/catalog.js';
import { SYSTEM_PROMPT, buildUserPrompt, buildRepairPrompt } from './ai/prompt.js';
import { validateCase } from './ai/validate.js';
import { DEMO_CASE } from './ai/demoCase.js';
import { HttpError } from '../lib/httpError.js';
import { logAi } from '../models/AiLog.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

let provider = null;
/** tests can inject a fake model */
export const __setProvider = (p) => {
  provider = p;
};
async function getProvider() {
  if (provider) return provider;
  if (!env.AI_API_KEY) return null;
  provider ??= await import('./ai/gemini.js');
  return provider;
}

/**
 * Write a new case. Up to 3 attempts: each failed validation is fed back to the
 * model as a repair request, so it fixes its own mistakes instead of starting over.
 */
export async function generateCase({ suspectCount, theme = null } = {}) {
  const ai = await getProvider();
  if (!ai) {
    const { ok, file } = validateCase(structuredClone(DEMO_CASE));
    if (!ok) throw new Error('demo case failed validation');
    return { file, source: 'demo', model: null, attempts: 0 };
  }

  const seeds = { occasion: pick(OCCASIONS), era: pick(ERAS), weather: pick(WEATHER), suspectCount: suspectCount || (Math.random() < 0.35 ? 5 : 4), theme };
  const messages = [{ role: 'user', text: buildUserPrompt(seeds) }];
  let lastErrors = [];
  const started = Date.now();

  for (let attempt = 1; attempt <= 3; attempt++) {
    let result;
    try {
      result = await ai.generateJson({ system: SYSTEM_PROMPT, messages, temperature: attempt === 1 ? 1 : 0.7 });
    } catch (err) {
      console.error('[ai] request failed:', err.message);
      logAi({ kind: 'case', ok: false, attempts: attempt, ms: Date.now() - started, model: env.AI_MODEL, error: String(err.message).slice(0, 200) });
      throw new HttpError(502, 'The case writer could not be reached. Check AI_API_KEY / AI_MODEL and try again.');
    }

    if (!result.json) {
      lastErrors = ['response was not valid JSON'];
    } else {
      const { ok, file, errors } = validateCase(result.json);
      if (ok) {
        logAi({ kind: 'case', ok: true, attempts: attempt, ms: Date.now() - started, model: env.AI_MODEL });
        return { file, source: 'gemini', model: env.AI_MODEL, attempts: attempt };
      }
      lastErrors = errors;
    }
    console.warn(`[ai] attempt ${attempt} rejected: ${lastErrors.join('; ')}`);
    messages.push({ role: 'model', text: result.text.slice(0, 30000) || '{}' });
    messages.push({ role: 'user', text: buildRepairPrompt(lastErrors) });
  }

  logAi({ kind: 'case', ok: false, attempts: 3, ms: Date.now() - started, model: env.AI_MODEL, error: `rejected: ${lastErrors.slice(0, 3).join('; ')}`.slice(0, 200) });
  throw new HttpError(502, 'The case writer produced an unsolvable case three times. Try again.');
}
