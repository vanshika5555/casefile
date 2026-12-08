/**
 * Difficulty shapes the whole case: how many suspects the AI writes, how much
 * evidence is locked, how many questions each suspect will take, how much
 * slack the scoring allows, and a final score multiplier.
 */
export const DIFFICULTIES = {
  easy: { label: 'Easy', suspects: 4, lockDelta: -1, questions: 16, freeQuestions: 22, freeRooms: 6, multiplier: 0.75 },
  normal: { label: 'Normal', suspects: null, lockDelta: 0, questions: 12, freeQuestions: 15, freeRooms: 4, multiplier: 1 },
  nightmare: { label: 'Nightmare', suspects: 5, lockDelta: 2, questions: 7, freeQuestions: 10, freeRooms: 3, multiplier: 1.5 },
};
export const DIFFICULTY_IDS = Object.keys(DIFFICULTIES);
export const difficultyOf = (doc) => DIFFICULTIES[doc?.difficulty] || DIFFICULTIES.normal;

export const MAX_HINTS = 3;
export const HINT_COST = 100;
