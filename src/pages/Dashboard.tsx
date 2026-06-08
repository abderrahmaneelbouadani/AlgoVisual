import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BookOpen, Trophy, Flame, Lightbulb, TrendingUp, Calendar, Zap
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { useProgressStore, BADGE_DEFS } from '../store/progressStore';
import { getMergedLessons, getMergedExercises } from '../lib/contentStore';
import { exercises as staticExercises } from '../data/exercises';
import { useSettingsStore } from '../store/settingsStore';
import type { Exercise } from '../data/types';

export default function Dashboard() {
  const { t } = useTranslation();
  const isDark = useSettingsStore((s) => s.theme) === 'dark';
  const { completedLessons, completedExercises, activityHistory, badges, getTotalScore, getStreak } = useProgressStore();

  const [allExercises, setAllExercises] = useState<Exercise[]>(staticExercises);
  const allLessons = getMergedLessons();

  useEffect(() => {
    getMergedExercises().then(setAllExercises).catch(() => {});
  }, []);
  const totalScore = getTotalScore();
  const streak = getStreak();

  // Count only IDs that still exist in the current exercise/lesson lists
  const validExerciseIds = new Set(allExercises.map(e => e.id));
  const validLessonIds = new Set(allLessons.map(l => l.id));
  const exercisesDone = completedExercises.filter(id => validExerciseIds.has(id)).length;
  const lessonsDone = completedLessons.filter(id => validLessonIds.has(id)).length;

  const stats = [
    {
      label: 'Exercices faits',
      value: exercisesDone,
      total: allExercises.length,
      icon: BookOpen,
      color: 'text-[#6366F1]',
      bg: isDark ? 'bg-[#1A1D2E]' : 'bg-indigo-50',
    },
    {
      label: 'Leçons vues',
      value: lessonsDone,
      total: allLessons.length,
      icon: Trophy,
      color: 'text-[#34D399]',
      bg: isDark ? 'bg-[#1A1D2E]' : 'bg-emerald-50',
    },
    {
      label: 'Score moyen',
      value: totalScore,
      suffix: '%',
      icon: TrendingUp,
      color: 'text-[#FBBF24]',
      bg: isDark ? 'bg-[#1A1D2E]' : 'bg-amber-50',
    },
    {
      label: 'Série actuelle',
      value: streak,
      suffix: streak === 1 ? ' jour' : ' jours',
      icon: Flame,
      color: streak >= 3 ? 'text-orange-400' : 'text-gray-400',
      bg: isDark ? 'bg-[#1A1D2E]' : (streak >= 3 ? 'bg-orange-50' : 'bg-gray-50'),
    },
  ];

  // Real activity from activityHistory (last 7 days)
  const today = new Date();
  const activityData = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (6 - i));
    const key = date.toISOString().split('T')[0];
    return {
      date: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
      value: activityHistory[key] || 0,
    };
  });
  const maxActivity = Math.max(...activityData.map(d => d.value), 1);

  // Dynamic recommendations based on what the user hasn't done yet
  const recommendations: { text: string; path: string }[] = [];
  allExercises
    .filter(e => !completedExercises.includes(e.id))
    .slice(0, 2)
    .forEach(e => recommendations.push({ text: `Faire : ${e.title}`, path: '/exercices' }));
  allLessons
    .filter(l => !completedLessons.includes(l.id))
    .slice(0, 1)
    .forEach(l => recommendations.push({ text: `Voir : ${t(l.titleKey)}`, path: '/cours' }));
  if (recommendations.length === 0) {
    recommendations.push({ text: 'Félicitations ! Tout est terminé.', path: '/dashboard' });
  }

  // Badges: split earned vs locked
  const earnedBadges = Object.entries(BADGE_DEFS).filter(([id]) => badges.includes(id));
  const lockedBadges = Object.entries(BADGE_DEFS).filter(([id]) => !badges.includes(id));

  return (
    <div className={`min-h-screen p-4 md:p-6 ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className={`text-2xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {t('dashboard.title')}
          </h1>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1`}>
            Suivez votre progression
          </p>
        </div>

        {/* 4-column stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
              >
                <Card className={isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{stat.label}</div>
                      <div className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {stat.value}{stat.suffix || ''}
                        {stat.total !== undefined && (
                          <span className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>/{stat.total}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
          {/* Activity chart */}
          <Card className={isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'}>
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-4 h-4 text-[#6366F1]" />
              <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Activité récente</h3>
              {streak > 0 && (
                <span className="ml-auto flex items-center gap-1 text-xs text-orange-400 font-medium">
                  <Flame className="w-3.5 h-3.5" />
                  {streak} jour{streak > 1 ? 's' : ''} de suite
                </span>
              )}
            </div>
            <div className="flex items-end gap-2 h-32">
              {activityData.map((day, idx) => {
                const pct = Math.round((day.value / maxActivity) * 100);
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${pct}%` }}
                      transition={{ delay: idx * 0.05, duration: 0.4 }}
                      className={`w-full rounded-t min-h-[2px] ${pct > 0 ? 'bg-[#6366F1]' : isDark ? 'bg-[#1A1D2E]' : 'bg-gray-200'}`}
                    />
                    <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{day.date}</span>
                  </div>
                );
              })}
            </div>
            {activityData.every(d => d.value === 0) && (
              <p className={`text-xs mt-2 text-center ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                Aucune activité cette semaine
              </p>
            )}
          </Card>

          {/* Recommendations */}
          <Card className={isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'}>
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb className="w-4 h-4 text-yellow-500" />
              <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('dashboard.recommendations')}</h3>
            </div>
            <div className="space-y-3">
              {recommendations.map((rec, idx) => (
                <Link
                  key={idx}
                  to={rec.path}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${isDark ? 'bg-[#1A1D2E] hover:bg-[#21253A]' : 'bg-gray-100 hover:bg-gray-200'}`}
                >
                  <Lightbulb className="w-4 h-4 text-yellow-500 shrink-0" />
                  <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{rec.text}</span>
                </Link>
              ))}
            </div>
          </Card>
        </div>

        {/* Badges section */}
        <Card className={isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'}>
          <div className="flex items-center gap-2 mb-5">
            <Zap className="w-4 h-4 text-[#818CF8]" />
            <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Badges
            </h3>
            <span className={`ml-auto text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              {earnedBadges.length}/{Object.keys(BADGE_DEFS).length} obtenus
            </span>
          </div>

          {earnedBadges.length === 0 && (
            <p className={`text-sm mb-5 ${isDark ? 'text-gray-500' : 'text-gray-400'} italic`}>
              Complétez des exercices et leçons pour débloquer des badges.
            </p>
          )}

          {earnedBadges.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-5">
              {earnedBadges.map(([id, def]) => (
                <motion.div
                  key={id}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  title={def.description}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium
                    ${isDark ? 'bg-[#6366F1]/20 text-[#818CF8] border border-[#6366F1]/30' : 'bg-indigo-50 text-indigo-700 border border-indigo-200'}`}
                >
                  <span className="text-base">{def.emoji}</span>
                  <span>{def.label}</span>
                </motion.div>
              ))}
            </div>
          )}

          {lockedBadges.length > 0 && (
            <>
              <p className={`text-xs mb-3 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>À débloquer :</p>
              <div className="flex flex-wrap gap-2">
                {lockedBadges.map(([id, def]) => (
                  <div
                    key={id}
                    title={def.description}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm
                      ${isDark ? 'bg-[#1A1D2E] text-gray-600 border border-gray-700' : 'bg-gray-100 text-gray-400 border border-gray-200'}`}
                  >
                    <span className="text-base grayscale opacity-40">{def.emoji}</span>
                    <span>{def.label}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
