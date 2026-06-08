/**
 * Difficulty-weighted points system.
 *
 * The DB still stores a `score` between 0 and 100 per exercise — that part of
 * the contract is unchanged.  But for everything visible to the user we
 * convert that score into POINTS, weighted by difficulty:
 *
 *   facile     → max 10  pts
 *   moyen      → max 25  pts
 *   difficile  → max 50  pts
 *
 * So a perfect run on a "facile" QCM gives 10 pts; getting 80/100 on a
 * "moyen" exercise gives 20 pts (round(0.80 × 25)).  Failing a "difficile"
 * QCM (score 40) gives 20 pts.  Harder exercises move the dial more.
 */

import type { Exercise } from '../data/types';

export const POINTS_PER_DIFFICULTY: Record<string, number> = {
  facile:    10,
  moyen:     25,
  difficile: 50,
};

/** Cap of points the student can earn from an exercise (its difficulty's max). */
export function maxPoints(difficulty: string): number {
  return POINTS_PER_DIFFICULTY[difficulty] ?? 10;
}

/** Convert an internal 0-100 score into difficulty-weighted points. */
export function scoreToPoints(score: number | undefined, difficulty: string): number {
  if (score === undefined || score === null) return 0;
  return Math.round((score / 100) * maxPoints(difficulty));
}

/** Total possible points across a list of exercises. */
export function totalMaxPoints(exercises: Exercise[]): number {
  return exercises.reduce((sum, ex) => sum + maxPoints(ex.difficulty), 0);
}

/** Total points the student has actually earned across a list. */
export function totalEarnedPoints(
  exercises: Exercise[],
  scores: Record<string, number>,
): number {
  let total = 0;
  for (const ex of exercises) {
    const s = scores[ex.id];
    if (s !== undefined) total += scoreToPoints(s, ex.difficulty);
  }
  return total;
}
