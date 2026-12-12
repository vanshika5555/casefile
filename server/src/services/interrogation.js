import { z } from 'zod';
import { env } from '../config/env.js';
import { logAi } from '../models/AiLog.js';
import { Interrogation, moodFor } from '../models/Interrogation.js';
import { buildSuspectSystem } from './ai/suspectPrompt.js';
import { HttpError } from '../lib/httpError.js';

export const QUESTIONS_PER_SUSPECT = () => env.QUESTIONS_PER_SUSPECT;

const replySchema = z.object({
  reply: z.string().trim().min(1).max(1200),
  stressDelta: z.coerce.number().catch(5).transform((n) => Math.max(-10, Math.min(30, Math.round(n)))),
  revealedKnows: z.array(z.coerce.number().int()).catch([]),
  brokenLies: z.array(z.coerce.number().int()).catch([]),
});

let provider = null;
export const __setInterrogationProvider = (p) => {
  provider = p;
};
async function getProvider() {
  if (provider) return provider;
  if (!env.AI_API_KEY) return null;
  provider = await import('./ai/gemini.js');
  return provider;
}

/** no-key fallback: crude keyword matching so the room is still playable in development */
function demoReply(suspect, question, stress) {
  const q = question.toLowerCase();
  const lieIdx = suspect.lies.findIndex((l) => l.topic.toLowerCase().split(/\W+/).some((w) => w.length > 3 && q.includes(w)));
  const knowIdx = suspect.knows.findIndex((k) => k.toLowerCase().split(/\W+/).some((w) => w.length > 4 && q.includes(w)));
  if (lieIdx >= 0 && stress >= 55) {
    return { reply: `*looks away* Fine. ${suspect.lies[lieIdx].truth} There. Are you satisfied?`, stressDelta: 20, revealedKnows: [], brokenLies: [lieIdx] };
  }
  if (lieIdx >= 0) return { reply: `${suspect.lies[lieIdx].claim} I've said so already.`, stressDelta: 15, revealedKnows: [], brokenLies: [] };
  if (knowIdx >= 0) return { reply: `Well… since you ask. ${suspect.knows[knowIdx]}`, stressDelta: 5, revealedKnows: [knowIdx], brokenLies: [] };
  return { reply: stress > 50 ? 'I have nothing more to say to you.' : suspect.opening, stressDelta: 8, revealedKnows: [], brokenLies: [] };
}

export const notesFor = (file, it) => {
  const s = file.suspects.find((x) => x.id === it.suspectId);
  if (!s) return [];
  return [
    ...it.revealedKnows.map((i) => ({ suspectId: s.id, kind: 'statement', text: s.knows[i] })),
    ...it.brokenLies.map((i) => ({ suspectId: s.id, kind: 'admission', text: `Admitted: ${s.lies[i].truth}` })),
  ].filter((n) => n.text);
};

export function publicInterrogation(file, it, limit = env.QUESTIONS_PER_SUSPECT) {
  const asked = it ? it.messages.filter((m) => m.role === 'detective').length : 0;
  const stress = it?.stress ?? 10;
  return {
    suspectId: it?.suspectId,
    messages: (it?.messages || []).map((m) => ({ role: m.role, text: m.text, mood: m.mood, by: m.by || null, evidence: m.evidence || null, at: m.createdAt })),
    stress,
    mood: moodFor(stress),
    questionsLeft: Math.max(0, limit - asked),
    notes: it ? notesFor(file, it) : [],
  };
}

