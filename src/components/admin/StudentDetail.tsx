/**
 * Per-student analytics shown inside the admin's expanded learner row.
 *
 *   • 3 KPI tiles  — exercises done / avg score / current streak
 *   • Score distribution         (bar chart, 5 buckets)
 *   • Progress by concept        (horizontal bars: done / total per concept)
 *   • Performance by type        (avg score per exercise type)
 *   • 30-day activity            (area chart)
 *
 * Pure derived view — no internal state, no fetching.  Receives the student's
 * progress blob + the exercise/lesson catalogue, computes everything with
 * useMemo, renders with recharts.
 */
import { useMemo, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area,
} from 'recharts';
import { Trophy, Flame, Target, BookOpen, Check, Circle, X } from 'lucide-react';
import type { Exercise, LessonType } from '../../data/types';
import { totalEarnedPoints, totalMaxPoints, scoreToPoints, maxPoints } from '../../utils/scoring';

interface StudentProgress {
  completedLessons?:   string[];
  completedExercises?: string[];
  scores?:             Record<string, number>;
  activityHistory?:    Record<string, number>;
}

interface StudentDetailProps {
  progress:      StudentProgress;
  exercises:     Exercise[];
  lessons:       LessonType[];
  isDark:        boolean;
  /** Resolves a concept id ("variables-types") to a display label. */
  conceptTitle:  (id: string) => string;
}

const TYPE_LABEL: Record<string, string> = {
  mcq: 'QCM', 'fill-blanks': 'Compléter', problem: 'Problèmes', 'bug-fix': 'Trouve le bug',
};

