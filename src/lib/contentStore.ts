import { lessons as staticLessons } from '../data/curriculum';
import { exercises as staticExercises } from '../data/exercises';
import type { LessonType, Exercise } from '../data/types';
import { supabase } from './supabase';

const staticExerciseIds = new Set(staticExercises.map((e) => e.id));

// ── Lessons (still static-only for now) ──────────────────────────────────────
export function getMergedLessons(): LessonType[] {
  return staticLessons;
}

// ── Exercises — async, merged static + Supabase admin-added ─────────────────
export async function getMergedExercises(): Promise<Exercise[]> {
  try {
    const { data, error } = await supabase.from('exercises').select('id, data');
    if (error || !data) return staticExercises;

    // Build a map of supabase rows — admin may override static exercises by same id
    const supabaseMap = new Map<string, Exercise>();
    for (const row of data) {
      supabaseMap.set(row.id, { tags: [], constraints: [], options: [], blanks: [], ...row.data } as Exercise);
    }

    // Start with static exercises, replace any that are overridden in Supabase
    const merged = staticExercises.map((e) =>
      supabaseMap.has(e.id) ? (supabaseMap.get(e.id) as Exercise) : e
    );

    // Add Supabase-only exercises (admin-created, not in static list)
    for (const [id, ex] of supabaseMap.entries()) {
      if (!staticExerciseIds.has(id)) merged.push(ex);
    }

    return merged;
  } catch {
    return staticExercises;
  }
}

// ── Admin exercise persistence ───────────────────────────────────────────────

/** Upsert a single exercise to Supabase. */
export async function upsertExercise(exercise: Exercise): Promise<void> {
  const { error } = await supabase
    .from('exercises')
    .upsert({ id: exercise.id, data: exercise, updated_at: new Date().toISOString() });
  if (error) console.error('[exercises] upsert error:', error.message);
}

/** Delete a single exercise from Supabase. */
export async function deleteExercise(id: string): Promise<void> {
  const { error } = await supabase.from('exercises').delete().eq('id', id);
  if (error) console.error('[exercises] delete error:', error.message);
}
