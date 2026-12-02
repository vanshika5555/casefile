/**
 * Score an accusation. Pure function — easy to unit test.
 *  - correct killer: 1000 base
 *  - each cited clue that genuinely points to the killer: +150
 *  - each cited red herring: −100
 *  - efficiency: −15 per question beyond 15, −40 per room searched beyond 4
 *  - puzzles: +40 per puzzle solved, −75 per puzzle skipped
 *  - wrong killer: 0
 */
export function scoreAccusation(file, { suspectId, evidence }, { questionsAsked, roomsSearched, puzzlesSolved = 0, puzzlesSkipped = 0 }) {
  const killer = file.truth.killerId;
  const correct = suspectId === killer;
  const cited = evidence.map((id) => file.clues.find((c) => c.id === id)).filter(Boolean);
  const strong = cited.filter((c) => c.pointsTo === killer && !c.redHerring).length;
  const herrings = cited.filter((c) => c.redHerring).length;

  if (!correct) {
    return { correct, score: 0, breakdown: [{ label: 'Wrong suspect — the killer walks free', points: 0 }] };
  }

  const breakdown = [
    { label: 'Named the killer', points: 1000 },
    strong && { label: `${strong} piece${strong > 1 ? 's' : ''} of evidence that prove it`, points: 150 * strong },
    herrings && { label: `${herrings} red herring${herrings > 1 ? 's' : ''} cited`, points: -100 * herrings },
    questionsAsked > 15 && { label: `${questionsAsked - 15} extra questions`, points: -15 * (questionsAsked - 15) },
    roomsSearched > 4 && { label: `${roomsSearched - 4} extra rooms searched`, points: -40 * (roomsSearched - 4) },
    puzzlesSolved > 0 && { label: `${puzzlesSolved} puzzle${puzzlesSolved > 1 ? 's' : ''} cracked`, points: 40 * puzzlesSolved },
    puzzlesSkipped > 0 && { label: `${puzzlesSkipped} puzzle${puzzlesSkipped > 1 ? 's' : ''} given up`, points: -75 * puzzlesSkipped },
  ].filter(Boolean);

  const score = Math.max(100, breakdown.reduce((n, b) => n + b.points, 0));
  return { correct, score, breakdown };
}
