import { env } from '../config/env.js';
import { DailyCase } from '../models/DailyCase.js';
import { generateCase } from './caseGenerator.js';

/** today's key, e.g. "2026-12-08", in the configured time zone */
export function dateKey(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: env.DAILY_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** milliseconds until the next day starts in DAILY_TZ */
export function msUntilNextDay(d = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: env.DAILY_TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(d)
      .map((p) => [p.type, p.value])
  );
  const elapsed = (Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second)) * 1000 + d.getMilliseconds();
  return 864e5 - elapsed;
}

const pending = new Map(); // date → Promise, so one generation per day even under load

/** get (or write) the case for a given day */
export async function getDaily(date = dateKey()) {
  const existing = await DailyCase.findOne({ date }).select('+file');
  if (existing) return existing;
  if (!pending.has(date)) {
    pending.set(
      date,
      (async () => {
        const { file, source, model } = await generateCase();
        try {
          await DailyCase.create({ date, title: file.title, source, model, file });
        } catch (err) {
          if (err.code !== 11000) throw err; // another instance won the race — fine
        }
        return DailyCase.findOne({ date }).select('+file');
      })().finally(() => pending.delete(date))
    );
  }
  return pending.get(date);
}
