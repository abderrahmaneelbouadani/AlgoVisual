import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BookOpen, Code2, Cpu, Network, RotateCcw, Check,
  ChevronLeft, ChevronRight, ArrowRight, Info, AlertTriangle,
  Lightbulb, CheckCircle2, Menu, X,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeBlock } from '../components/ui/CodeBlock';
import { ConceptTable } from '../components/ui/ConceptTable';
import { useState } from 'react';
import { getMergedLessons } from '../lib/contentStore';
import { useProgressStore } from '../store/progressStore';
import { useSettingsStore } from '../store/settingsStore';

const lessonIcons: Record<string, any> = {
  Variable: BookOpen,
  Code2,
  Cpu,
  Network,
  Loop: RotateCcw,
};

const variantIcon: Record<string, any> = {
  info:    Info,
  warning: AlertTriangle,
  success: CheckCircle2,
  tip:     Lightbulb,
};

const variantColors = {
  info: {
    dark:  'bg-blue-500/10 border border-blue-500/20',
    light: 'bg-blue-50 border border-blue-200',
    icon:  'text-blue-400',
    label: 'text-blue-300',
  },
  warning: {
    dark:  'bg-yellow-500/10 border border-yellow-500/20',
    light: 'bg-yellow-50 border border-yellow-200',
    icon:  'text-yellow-400',
    label: 'text-yellow-300',
  },
  success: {
    dark:  'bg-green-500/10 border border-green-500/20',
    light: 'bg-green-50 border border-green-200',
    icon:  'text-green-400',
    label: 'text-green-300',
  },
  tip: {
    dark:  'bg-purple-500/10 border border-purple-500/20',
    light: 'bg-purple-50 border border-purple-200',
    icon:  'text-purple-400',
    label: 'text-purple-300',
  },
};

const sectionLabel = (label: string, isDark: boolean) => (
  <span className={`inline-block text-xs font-bold uppercase tracking-widest mb-1.5 ${
    isDark ? 'text-gray-500' : 'text-gray-400'
  }`}>
    {label}
  </span>
);