export async function ask({ caseDoc, owner, suspect, question, limit = env.QUESTIONS_PER_SUSPECT, by = null, evidence = null }) {
  const file = caseDoc.file;
  let it = await Interrogation.findOne({ case: caseDoc._id, suspectId: suspect.id });
  if (!it) it = new Interrogation({ case: caseDoc._id, owner, suspectId: suspect.id, messages: [{ role: 'suspect', text: suspect.opening, mood: 'calm' }] });

  const asked = it.messages.filter((m) => m.role === 'detective').length;
  if (asked >= limit) throw new HttpError(429, `${suspect.name} refuses to answer any more questions.`);

  const ai = await getProvider();
  let out;
  // laying evidence on the table: does it touch this suspect at all?
  const relevant = !!evidence && evidence.pointsTo === suspect.id;
  const firstOpenLie = suspect.lies.findIndex((_, i) => !it.brokenLies.includes(i));
  const evidenceLine = evidence
    ? `\nTHE DETECTIVE LAYS EVIDENCE ON THE TABLE: "${evidence.title}" — ${evidence.description}\n${
        relevant
          ? 'This evidence points at YOU. It contradicts what you have claimed. You are caught: react with visible shock, then admit the truth behind one of your LIES (put its index in brokenLies). stressDelta at least 20. If you are the killer, admit only that lie, never the murder.'
          : 'This evidence has nothing to do with you. Say so, perhaps point at someone else. stressDelta 0 to 5.'
      }`
    : '';

  if (!ai) {
    out = evidence
      ? relevant && firstOpenLie >= 0
        ? { reply: `*goes pale* Where did you find that? …All right. ${suspect.lies[firstOpenLie].truth}`, stressDelta: 25, revealedKnows: [], brokenLies: [firstOpenLie] }
        : { reply: '*barely glances at it* That has nothing to do with me. Ask someone else.', stressDelta: 2, revealedKnows: [], brokenLies: [] }
      : demoReply(suspect, question, it.stress);
  } else {
    const history = it.messages.slice(-20).map((m) => ({ role: m.role === 'detective' ? 'user' : 'model', text: m.text }));
    const messages = [...history, { role: 'user', text: `DETECTIVE: ${question}${evidenceLine}` }];
    // Gemini wants the first turn to be the user's
    while (messages.length && messages[0].role !== 'user') messages.shift();
    let result;
    const started = Date.now();
    try {
      result = await ai.generateJson({ system: buildSuspectSystem(file, suspect, { stress: it.stress }), messages, temperature: 0.9 });
      logAi({ kind: 'reply', ok: true, ms: Date.now() - started, model: env.AI_MODEL });
    } catch (err) {
      logAi({ kind: 'reply', ok: false, ms: Date.now() - started, model: env.AI_MODEL, error: String(err.message).slice(0, 200) });
      console.error('[ai] interrogation failed:', err.message);
      throw new HttpError(502, `${suspect.name} stares at you in silence. (The AI could not be reached — try again.)`);
    }
    const parsed = replySchema.safeParse(result.json);
    out = parsed.success
      ? parsed.data
      : { reply: (result.text || '').replace(/^\{.*"reply"\s*:\s*"|"\s*,.*$/gs, '').slice(0, 800) || '…', stressDelta: 5, revealedKnows: [], brokenLies: [] };
  }

  // the rules of evidence hold even if the model forgets them
  if (evidence) {
    if (relevant) {
      out.stressDelta = Math.max(out.stressDelta, 20);
      if (!out.brokenLies.some((i) => !it.brokenLies.includes(i)) && firstOpenLie >= 0) out.brokenLies = [...out.brokenLies, firstOpenLie];
    } else {
      out.stressDelta = Math.min(out.stressDelta, 5);
      out.brokenLies = [];
    }
  }
  const stress = Math.max(0, Math.min(100, it.stress + out.stressDelta));
  const mood = moodFor(stress);
  const validKnows = [...new Set(out.revealedKnows)].filter((i) => i >= 0 && i < suspect.knows.length && !it.revealedKnows.includes(i));
  const validLies = [...new Set(out.brokenLies)].filter((i) => i >= 0 && i < suspect.lies.length && !it.brokenLies.includes(i));

  const before = notesFor(file, it).length;
  it.messages.push({ role: 'detective', text: question, by, evidence: evidence?.id || null }, { role: 'suspect', text: out.reply, mood });
  it.stress = stress;
  it.revealedKnows.push(...validKnows);
  it.brokenLies.push(...validLies);
  await it.save();

  const pub = publicInterrogation(file, it);
  return { ...pub, newNotes: pub.notes.slice(before), caught: validLies.length > 0 || (relevant && firstOpenLie >= 0) };
}
