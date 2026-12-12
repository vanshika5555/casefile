/**
 * A detective's record, computed from their closed cases: score over time,
 * accuracy by difficulty, how they do at each kind of puzzle, and pace.
 */
export function detectiveStats(cases) {
  const closed = cases
    .filter((c) => c.status !== 'open' && c.accusation)
    .sort((a, b) => new Date(a.accusation.at) - new Date(b.accusation.at));

  const history = closed.slice(-30).map((c) => ({
    at: c.accusation.at,
    title: c.title,
    score: c.accusation.score || 0,
    correct: !!c.accusation.correct,
    difficulty: c.difficulty || 'normal',
    daily: !!c.daily,
  }));

  const byDifficulty = ['easy', 'normal', 'nightmare'].map((d) => {
    const set = closed.filter((c) => (c.difficulty || 'normal') === d);
    const solved = set.filter((c) => c.accusation.correct).length;
    return { difficulty: d, played: set.length, solved };
  });

  const puzzles = {};
  for (const c of closed) {
    for (const [clueId, lock] of Object.entries(c.locks || {})) {
      const via = c.unlocked?.[clueId];
      const p = (puzzles[lock.type] ||= { type: lock.type, solved: 0, skipped: 0, untouched: 0 });
      if (via === 'solved') p.solved += 1;
      else if (via === 'skipped') p.skipped += 1;
      else p.untouched += 1;
    }
  }

  const minutes = closed
    .filter((c) => c.accusation.correct)
    .map((c) => (new Date(c.accusation.at) - new Date(c.createdAt)) / 60000)
    .filter((m) => m > 0 && m < 24 * 60);
  const avg = minutes.length ? minutes.reduce((a, b) => a + b, 0) / minutes.length : null;

  return {
    played: closed.length,
    solved: closed.filter((c) => c.accusation.correct).length,
    bestScore: closed.reduce((m, c) => Math.max(m, c.accusation.score || 0), 0),
    avgMinutes: avg == null ? null : Math.round(avg),
    fastestMinutes: minutes.length ? Math.round(Math.min(...minutes)) : null,
    history,
    byDifficulty,
    puzzles: Object.values(puzzles).sort((a, b) => b.solved + b.skipped - (a.solved + a.skipped)),
  };
}
