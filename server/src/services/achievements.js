/** every badge, in display order */
export const ACHIEVEMENTS = [
  { id: 'first_blood', name: 'First Blood', desc: 'Solve your first case.' },
  { id: 'sharp_eye', name: 'Sharp Eye', desc: 'Name the killer with three pieces of genuine evidence.' },
  { id: 'clean_hands', name: 'Clean Hands', desc: 'Solve a case without citing a single red herring or skipping a puzzle.' },
  { id: 'silent_witness', name: 'Silent Witness', desc: 'Solve a case asking six questions or fewer.' },
  { id: 'quick_study', name: 'Quick Study', desc: 'Solve a case within ten minutes of opening it.' },
  { id: 'perfect_night', name: 'Perfect Night', desc: 'Score 1,500 or more on a single case.' },
  { id: 'locksmith', name: 'Locksmith', desc: 'Crack ten puzzles.' },
  { id: 'hot_streak', name: 'Hot Streak', desc: 'Solve three cases in a row.' },
  { id: 'relentless', name: 'Relentless', desc: 'Solve five cases in a row.' },
  { id: 'night_shift', name: 'Night Shift', desc: 'Solve a daily case.' },
  { id: 'week_of_nights', name: 'Week of Nights', desc: 'Solve the daily case seven days in a row.' },
  { id: 'wrong_man', name: 'Wrong Man', desc: 'Accuse an innocent. It happens to the best of us.' },
];

/**
 * Decide which badges a finished accusation earns.
 * ctx: { correct, score, strongEvidence, herrings, skipped, questionsAsked, minutesTaken, daily }
 * user.stats must already include this result.
 */
export function earned(user, ctx) {
  const have = new Set((user.achievements || []).map((a) => a.id));
  const st = user.stats || {};
  const out = [];
  const award = (id, cond) => cond && !have.has(id) && out.push(id);

  award('wrong_man', !ctx.correct);
  if (ctx.correct) {
    award('first_blood', st.casesSolved >= 1);
    award('sharp_eye', ctx.strongEvidence >= 3);
    award('clean_hands', ctx.herrings === 0 && ctx.skipped === 0);
    award('silent_witness', ctx.questionsAsked <= 6);
    award('quick_study', ctx.minutesTaken <= 10);
    award('perfect_night', ctx.score >= 1500);
    award('hot_streak', st.currentStreak >= 3);
    award('relentless', st.currentStreak >= 5);
    award('night_shift', !!ctx.daily);
    award('week_of_nights', (st.dailyStreak || 0) >= 7);
  }
  award('locksmith', (st.puzzlesSolved || 0) >= 10);
  return out;
}

export const achievementById = (id) => ACHIEVEMENTS.find((a) => a.id === id);