export default function Cours() {
  const { t } = useTranslation();
  const [currentLesson, setCurrentLesson] = useState(0);
  const [lessons] = useState(getMergedLessons);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { completedLessons, markLessonComplete, isLessonComplete, awardBadge } = useProgressStore();
  const isDark = useSettingsStore((s) => s.theme) === 'dark';

  const lesson = lessons[currentLesson];
  const Icon = lessonIcons[lesson?.icon] || BookOpen;

  const goToLesson = (idx: number) => {
    setCurrentLesson(idx);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMarkSeen = (lessonId: string) => {
    markLessonComplete(lessonId);
    // Award all-lessons badge if every lesson is now complete
    const allIds = lessons.map((l: any) => l.id);
    const doneAfter = new Set([...completedLessons, lessonId]);
    if (allIds.every((id: string) => doneAfter.has(id))) awardBadge('all-lessons');
  };

  return (
    <div className={`min-h-screen p-4 md:p-6 ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className={`text-2xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {t('cours.moduleTitle')}
            </h1>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1`}>
              {t('cours.progress', { done: completedLessons.length, total: lessons.length })}
            </p>
          </div>
          {/* Mobile: hamburger to open sidebar */}
          <button
            onClick={() => setSidebarOpen(v => !v)}
            className={`md:hidden p-2 rounded-lg ${isDark ? 'bg-[#131620] text-gray-300' : 'bg-white text-gray-700'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <div className="flex flex-col md:flex-row gap-6">
          {/* ── Sidebar ───────────────────────────────────────────────── */}
          <aside className={`w-full md:w-64 flex-shrink-0 ${sidebarOpen ? 'block' : 'hidden'} md:block`}>
            <Card className={`sticky top-24 ${isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'}`}>
              <nav className="space-y-1">
                {lessons.map((l: any, idx: number) => {
                  const LessonIcon = lessonIcons[l.icon] || BookOpen;
                  const isComplete = isLessonComplete(l.id);
                  const isActive = idx === currentLesson;
                  return (
                    <button
                      key={l.id}
                      onClick={() => { goToLesson(idx); setSidebarOpen(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                        isActive
                          ? 'bg-[#6366F1]/15 text-[#818CF8]'
                          : isDark
                          ? 'text-gray-400 hover:text-white hover:bg-[#1A1D2E]'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                    >
                      <LessonIcon className="w-4 h-4 shrink-0" />
                      <span className="text-sm flex-1">{l.number}. {t(l.titleKey)}</span>
                      {isComplete && <Check className="w-4 h-4 text-green-500 shrink-0" />}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-4 pt-4 border-t border-[rgba(255,255,255,0.06)]">
                <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'} mb-2`}>
                  Progression
                </div>
                <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-[#1A1D2E]' : 'bg-gray-200'}`}>
                  <div
                    className="h-full bg-[#6366F1] rounded-full transition-all"
                    style={{ width: `${(completedLessons.length / lessons.length) * 100}%` }}
                  />
                </div>
              </div>
            </Card>
          </aside>

          {/* ── Main content ──────────────────────────────────────────── */}
          <main className="flex-1 min-w-0">
            {lesson && (
              <motion.div
                key={lesson.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <Card className={`mb-4 ${isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'}`}>
                  {/* Lesson header */}
                  <div className="flex items-start gap-4 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-[#6366F1]/15 flex items-center justify-center shrink-0">
                      <Icon className="w-6 h-6 text-[#818CF8]" />
                    </div>
                    <div className="flex-1">
                      <div className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                        Leçon {lesson.number}
                      </div>
                      <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {t(lesson.titleKey)}
                      </h2>
                      <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1`}>
                        {lesson.subtitle}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-3">
                        {lesson.tags.map((tag: string) => (
                          <span
                            key={tag}
                            className={`px-2 py-0.5 text-xs rounded ${
                              isDark ? 'bg-[#1A1D2E] text-gray-400' : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                        <span className={`px-2 py-0.5 text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                          {t('cours.duration', { min: lesson.duration })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Concepts */}
                  <div className="space-y-4">
                    {lesson.concepts.map((concept: any, idx: number) => {
                      const variant = concept.variant || 'info';
                      const colors = variantColors[variant as keyof typeof variantColors] || variantColors.info;
                      const VIcon = variantIcon[variant] || Info;

                      return (
                        <div
                          key={idx}
                          className={`p-4 rounded-lg ${
                            isDark ? colors.dark : colors.light
                          }`}
                        >
                          {/* Title row */}
                          <div className="flex items-start gap-2 mb-2">
                            <VIcon className={`w-4 h-4 mt-0.5 shrink-0 ${colors.icon}`} />
                            <h4 className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                              {concept.title}
                            </h4>
                          </div>

                          {/* Definition text */}
                          {concept.content && (
                            <p className={`text-sm whitespace-pre-line leading-relaxed ${
                              isDark ? 'text-gray-300' : 'text-gray-700'
                            } pl-6`}>
                              {concept.content}
                            </p>
                          )}

                          {/* Table (types / operators) */}
                          {concept.table && (
                            <div className="pl-6">
                              <ConceptTable
                                headers={concept.table.headers}
                                rows={concept.table.rows}
                                isDark={isDark}
                              />
                            </div>
                          )}

                          {/* Syntax block */}
                          {concept.syntax && (
                            <div className="pl-6 mt-3">
                              {sectionLabel('Syntaxe', isDark)}
                              <CodeBlock code={concept.syntax} />
                            </div>
                          )}

                          {/* Example block */}
                          {concept.example && (
                            <div className="pl-6 mt-3">
                              {sectionLabel('Exemple', isDark)}
                              <CodeBlock code={concept.example} />
                            </div>
                          )}

                          {/* Legacy code field (backward compat) */}
                          {concept.code && !concept.syntax && !concept.example && (
                            <div className="pl-6 mt-3">
                              <CodeBlock code={concept.code} />
                            </div>
                          )}

                          {/* Note / blockquote */}
                          {concept.note && (
                            <p className={`pl-6 mt-3 text-xs italic border-l-2 pl-3 leading-relaxed ${
                              isDark
                                ? 'border-gray-600 text-gray-400'
                                : 'border-gray-300 text-gray-500'
                            }`}>
                              {concept.note}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Full algorithm examples */}
                  {lesson.examples && lesson.examples.length > 0 && (
                    <div className={`mt-6 pt-6 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                      <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'} mb-3`}>
                        Algorithme complet
                      </h4>
                      <div className="space-y-2">
                        {lesson.examples.slice(0, 3).map((ex: string, idx: number) => (
                          <CodeBlock key={idx} code={ex} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Navigation footer */}
                  <div className="mt-6 flex items-center justify-between gap-2 flex-wrap">
                    <Button
                      variant="ghost"
                      disabled={currentLesson === 0}
                      onClick={() => goToLesson(currentLesson - 1)}
                    >
                      <ChevronLeft className="w-4 h-4" />
                      {t('common.previous')}
                    </Button>

                    {!isLessonComplete(lesson.id) && (
                      <Button onClick={() => handleMarkSeen(lesson.id)}>
                        <Check className="w-4 h-4" />
                        Marquer comme vu
                      </Button>
                    )}

                    <Link to="/visualiseur">
                      <Button variant="secondary">
                        {t('common.tryInVisualizer')}
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>

                    <Button
                      variant="ghost"
                      disabled={currentLesson === lessons.length - 1}
                      onClick={() => goToLesson(currentLesson + 1)}
                    >
                      {t('common.next')}
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
