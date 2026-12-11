/**
 * Score an accusation. Pure function — easy to unit test.
 *  - correct killer: 1000 base
 *  - each cited clue that genuinely points to the killer: +150
 *  - each cited red herring: −100
 *  - efficiency: −15 per question beyond 15, −40 per room searched beyond 4
 *  - puzzles: +40 per puzzle solved, −75 per puzzle skipped
 *  - hints: −100 each
 *  - difficulty: free question/room allowance and a final multiplier
 *  - deduction: +150 for the right weapon, +150 for the real motive
 *  - wrong killer: 0
 */
export function scoreAccusation(
  file,
  { suspectId, evidence },
  { questionsAsked, roomsSearched, puzzlesSolved = 0, puzzlesSkipped = 0, hintsUsed = 0, puzzleHints = 0, weaponRight = false, motiveRight = false },
  { label = 'Normal', freeQuestions = 15, freeRooms = 4, multiplier = 1 } = {}
) {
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
    questionsAsked > freeQuestions && { label: `${questionsAsked - freeQuestions} extra question${questionsAsked - freeQuestions > 1 ? "s" : ""}`, points: -15 * (questionsAsked - freeQuestions) },
    roomsSearched > freeRooms && { label: `${roomsSearched - freeRooms} extra room${roomsSearched - freeRooms > 1 ? "s" : ""} searched`, points: -40 * (roomsSearched - freeRooms) },
    weaponRight && { label: 'Named the weapon', points: 150 },
    motiveRight && { label: 'Knew the real motive', points: 150 },
    puzzlesSolved > 0 && { label: `${puzzlesSolved} puzzle${puzzlesSolved > 1 ? 's' : ''} cracked`, points: 40 * puzzlesSolved },
    puzzlesSkipped > 0 && { label: `${puzzlesSkipped} puzzle${puzzlesSkipped > 1 ? 's' : ''} given up`, points: -75 * puzzlesSkipped },
    hintsUsed > 0 && { label: `${hintsUsed} hunch${hintsUsed > 1 ? 'es' : ''} used`, points: -100 * hintsUsed },
    puzzleHints > 0 && { label: `${puzzleHints} puzzle hint${puzzleHints > 1 ? 's' : ''}`, points: -25 * puzzleHints },
  ].filter(Boolean);

  const base = Math.max(100, breakdown.reduce((n, b) => n + b.points, 0));
  const score = Math.round(base * multiplier);
  if (multiplier !== 1) breakdown.push({ label: `${label} ×${multiplier}`, points: score - base });
  return { correct, score, breakdown };
}
