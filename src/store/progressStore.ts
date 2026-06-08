import { create } from 'zustand';
import { supabase } from '../lib/supabase';

interface ProgressData {
  completedLessons:   string[];
  completedExercises: string[];
  scores:             Record<string, number>;
  activityHistory:    Record<string, number>;
  mistakes:           Record<string, number>;
  badges:             string[];
}

interface ProgressState extends ProgressData {
  currentUser: string | null;
  userId:      string | null;

  loadUserProgress:     (username: string) => Promise<void>;
  resetProgress:        () => void;

  markLessonComplete:   (lessonId: string)              => void;
  markExerciseComplete: (exerciseId: string, score: number) => void;
  recordActivity:       (date: string)                  => void;
  recordMistake:        (mistakeKey: string)            => void;
  awardBadge:           (id: string)                    => void;

  isLessonComplete:          (lessonId: string)   => boolean;
  isExerciseComplete:        (exerciseId: string) => boolean;
  hasBadge:                  (id: string)         => boolean;
  getTotalScore:             ()                   => number;
  getCompletedLessonsCount:  ()                   => number;
  getCompletedExercisesCount:()                   => number;
  getStreak:                 ()                   => number;

  /** Admin-only: fetch every student's progress from Supabase. */
  getAllUserProgress: () => Promise<Record<string, ProgressData>>;
}

const EMPTY: ProgressData = {
  completedLessons:   [],
  completedExercises: [],
  scores:             {},
  activityHistory:    {},
  mistakes:           {},
  badges:             [],
};

// ── Badge catalogue ──────────────────────────────────────────────────────────
export const BADGE_DEFS: Record<string, { label: string; emoji: string; description: string }> = {
  'first-qcm':     { label: 'Premier QCM',    emoji: '📋', description: 'Premier exercice QCM complété' },
  'first-fill':    { label: 'Compléteur',      emoji: '✏️', description: 'Premier exercice Compléter réussi' },
  'first-problem': { label: 'Algorithmiste',   emoji: '💻', description: 'Premier problème démarré dans le Visualiseur' },
  'all-lessons':   { label: 'Lecteur assidu',  emoji: '📚', description: 'Toutes les leçons vues' },
  'all-exercises': { label: 'Champion',        emoji: '🏆', description: 'Tous les exercices complétés' },
  'streak-3':      { label: 'Régulier',        emoji: '🔥', description: "3 jours consécutifs d'activité" },
  'streak-7':      { label: 'Persévérant',     emoji: '⚡', description: "7 jours consécutifs d'activité" },
};

// ── Streak helper ────────────────────────────────────────────────────────────
export function computeStreak(history: Record<string, number>): number {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 366; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const k = d.toISOString().split('T')[0];
    if (history[k]) streak++;
    else break;
  }
  return streak;
}

