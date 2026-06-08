/**
 * Class Overview Dashboard for the Admin page.
 *
 * Shows at-a-glance class health using data the app already collects:
 *   • 4 KPI cards     — students enrolled / avg completion / active today / avg score
 *   • Histogram       — distribution of average scores across the class
 *   • Activity line   — daily-active students over the last 30 days
 */
import { useMemo } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line,
} from 'recharts';
import { Card } from '../ui/Card';
import { Users, Target, Flame, Star } from 'lucide-react';

// All fields optional — Admin's LearnerProgress passes only what it has.
// Accessors below default to safe empties.
interface ProgressBlob {
  completedExercises?: string[];
  scores?:             Record<string, number>;
  activityHistory?:    Record<string, number>;
}

interface AdminOverviewProps {
  /** {studentDisplayName: ProgressBlob} — what getAllUserProgress already returns. */
  progress: Record<string, ProgressBlob>;
  /** Total number of exercises currently in the catalogue. */
  totalExerciseCount: number;
  isDark: boolean;
}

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

function avg(nums: number[]): number {
  return nums.length === 0 ? 0 : nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function AdminOverview({ progress, totalExerciseCount, isDark }: AdminOverviewProps) {
  const studentNames = Object.keys(progress);
  const studentCount = studentNames.length;

  /* ── KPI math ──────────────────────────────────────────────────────────── */
  const stats = useMemo(() => {
    const today = todayKey();
    let activeToday = 0;
    const completionRates: number[] = [];
    const avgScoresPerStudent: number[] = [];

    for (const name of studentNames) {
      const p = progress[name];
      // Activity check
      if ((p.activityHistory?.[today] ?? 0) > 0) activeToday++;

      // Completion = exercises done / total exercises
      const done = p.completedExercises?.length ?? 0;
      completionRates.push(totalExerciseCount > 0 ? (done / totalExerciseCount) * 100 : 0);

      // Avg score per student (only over the exercises they actually attempted)
      const studentScores = Object.values(p.scores ?? {});
      avgScoresPerStudent.push(avg(studentScores));
    }

    return {
      activeToday,
      avgCompletion: Math.round(avg(completionRates)),
      avgScore:      Math.round(avg(avgScoresPerStudent)),
    };
  }, [progress, studentNames, totalExerciseCount]);

  /* ── Score-distribution histogram ───────────────────────────────────────── */
  const histogramData = useMemo(() => {
    const buckets = [
      { range: '0–20',   min: 0,  max: 20,  count: 0 },
      { range: '20–40',  min: 20, max: 40,  count: 0 },
      { range: '40–60',  min: 40, max: 60,  count: 0 },
      { range: '60–80',  min: 60, max: 80,  count: 0 },
      { range: '80–100', min: 80, max: 101, count: 0 },
    ];
    for (const name of studentNames) {
      const studentAvg = avg(Object.values(progress[name].scores ?? {}));
      const b = buckets.find(b => studentAvg >= b.min && studentAvg < b.max);
      if (b) b.count++;
    }
    return buckets.map(({ range, count }) => ({ range, count }));
  }, [progress, studentNames]);

  /* ── 30-day activity line chart ─────────────────────────────────────────── */
  const activityData = useMemo(() => {
    const days = lastNDays(30);
    return days.map(day => {
      let activeStudents = 0;
      for (const name of studentNames) {
        if ((progress[name].activityHistory?.[day] ?? 0) > 0) activeStudents++;
      }
      // Compact label: "MM-DD"
      const label = day.slice(5);
      return { day: label, active: activeStudents };
    });
  }, [progress, studentNames]);

  /* ── Empty-state ────────────────────────────────────────────────────────── */
  if (studentCount === 0) {
    return (
      <Card className={`${isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'} text-center py-10`}>
        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Aucun élève inscrit pour l'instant. Le tableau de bord s'animera dès la
          première inscription.
        </p>
      </Card>
    );
  }

  /* ── Theme tokens for the charts ────────────────────────────────────────── */
  const axisColor   = isDark ? '#9CA3AF' : '#6B7280';
  const gridColor   = isDark ? '#1F2937' : '#E5E7EB';
  const barColor    = '#6366F1';
  const lineColor   = '#34D399';
  const tooltipBg   = isDark ? '#0d0f1a' : '#ffffff';
  const tooltipBorder = isDark ? '#1F2937' : '#E5E7EB';

  return (
    <div className="space-y-4">
      {/* ── KPI cards ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          icon={Users}
          label="Élèves inscrits"
          value={studentCount}
          accent="text-[#6366F1]"
          isDark={isDark}
        />
        <KpiCard
          icon={Target}
          label="Taux de complétion moyen"
          value={`${stats.avgCompletion}%`}
          accent="text-[#34D399]"
          isDark={isDark}
        />
        <KpiCard
          icon={Flame}
          label="Élèves actifs aujourd'hui"
          value={stats.activeToday}
          accent="text-[#F59E0B]"
          isDark={isDark}
        />
        <KpiCard
          icon={Star}
          label="Score moyen"
          value={`${stats.avgScore}/100`}
          accent="text-[#F472B6]"
          isDark={isDark}
        />
      </div>

      {/* ── Charts row ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Score distribution */}
        <Card className={`${isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'}`}>
          <h3 className={`text-sm font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Distribution des scores
          </h3>
          <p className={`text-xs mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            Combien d'élèves se trouvent dans chaque tranche de score.
          </p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={histogramData} margin={{ top: 6, right: 12, bottom: 6, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="range" stroke={axisColor} fontSize={11} />
                <YAxis allowDecimals={false} stroke={axisColor} fontSize={11} />
                <Tooltip
                  contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBorder}`, fontSize: 12 }}
                  labelStyle={{ color: axisColor }}
                  formatter={(value) => {
                    const v = Number(value ?? 0);
                    return [`${v} élève${v > 1 ? 's' : ''}`, 'Nombre'];
                  }}
                />
                <Bar dataKey="count" fill={barColor} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Activity over time */}
        <Card className={`${isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'}`}>
          <h3 className={`text-sm font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Activité — 30 derniers jours
          </h3>
          <p className={`text-xs mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            Nombre d'élèves actifs par jour.
          </p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={activityData} margin={{ top: 6, right: 12, bottom: 6, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="day" stroke={axisColor} fontSize={10} interval={4} />
                <YAxis allowDecimals={false} stroke={axisColor} fontSize={11} />
                <Tooltip
                  contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBorder}`, fontSize: 12 }}
                  labelStyle={{ color: axisColor }}
                  formatter={(value) => {
                    const v = Number(value ?? 0);
                    return [`${v} élève${v > 1 ? 's' : ''}`, 'Actifs'];
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="active"
                  stroke={lineColor}
                  strokeWidth={2}
                  dot={{ r: 2 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ── KPI card helper ────────────────────────────────────────────────────── */
interface KpiCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  accent: string;
  isDark: boolean;
}
function KpiCard({ icon: Icon, label, value, accent, isDark }: KpiCardProps) {
  return (
    <Card className={`${isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</p>
          <p className={`text-2xl font-bold mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{value}</p>
        </div>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${isDark ? 'bg-[#1A1D2E]' : 'bg-gray-50'}`}>
          <Icon className={`w-4 h-4 ${accent}`} />
        </div>
      </div>
    </Card>
  );
}