const todayKey = () => new Date().toISOString().split('T')[0];
function lastNDays(n: number): string[] {
  const out: string[] = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d);
    x.setDate(d.getDate() - i);
    out.push(x.toISOString().split('T')[0]);
  }
  return out;
}
export function StudentDetail({
  progress, exercises, lessons, isDark, conceptTitle,
}: StudentDetailProps) {
  const scores       = progress.scores ?? {};
  const completedSet = useMemo(() => new Set(progress.completedExercises ?? []), [progress.completedExercises]);
  const lessonDoneSet = useMemo(() => new Set(progress.completedLessons ?? []), [progress.completedLessons]);
  const history      = progress.activityHistory ?? {};

  const lessonsDone  = lessons.filter(l => lessonDoneSet.has(l.id)).length;

  /* ── KPI math ───────────────────────────────────────────────────────────── */
  const kpis = useMemo(() => {
    const doneCount  = completedSet.size;
    const earnedPts  = totalEarnedPoints(exercises, scores);
    const maxPts     = totalMaxPoints(exercises);

    // Streak — consecutive days ending today with at least one activity.
    let streak = 0;
    const d = new Date();
    while (true) {
      const k = d.toISOString().split('T')[0];
      if ((history[k] ?? 0) > 0) { streak++; d.setDate(d.getDate() - 1); }
      else break;
      if (streak > 365) break; // safety
    }

    return { doneCount, earnedPts, maxPts, streak };
  }, [completedSet, scores, history, exercises]);

  /* ── Score distribution (5 buckets) ─────────────────────────────────────── */
  const scoreBuckets = useMemo(() => {
    const buckets = [
      { range: '0–20',   min: 0,  max: 20,  count: 0 },
      { range: '20–40',  min: 20, max: 40,  count: 0 },
      { range: '40–60',  min: 40, max: 60,  count: 0 },
      { range: '60–80',  min: 60, max: 80,  count: 0 },
      { range: '80–100', min: 80, max: 101, count: 0 },
    ];
    for (const s of Object.values(scores)) {
      const b = buckets.find(b => s >= b.min && s < b.max);
      if (b) b.count++;
    }
    return buckets.map(({ range, count }) => ({ range, count }));
  }, [scores]);

  /* ── Progress by concept ────────────────────────────────────────────────── */
  const conceptProgress = useMemo(() => {
    const total = new Map<string, number>();
    const done  = new Map<string, number>();
    for (const ex of exercises) {
      const c = ex.concept || 'general';
      total.set(c, (total.get(c) ?? 0) + 1);
      if (completedSet.has(ex.id)) done.set(c, (done.get(c) ?? 0) + 1);
    }
    // Preserve the lesson order (pedagogical order)
    const lessonOrder = new Map<string, number>();
    lessons.forEach((l, i) => lessonOrder.set(l.id, i));
    return [...total.entries()]
      .sort((a, b) => (lessonOrder.get(a[0]) ?? 1e6) - (lessonOrder.get(b[0]) ?? 1e6))
      .map(([conceptId, t]) => ({
        concept: conceptTitle(conceptId),
        done:    done.get(conceptId) ?? 0,
        total:   t,
      }));
  }, [exercises, lessons, completedSet, conceptTitle]);

  /* ── Performance by exercise type ───────────────────────────────────────── */
  const typePerformance = useMemo(() => {
    const sumByType  = new Map<string, number>();
    const cntByType  = new Map<string, number>();
    for (const ex of exercises) {
      const s = scores[ex.id];
      if (s === undefined) continue;
      sumByType.set(ex.type, (sumByType.get(ex.type) ?? 0) + s);
      cntByType.set(ex.type, (cntByType.get(ex.type) ?? 0) + 1);
    }
    return (['mcq', 'fill-blanks', 'problem', 'bug-fix'] as const).map((t) => ({
      type:     TYPE_LABEL[t],
      avgScore: cntByType.get(t)
        ? Math.round((sumByType.get(t) ?? 0) / (cntByType.get(t) ?? 1))
        : 0,
    }));
  }, [exercises, scores]);

  /* ── 30-day activity ────────────────────────────────────────────────────── */
  const activity = useMemo(() => {
    return lastNDays(30).map(day => ({
      day:   day.slice(5),                      // "MM-DD"
      count: history[day] ?? 0,
    }));
  }, [history]);

  /* ── Theme tokens for the charts ────────────────────────────────────────── */
  const axisColor    = isDark ? '#9CA3AF' : '#6B7280';
  const gridColor    = isDark ? '#1F2937' : '#E5E7EB';
  const tooltipBg    = isDark ? '#0d0f1a' : '#ffffff';
  const tooltipBd    = isDark ? '#1F2937' : '#E5E7EB';
  const cardBg       = isDark ? 'bg-[#131620] border-gray-700' : 'bg-white border-gray-200';
  const subText      = isDark ? 'text-gray-400' : 'text-gray-500';
  const titleText    = isDark ? 'text-white' : 'text-gray-900';

  const ChartCard = ({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) => (
    <div className={`rounded-xl border p-4 ${cardBg}`}>
      <h4 className={`text-sm font-semibold ${titleText}`}>{title}</h4>
      {subtitle && <p className={`text-xs mt-0.5 ${subText}`}>{subtitle}</p>}
      <div className="h-48 mt-3">{children}</div>
    </div>
  );

  const hasAnyScore = Object.keys(scores).length > 0;
  const hasAnyActivity = Object.keys(history).length > 0;

  // Which KPI panel (if any) the admin has clicked open below the tiles.
  // null  → no panel shown
  // 'ex'  → done / not-done exercise split
  // 'pts' → per-exercise point breakdown
  const [kpiDetail, setKpiDetail] = useState<null | 'ex' | 'pts'>(null);
  const toggleDetail = (key: 'ex' | 'pts') => setKpiDetail(k => (k === key ? null : key));

  const doneExercises   = exercises.filter(e =>  completedSet.has(e.id));
  const undoneExercises = exercises.filter(e => !completedSet.has(e.id));

  // Per-exercise point breakdown — shows every exercise the student earned
  // points from (sorted by points DESC), plus a tail of zero-point exercises.
  const pointsBreakdown = useMemo(() => {
    return exercises
      .map(ex => {
        const s   = scores[ex.id];
        const pts = scoreToPoints(s, ex.difficulty);
        const max = maxPoints(ex.difficulty);
        return { ex, pts, max, score: s ?? null };
      })
      .sort((a, b) => b.pts - a.pts);
  }, [exercises, scores]);

  return (
    <div className="space-y-3 pt-3">
      {/* ── KPI tiles ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => toggleDetail('ex')}
          title="Voir les exercices terminés / non terminés"
          className={`text-left rounded-xl border p-3 flex items-center gap-3 transition-all ${cardBg} ${
            kpiDetail === 'ex'
              ? 'ring-2 ring-[#6366F1]/60'
              : isDark ? 'hover:bg-[#1A1D2E]' : 'hover:bg-gray-50'
          }`}
        >
          <div className="w-9 h-9 rounded-lg bg-[#6366F1]/15 text-[#818CF8] flex items-center justify-center shrink-0">
            <Target className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className={`text-[10px] font-medium uppercase tracking-wide ${subText}`}>Exercices</div>
            <div className={`text-lg font-bold ${titleText}`}>{kpis.doneCount}/{exercises.length}</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => toggleDetail('pts')}
          title="Voir le détail des points par exercice"
          className={`text-left rounded-xl border p-3 flex items-center gap-3 transition-all ${cardBg} ${
            kpiDetail === 'pts'
              ? 'ring-2 ring-[#F472B6]/60'
              : isDark ? 'hover:bg-[#1A1D2E]' : 'hover:bg-gray-50'
          }`}
        >
          <div className="w-9 h-9 rounded-lg bg-[#F472B6]/15 text-[#F472B6] flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className={`text-[10px] font-medium uppercase tracking-wide ${subText}`}>Points</div>
            <div className={`text-lg font-bold ${titleText}`}>{kpis.earnedPts}/{kpis.maxPts}</div>
          </div>
        </button>
        <div className={`rounded-xl border p-3 flex items-center gap-3 ${cardBg}`}>
          <div className="w-9 h-9 rounded-lg bg-[#34D399]/15 text-[#34D399] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className={`text-[10px] font-medium uppercase tracking-wide ${subText}`}>Cours</div>
            <div className={`text-lg font-bold ${titleText}`}>{lessonsDone}/{lessons.length}</div>
          </div>
        </div>
        <div className={`rounded-xl border p-3 flex items-center gap-3 ${cardBg}`}>
          <div className="w-9 h-9 rounded-lg bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center shrink-0">
            <Flame className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className={`text-[10px] font-medium uppercase tracking-wide ${subText}`}>Série</div>
            <div className={`text-lg font-bold ${titleText}`}>{kpis.streak} j</div>
          </div>
        </div>
      </div>

      {/* ── KPI detail panel (toggled by clicking Exercices / Points) ────── */}
      {kpiDetail !== null && (
        <div className={`rounded-xl border p-4 ${cardBg}`}>
          <div className="flex items-center justify-between mb-3">
            <h4 className={`text-sm font-semibold ${titleText}`}>
              {kpiDetail === 'ex'
                ? `Exercices — ${kpis.doneCount} terminé${kpis.doneCount > 1 ? 's' : ''} / ${undoneExercises.length} restant${undoneExercises.length > 1 ? 's' : ''}`
                : `Points — ${kpis.earnedPts} / ${kpis.maxPts} (par exercice)`}
            </h4>
            <button
              onClick={() => setKpiDetail(null)}
              className={`p-1 rounded ${isDark ? 'hover:bg-[#1A1D2E] text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
              title="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {kpiDetail === 'ex' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Done column */}
              <div>
                <div className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide mb-1.5 ${subText}`}>
                  <Check className="w-3.5 h-3.5 text-[#34D399]" />
                  Terminés ({doneExercises.length})
                </div>
                {doneExercises.length === 0 ? (
                  <p className={`text-xs ${subText}`}>Aucun exercice terminé.</p>
                ) : (
                  <ul className="space-y-1 max-h-72 overflow-y-auto pr-1">
                    {doneExercises.map(ex => {
                      const s = scores[ex.id];
                      return (
                        <li key={ex.id} className={`flex items-center justify-between gap-2 text-xs px-2 py-1 rounded ${isDark ? 'bg-[#0d0f1a]' : 'bg-gray-50'}`}>
                          <span className={`truncate ${titleText}`}>{ex.title}</span>
                          <span className="text-[10px] font-semibold text-[#34D399] shrink-0">
                            {s !== undefined ? `${s}%` : '✓'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              {/* Not-done column */}
              <div>
                <div className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide mb-1.5 ${subText}`}>
                  <Circle className={`w-3.5 h-3.5 ${subText}`} />
                  Non terminés ({undoneExercises.length})
                </div>
                {undoneExercises.length === 0 ? (
                  <p className={`text-xs ${subText}`}>Tout est terminé 🎉</p>
                ) : (
                  <ul className="space-y-1 max-h-72 overflow-y-auto pr-1">
                    {undoneExercises.map(ex => (
                      <li key={ex.id} className={`flex items-center justify-between gap-2 text-xs px-2 py-1 rounded ${isDark ? 'bg-[#0d0f1a]' : 'bg-gray-50'}`}>
                        <span className={`truncate ${subText}`}>{ex.title}</span>
                        <span className={`text-[10px] shrink-0 ${subText}`}>{ex.difficulty}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {kpiDetail === 'pts' && (
            pointsBreakdown.length === 0 ? (
              <p className={`text-xs ${subText}`}>Aucun exercice disponible.</p>
            ) : (
              <ul className="space-y-1 max-h-96 overflow-y-auto pr-1">
                {pointsBreakdown.map(({ ex, pts, max, score }) => (
                  <li
                    key={ex.id}
                    className={`flex items-center justify-between gap-3 text-xs px-2.5 py-1.5 rounded ${isDark ? 'bg-[#0d0f1a]' : 'bg-gray-50'}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0 ${
                          ex.difficulty === 'facile'    ? 'bg-[#34D399]/15 text-[#34D399]' :
                          ex.difficulty === 'moyen'     ? 'bg-[#FBBF24]/15 text-[#FBBF24]' :
                                                          'bg-[#F87171]/15 text-[#F87171]'
                        }`}
                      >
                        {ex.difficulty}
                      </span>
                      <span className={`truncate ${pts > 0 ? titleText : subText}`}>{ex.title}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {score !== null && (
                        <span className={`text-[10px] ${subText}`}>{score}%</span>
                      )}
                      <span className={`text-[11px] font-semibold ${
                        pts === 0    ? subText
                        : pts >= max ? 'text-[#34D399]'
                                     : 'text-[#FBBF24]'
                      }`}>
                        {pts}/{max} pts
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      )}

      {/* ── Cours terminés ───────────────────────────────────────────────── */}
      <div className={`rounded-xl border p-4 ${cardBg}`}>
        <div className="flex items-center justify-between mb-2">
          <h4 className={`text-sm font-semibold ${titleText}`}>Cours terminés</h4>
          <span className={`text-xs ${subText}`}>{lessonsDone}/{lessons.length}</span>
        </div>
        {lessons.length === 0 ? (
          <p className={`text-xs ${subText}`}>Aucun cours.</p>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
            {lessons.map(l => {
              const done = lessonDoneSet.has(l.id);
              return (
                <li key={l.id} className="flex items-center gap-2 text-xs">
                  {done
                    ? <Check className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                    : <Circle className={`w-3.5 h-3.5 shrink-0 ${subText}`} />}
                  <span className={`truncate ${done ? titleText : subText}`}>{conceptTitle(l.id) || l.titleKey}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* ── Charts row 1 ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <ChartCard title="Distribution des scores" subtitle="Par tranche">
          {hasAnyScore ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreBuckets} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="range" stroke={axisColor} fontSize={10} />
                <YAxis allowDecimals={false} stroke={axisColor} fontSize={10} />
                <Tooltip contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBd}`, fontSize: 12 }} />
                <Bar dataKey="count" fill="#6366F1" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart isDark={isDark} label="Aucun score enregistré pour l'instant." />
          )}
        </ChartCard>

        <ChartCard title="Performance par type" subtitle="Score moyen">
          {hasAnyScore ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={typePerformance} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="type" stroke={axisColor} fontSize={10} />
                <YAxis domain={[0, 100]} stroke={axisColor} fontSize={10} />
                <Tooltip
                  contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBd}`, fontSize: 12 }}
                  formatter={(value) => [`${Number(value ?? 0)}/100`, 'Score moyen']}
                />
                <Bar dataKey="avgScore" fill="#34D399" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart isDark={isDark} label="Aucun exercice tenté." />
          )}
        </ChartCard>
      </div>

      {/* ── Charts row 2 ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <ChartCard title="Progrès par concept" subtitle="Faits / total">
          {conceptProgress.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={conceptProgress}
                layout="vertical"
                margin={{ top: 4, right: 16, bottom: 0, left: 80 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" allowDecimals={false} stroke={axisColor} fontSize={10} />
                <YAxis
                  type="category" dataKey="concept" stroke={axisColor} fontSize={10}
                  width={80} interval={0}
                />
                <Tooltip
                  contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBd}`, fontSize: 12 }}
                  formatter={(value, _name, item: any) =>
                    [`${Number(value ?? 0)} / ${item?.payload?.total ?? '?'}`, 'Faits']
                  }
                />
                <Bar dataKey="done" fill="#6366F1" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart isDark={isDark} label="Pas encore d'exercices." />
          )}
        </ChartCard>

        <ChartCard title="Activité (30 j)" subtitle="Actions / jour">
          {hasAnyActivity ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activity} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"  stopColor="#34D399" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#34D399" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="day" stroke={axisColor} fontSize={9} interval={4} />
                <YAxis allowDecimals={false} stroke={axisColor} fontSize={10} />
                <Tooltip contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBd}`, fontSize: 12 }} />
                <Area type="monotone" dataKey="count" stroke="#34D399" fill="url(#actGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart isDark={isDark} label="Aucune activité récente." />
          )}
        </ChartCard>
      </div>
    </div>
  );
}

function EmptyChart({ isDark, label }: { isDark: boolean; label: string }) {
  return (
    <div className={`w-full h-full flex items-center justify-center text-xs ${
      isDark ? 'text-gray-500' : 'text-gray-400'
    }`}>
      {label}
    </div>
  );
}

// today/lastNDays are used only inside this file; we keep them here so the
// component remains self-contained (no shared util file needed).
void todayKey;