// ════════════════════════════════════════════════════════════════════════════
export const useProgressStore = create<ProgressState>()((set, get) => {

  /** Fire-and-forget upsert of current state to Supabase. */
  const sync = () => {
    const s = get();
    if (!s.userId) return;

    supabase.from('progress').upsert({
      user_id:             s.userId,
      completed_lessons:   s.completedLessons,
      completed_exercises: s.completedExercises,
      scores:              s.scores,
      activity_history:    s.activityHistory,
      mistakes:            s.mistakes,
      badges:              s.badges,
      updated_at:          new Date().toISOString(),
    }).then(({ error }) => {
      if (error) console.error('[progress] sync error:', error.message);
    });
  };

  return {
    currentUser: null,
    userId:      null,
    ...EMPTY,

    // ── Load ──────────────────────────────────────────────────────────────
    loadUserProgress: async (username) => {
      // Identify the current Supabase user
      const { data: { user } } = await supabase.auth.getUser();
      const uid = user?.id ?? null;

      if (!uid) {
        set({ currentUser: username, userId: null, ...EMPTY });
        return;
      }

      const { data } = await supabase
        .from('progress')
        .select('*')
        .eq('user_id', uid)
        .maybeSingle();

      set({
        currentUser:        username,
        userId:             uid,
        completedLessons:   data?.completed_lessons   ?? [],
        completedExercises: data?.completed_exercises ?? [],
        scores:             data?.scores              ?? {},
        activityHistory:    data?.activity_history    ?? {},
        mistakes:           data?.mistakes            ?? {},
        badges:             data?.badges              ?? [],
      });
    },

    resetProgress: () => {
      set({ ...EMPTY });
      sync();
    },

    // ── Mutations ─────────────────────────────────────────────────────────
    markLessonComplete: (lessonId) => {
      const { completedLessons } = get();
      if (completedLessons.includes(lessonId)) return;
      set({ completedLessons: [...completedLessons, lessonId] });
      sync();
    },

    markExerciseComplete: (exerciseId, score) => {
      const { completedExercises, scores } = get();
      const currentBest = scores[exerciseId] ?? 0;
      const next: Partial<ProgressData> = {};
      if (!completedExercises.includes(exerciseId))
        next.completedExercises = [...completedExercises, exerciseId];
      if (score > currentBest)
        next.scores = { ...scores, [exerciseId]: score };
      if (Object.keys(next).length > 0) { set(next as any); sync(); }
    },

    recordActivity: (date) => {
      const history = get().activityHistory;
      const updated = { ...history, [date]: (history[date] ?? 0) + 1 };
      set({ activityHistory: updated });

      const streak = computeStreak(updated);
      const badges = get().badges;
      const extra: string[] = [];
      if (streak >= 3 && !badges.includes('streak-3')) extra.push('streak-3');
      if (streak >= 7 && !badges.includes('streak-7')) extra.push('streak-7');
      if (extra.length) set({ badges: [...badges, ...extra] });

      sync();
    },

    recordMistake: (mistakeKey) => {
      const mistakes = get().mistakes;
      set({ mistakes: { ...mistakes, [mistakeKey]: (mistakes[mistakeKey] ?? 0) + 1 } });
      sync();
    },

    awardBadge: (id) => {
      const { badges } = get();
      if (badges.includes(id)) return;
      set({ badges: [...badges, id] });
      sync();
    },

    // ── Reads ─────────────────────────────────────────────────────────────
    isLessonComplete:   (id) => get().completedLessons.includes(id),
    isExerciseComplete: (id) => get().completedExercises.includes(id),
    hasBadge:           (id) => get().badges.includes(id),

    getTotalScore: () => {
      const vals = Object.values(get().scores);
      return vals.length > 0
        ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
        : 0;
    },
    getCompletedLessonsCount:   () => get().completedLessons.length,
    getCompletedExercisesCount: () => get().completedExercises.length,
    getStreak: () => computeStreak(get().activityHistory),

    // ── Admin helper ──────────────────────────────────────────────────────
    getAllUserProgress: async () => {
      const { data, error } = await supabase
        .from('progress')
        .select('user_id, completed_lessons, completed_exercises, scores, activity_history, mistakes, badges');

      if (error || !data) return {};

      // Fetch student profiles to map user_id → display name
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email, status')
        .eq('role', 'student')
        .eq('status', 'approved');

      const idToName: Record<string, string> = {};
      for (const p of profiles ?? []) idToName[p.id] = p.full_name || p.email || p.id;

      const result: Record<string, ProgressData> = {};
      for (const row of data) {
        const username = idToName[row.user_id];
        if (!username) continue;
        result[username] = {
          completedLessons:   row.completed_lessons   ?? [],
          completedExercises: row.completed_exercises ?? [],
          scores:             row.scores              ?? {},
          activityHistory:    row.activity_history    ?? {},
          mistakes:           row.mistakes            ?? {},
          badges:             row.badges              ?? [],
        };
      }
      return result;
    },
  };
});
