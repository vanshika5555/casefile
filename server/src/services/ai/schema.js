import { z } from 'zod';

const str = (min = 1, max = 2000) => z.string().trim().min(min).max(max);

export const suspectSchema = z.object({
  id: str(1, 10),
  name: str(2, 60),
  age: z.coerce.number().int().min(18).max(95),
  gender: z.enum(['male', 'female']),
  occupation: str(2, 80),
  relation: str(2, 160),
  portraitId: z.string().trim().max(20).optional().nullable(),
  personality: str(2, 300),
  alibi: str(5, 500),
  opening: str(5, 300),
  motive: str(5, 600),
  secret: str(5, 600),
  knows: z.array(str(3, 400)).min(1).max(8),
  lies: z.array(z.object({ topic: str(2, 120), claim: str(3, 400), truth: str(3, 400) })).min(1).max(5),
});

export const clueSchema = z.object({
  id: str(1, 10),
  title: str(2, 80),
  roomId: str(2, 20),
  description: str(5, 600),
  pointsTo: z.string().trim().max(10).nullable().optional(),
  redHerring: z.boolean(),
});

export const caseSchema = z.object({
  title: str(3, 80),
  tagline: str(3, 160),
  setting: z.object({ name: str(2, 80), era: str(2, 20), occasion: str(2, 160), weather: str(2, 120) }),
  victim: z.object({
    name: str(2, 60),
    age: z.coerce.number().int().min(18).max(99),
    gender: z.enum(['male', 'female']),
    occupation: str(2, 80),
    portraitId: z.string().trim().max(20).optional().nullable(),
    foundIn: str(2, 20),
    timeFound: str(2, 20),
    causeOfDeath: str(3, 300),
    about: str(10, 800),
  }),
  briefing: str(50, 2500),
  suspects: z.array(suspectSchema).min(4).max(5),
  clues: z.array(clueSchema).min(6).max(9),
  truth: z.object({
    killerId: str(1, 10),
    method: str(5, 600),
    weapon: str(2, 120),
    motive: str(5, 600),
    timeline: z
      .array(
        z.object({
          time: str(2, 20),
          event: str(3, 400),
          // where people ended up at this moment, for the replay; optional so older cases still pass
          moves: z.array(z.object({ who: z.string().trim().max(10), roomId: z.string().trim().max(20) })).max(8).optional(),
        })
      )
      .min(5)
      .max(14),
    solution: z.array(str(5, 400)).min(3).max(6),
  }),
});
