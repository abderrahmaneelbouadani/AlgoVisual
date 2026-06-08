import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../store/settingsStore';
import { useProgressStore } from '../store/progressStore';
import {
  Trash2, Plus, Save, X, Edit, Check,
  AlertTriangle, BarChart2, FileJson, CheckCircle,
  ClipboardCheck, Code2, Edit3, Bug, UserCheck, UserX, Clock, KeyRound, Copy,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { AdminOverview } from '../components/admin/AdminOverview';
import { StudentDetail } from '../components/admin/StudentDetail';
import { ConceptAccordion } from '../components/exercices/ConceptAccordion';
import type { Exercise, LessonType } from '../data/types';
import { supabase } from '../lib/supabase';
import {
  getMergedExercises,
  upsertExercise,
  deleteExercise as deleteExerciseFromDB,
  getMergedLessons,
} from '../lib/contentStore';

interface LearnerProgress {
  completedLessons?:   string[];
  completedExercises?: string[];
  scores?:             Record<string, number>;
  // Required by AdminOverview chart — date-keyed counter of activities/day.
  activityHistory?:    Record<string, number>;
}

type AdminExercise = Exercise;
type ContentTab = 'mcq' | 'fill-blanks' | 'problem' | 'bug-fix';
type ApprovalStatus = 'pending' | 'approved' | 'rejected';

const CONCEPT_OPTIONS = [
  { value: 'variables-types',        label: 'Variables & Types' },
  { value: 'lire-ecrire-affecter',   label: 'Lire / Écrire / Affecter' },
  { value: 'structure-sequentielle', label: 'Structure séquentielle' },
  { value: 'structure-selective',    label: 'Structure sélective' },
  { value: 'boucles',                label: 'Boucles' },
  { value: 'general',                label: 'Général' },
];

const inputCls = (isDark: boolean) =>
  `w-full p-2 rounded-lg border text-sm ${isDark ? 'border-gray-700 bg-[#1A1D2E] text-white placeholder-gray-500' : 'border-gray-300 bg-white text-gray-900'}`;

const DIFF_OPTIONS = (
  <>
    <option value="facile">Facile</option>
    <option value="moyen">Moyen</option>
    <option value="difficile">Difficile</option>
  </>
);

const TYPE_LABEL: Record<string, string> = {
  mcq: 'QCM', problem: 'Problème', 'fill-blanks': 'Compléter', 'bug-fix': 'Trouve le bug',
};
const TYPE_COLOR: Record<string, string> = {
  mcq: 'bg-[#34D399]/10 text-[#34D399]',
  problem: 'bg-[#6366F1]/20 text-[#818CF8]',
  'fill-blanks': 'bg-amber-500/15 text-amber-400',
  'bug-fix': 'bg-rose-500/15 text-rose-400',
};

/* ── Default blank form state ─────────────────────────────────────────────── */
const emptyMcq = () => ({
  title: '', question: '', opt0: '', opt1: '', opt2: '', opt3: '',
  correctAnswer: 0, explanation: '', concept: 'general', estimatedMinutes: 2,
});
const emptyProblem = () => ({
  title: '', question: '', objective: '', constraints: '', starterCode: '',
  difficulty: 'facile', concept: 'general', estimatedMinutes: 10,
});
const emptyFill = () => ({
  title: '', question: '', template: '', explanation: '',
  difficulty: 'facile', concept: 'general', estimatedMinutes: 3,
  blanks: [{ id: '1', answer: '' }],
});
const emptyBugFix = () => ({
  title: '', question: '', buggyCode: '', solution: '', bugHint: '', explanation: '',
  difficulty: 'facile', concept: 'general', estimatedMinutes: 5,
});

/**
 * Groups admin exercises by concept, in the same pedagogical order as the
 * student's Exercices page (driven by the `lessons` array — concepts not in
 * that list are appended at the end).
 */
function groupAdminByConcept(
  list: Exercise[],
  lessons: LessonType[],
): { conceptId: string; items: Exercise[] }[] {
  const order = new Map<string, number>();
  lessons.forEach((l, i) => order.set(l.id, i));
  const buckets = new Map<string, Exercise[]>();
  for (const ex of list) {
    const key = ex.concept || 'general';
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(ex);
  }
  return [...buckets.entries()]
    .map(([conceptId, items]) => ({ conceptId, items }))
    .sort((a, b) => (order.get(a.conceptId) ?? 1e6) - (order.get(b.conceptId) ?? 1e6));
}

/* ────────────────────────────────────────────────────────────────────────── */
export default function Admin() {
  const { t }  = useTranslation();
  const theme  = useSettingsStore((s) => s.theme);
  const isDark = theme === 'dark';

  /** Translate a concept ID to its display name.  Falls back to the
      hardcoded CONCEPT_OPTIONS label, then to the raw ID. */
  const resolveConceptTitle = (conceptId: string): string => {
    const lesson = lessons.find(l => l.id === conceptId);
    if (lesson) {
      const translated = t(lesson.titleKey);
      if (translated && translated !== lesson.titleKey) return translated;
    }
    const opt = CONCEPT_OPTIONS.find(o => o.value === conceptId);
    return opt?.label ?? conceptId;
  };

  const [allProgress,      setAllProgress]      = useState<Record<string, LearnerProgress>>({});
  const [users,            setUsers]            = useState<Record<string, any>>({});
  const [activeTab,        setActiveTab]        = useState<'overview' | 'learners' | 'content'>('overview');
  const [contentTab,       setContentTab]       = useState<ContentTab>('mcq');

  const [exercisesList, setExercisesList] = useState<AdminExercise[]>([]);
  const [lessons]   = useState<LessonType[]>(() => getMergedLessons());
  const [editingId,  setEditingId]  = useState<string | null>(null);
  const [editForm,   setEditForm]   = useState<AdminExercise | null>(null);
  const [addingOpen, setAddingOpen] = useState(false);

  // Accordion open/closed state — keyed by concept ID, scoped to the current
  // ContentTab so collapsing within QCM doesn't affect Compléter.
  const [openAdminConcepts, setOpenAdminConcepts] = useState<Set<string>>(new Set());
  const adminAccKey = (tab: ContentTab, conceptId: string) => `${tab}::${conceptId}`;
  const isAdminConceptOpen = (tab: ContentTab, conceptId: string) =>
    openAdminConcepts.has(adminAccKey(tab, conceptId));
  const toggleAdminConcept = (tab: ContentTab, conceptId: string) => {
    setOpenAdminConcepts(prev => {
      const next = new Set(prev);
      const k = adminAccKey(tab, conceptId);
      if (next.has(k)) next.delete(k); else next.add(k);
      return next;
    });
  };

  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);
  const [importMsg, setImportMsg]  = useState<{ ok: boolean; text: string } | null>(null);
  const [tempPasswords, setTempPasswords] = useState<Record<string, string>>({});

  const [newMcq,     setNewMcq]     = useState(emptyMcq);
  const [newProblem, setNewProblem] = useState(emptyProblem);
  const [newFill,    setNewFill]    = useState(emptyFill);
  const [newBugFix,  setNewBugFix]  = useState(emptyBugFix);

  // Generic confirmation dialog state — replaces native window.confirm().
  // We store the action to run on "yes" so the same dialog can be reused
  // for "delete student", "delete exercise", "clear all data", etc.
  const [confirm, setConfirm] = useState<{
    title:   string;
    message: string;
    confirmLabel?: string;
    onYes:   () => void | Promise<void>;
  } | null>(null);

  const getAllUserProgress = useProgressStore((s) => s.getAllUserProgress);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadUsersAndProgress();
    loadExercises();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── User + progress loading ──────────────────────────────────────────── */
  const loadUsersAndProgress = async () => {
    try {
      // Fetch student profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email, role, status, created_at')
        .eq('role', 'student');

      const usersMap: Record<string, any> = {};
      for (const p of profiles ?? []) {
        const displayKey = p.full_name || p.email || p.id;
        usersMap[displayKey] = {
          role: p.role,
          id: p.id,
          email: p.email,
          status: (p.status ?? 'approved') as ApprovalStatus,
          createdAt: p.created_at,
        };
      }
      setUsers(usersMap);

      // Fetch all progress
      const progress = await getAllUserProgress();
      setAllProgress(progress as Record<string, LearnerProgress>);
    } catch (e) {
      console.error('[admin] loadUsersAndProgress:', e);
    }
  };

  /* ── Exercise loading ─────────────────────────────────────────────────── */
  const loadExercises = async () => {
    const merged = await getMergedExercises();
    setExercisesList(merged);
  };


  /**
   * Update local state AND persist the changed exercise to Supabase.
   * `persist` takes the full new list so callers don't change their shape.
   */
  const persist = (list: AdminExercise[], changedExercise?: AdminExercise) => {
    setExercisesList(list);
    if (changedExercise) {
      upsertExercise(changedExercise);
    }
  };

  /**
   * Remove an exercise from local state AND from Supabase.
   */
  const persistDelete = (id: string) => {
    setExercisesList((prev) => prev.filter((e) => e.id !== id));
    deleteExerciseFromDB(id);
  };

  /* ── Edit ─────────────────────────────────────────────────────────────── */
  const startEdit = (ex: AdminExercise) => {
    setEditingId(ex.id);
    setEditForm({ ...ex, options: ex.options ? [...ex.options] : ['', '', '', ''] });
    setAddingOpen(false);
  };
  const cancelEdit = () => { setEditingId(null); setEditForm(null); };
  const saveEdit = () => {
    if (!editForm) return;
    const newList = exercisesList.map(e => e.id === editForm.id ? editForm : e);
    persist(newList, editForm);
    setEditingId(null); setEditForm(null);
  };
  const setFormOpt = (i: number, val: string) => {
    if (!editForm) return;
    const opts = [...(editForm.options || ['', '', '', ''])];
    opts[i] = val;
    setEditForm({ ...editForm, options: opts });
  };
  const setEditBlank = (i: number, field: 'id' | 'answer', val: string) => {
    if (!editForm) return;
    const blanks = [...(editForm.blanks || [])];
    blanks[i] = { ...blanks[i], [field]: val };
    setEditForm({ ...editForm, blanks });
  };
  const addEditBlank = () => {
    if (!editForm) return;
    const blanks = [...(editForm.blanks || [])];
    blanks.push({ id: String(blanks.length + 1), answer: '' });
    setEditForm({ ...editForm, blanks });
  };
  const removeEditBlank = (i: number) => {
    if (!editForm) return;
    const blanks = (editForm.blanks || [])
      .filter((_, idx) => idx !== i)
      .map((b, idx) => ({ ...b, id: String(idx + 1) }));
    setEditForm({ ...editForm, blanks });
  };

  /* ── Delete ───────────────────────────────────────────────────────────── */
  const deleteExercise = (id: string) => {
    setConfirm({
      title:   'Supprimer cet exercice ?',
      message: 'Êtes-vous sûr ? Cette action est irréversible.',
      confirmLabel: 'Supprimer',
      onYes: () => persistDelete(id),
    });
  };

  /* ── Add MCQ ──────────────────────────────────────────────────────────── */
  const addMcq = () => {
    if (!newMcq.title.trim() || !newMcq.question.trim()) return;
    const ex: AdminExercise = {
      id: 'ex-' + Date.now(),
      title: newMcq.title, type: 'mcq',
      difficulty: 'facile', concept: newMcq.concept, tags: ['QCM'],
      question: newMcq.question,
      options: [newMcq.opt0, newMcq.opt1, newMcq.opt2, newMcq.opt3].filter(o => o.trim()),
      correctAnswer: newMcq.correctAnswer,
      explanation: newMcq.explanation || undefined,
      estimatedMinutes: newMcq.estimatedMinutes,
    };
    persist([...exercisesList, ex], ex);
    setNewMcq(emptyMcq()); setAddingOpen(false);
  };

  /* ── Add Problem ──────────────────────────────────────────────────────── */
  const addProblem = () => {
    if (!newProblem.title.trim() || !newProblem.question.trim()) return;
    const ex: AdminExercise = {
      id: 'prob-' + Date.now(),
      title: newProblem.title, type: 'problem',
      difficulty: newProblem.difficulty as 'facile' | 'moyen' | 'difficile',
      concept: newProblem.concept, tags: ['Problème'],
      question: newProblem.question,
      objective: newProblem.objective || undefined,
      constraints: newProblem.constraints.split('\n').filter(c => c.trim()),
      starterCode: newProblem.starterCode || undefined,
      estimatedMinutes: newProblem.estimatedMinutes,
    };
    persist([...exercisesList, ex], ex);
    setNewProblem(emptyProblem()); setAddingOpen(false);
  };

  /* ── Add Bug-fix exercise ─────────────────────────────────────────────── */
  const addBugFix = () => {
    if (!newBugFix.title.trim() || !newBugFix.question.trim() ||
        !newBugFix.buggyCode.trim() || !newBugFix.solution.trim()) return;
    const ex: AdminExercise = {
      id: 'bug-' + Date.now(),
      title: newBugFix.title, type: 'bug-fix',
      difficulty: newBugFix.difficulty as 'facile' | 'moyen' | 'difficile',
      concept: newBugFix.concept, tags: ['Bug'],
      question: newBugFix.question,
      buggyCode: newBugFix.buggyCode,
      solution: newBugFix.solution,
      bugHint: newBugFix.bugHint || undefined,
      explanation: newBugFix.explanation || undefined,
      estimatedMinutes: newBugFix.estimatedMinutes,
    };
    persist([...exercisesList, ex], ex);
    setNewBugFix(emptyBugFix()); setAddingOpen(false);
  };

  /* ── Add Fill-blank ───────────────────────────────────────────────────── */
  const addFill = () => {
    if (!newFill.title.trim() || !newFill.question.trim() || !newFill.template.trim()) return;
    if (newFill.blanks.some(b => !b.answer.trim())) return;
    const ex: AdminExercise = {
      id: 'fill-' + Date.now(),
      title: newFill.title, type: 'fill-blanks',
      difficulty: newFill.difficulty as 'facile' | 'moyen' | 'difficile',
      concept: newFill.concept, tags: ['Compléter'],
      question: newFill.question,
      template: newFill.template,
      blanks: newFill.blanks,
      explanation: newFill.explanation || undefined,
      estimatedMinutes: newFill.estimatedMinutes,
    };
    persist([...exercisesList, ex], ex);
    setNewFill(emptyFill()); setAddingOpen(false);
  };

  const setFillBlank = (i: number, field: 'id' | 'answer', val: string) => {
    const blanks = [...newFill.blanks];
    blanks[i] = { ...blanks[i], [field]: val };
    setNewFill({ ...newFill, blanks });
  };
  const addFillBlank = () =>
    setNewFill({ ...newFill, blanks: [...newFill.blanks, { id: String(newFill.blanks.length + 1), answer: '' }] });
  const removeFillBlank = (i: number) =>
    setNewFill({
      ...newFill,
      blanks: newFill.blanks.filter((_, idx) => idx !== i).map((b, idx) => ({ ...b, id: String(idx + 1) })),
    });

  /* ── JSON import ──────────────────────────────────────────────────────── */
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (!Array.isArray(data)) throw new Error('Le fichier doit contenir un tableau JSON.');
        const valid = data.filter((item: any) =>
          item && typeof item.id === 'string' && typeof item.title === 'string' &&
          typeof item.type === 'string' && typeof item.question === 'string'
        );
        if (valid.length === 0) throw new Error('Aucun exercice valide trouvé.');
        const existingIds = new Set(exercisesList.map(e => e.id));
        const toAdd = valid.filter((item: any) => !existingIds.has(item.id));
        if (toAdd.length === 0) {
          setImportMsg({ ok: false, text: 'Tous les exercices du fichier existent déjà.' });
        } else {
          const newList = [...exercisesList, ...toAdd];
          setExercisesList(newList);
          // Upsert each imported exercise to Supabase
          toAdd.forEach((ex: AdminExercise) => upsertExercise(ex));
          setImportMsg({ ok: true, text: `${toAdd.length} exercice(s) importé(s) avec succès.` });
        }
      } catch (err: any) {
        setImportMsg({ ok: false, text: err.message || 'Erreur de parsing JSON.' });
      }
      setTimeout(() => setImportMsg(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  /* ── Users ────────────────────────────────────────────────────────────── */
  const pendingLearnerNames = Object.keys(users).filter(u => users[u]?.role === 'student' && users[u]?.status === 'pending');
  const learnerNames = Object.keys(users).filter(u => users[u]?.role === 'student' && users[u]?.status === 'approved');

  const getLearnerScore = (name: string) => {
    const scores = Object.values((allProgress[name]?.scores as Record<string, number>) || {});
    return scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  };

  const removeUserFromState = (username: string) => {
    const nu = { ...users }; delete nu[username];
    setUsers(nu);
    const np = { ...allProgress }; delete np[username];
    setAllProgress(np);
  };

  const deleteUser = (username: string) => {
    setConfirm({
      title:   `Supprimer l'élève ${username} ?`,
      message: `Êtes-vous sûr ? Le compte d'authentification sera également supprimé — l'élève devra se réinscrire.`,
      confirmLabel: 'Supprimer',
      onYes: async () => {
        const uid = users[username]?.id;
        if (uid) {
          const { error } = await supabase.rpc('delete_student', { student_id: uid });
          if (error) { alert('Suppression échouée : ' + error.message); return; }
        }
        removeUserFromState(username);
      },
    });
  };

  const rejectUser = async (username: string) => {
    const uid = users[username]?.id;
    if (!uid) return;
    const { error } = await supabase.rpc('delete_student', { student_id: uid });
    if (error) {
      alert('Refus échoué : ' + error.message);
      return;
    }
    removeUserFromState(username);
  };

  const setUserStatus = async (username: string, status: ApprovalStatus) => {
    const uid = users[username]?.id;
    if (!uid) return;
    const { error } = await supabase
      .from('profiles')
      .update({ status })
      .eq('id', uid);
    if (error) {
      alert('Mise à jour échouée : ' + error.message);
      return;
    }
    setUsers(prev => ({
      ...prev,
      [username]: { ...prev[username], status },
    }));
  };

  const generateTempPassword = async (username: string) => {
    const uid = users[username]?.id;
    if (!uid) return;
    const { data, error } = await supabase.rpc('generate_student_temp_password', { student_id: uid });
    if (error) {
      alert('Génération échouée : ' + error.message);
      return;
    }
    setTempPasswords(prev => ({ ...prev, [username]: String(data ?? '') }));
  };

  const copyTempPassword = async (password: string) => {
    try {
      await navigator.clipboard.writeText(password);
      return;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = password;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try {
        const ok = document.execCommand('copy');
        if (!ok) throw new Error('copy failed');
      } catch {
        window.prompt('Copiez le mot de passe provisoire :', password);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const clearAllData = () => {
    setConfirm({
      title:   'Effacer toutes les données élèves ?',
      message: 'Êtes-vous sûr ? Tous les comptes d\'authentification seront supprimés. Cette action est irréversible.',
      confirmLabel: 'Tout effacer',
      onYes: async () => {
        const studentIds = Object.values(users).filter((u: any) => u?.role === 'student').map((u: any) => u.id);
        for (const id of studentIds) {
          const { error } = await supabase.rpc('delete_student', { student_id: id });
          if (error) { console.warn('skip', id, error.message); }
        }
        setUsers({}); setAllProgress({});
      },
    });
  };

  const getScoreColor = (score: number | null) => {
    if (score === null) return isDark ? 'text-gray-500' : 'text-gray-400';
    if (score >= 80) return 'text-[#34D399]';
    if (score >= 50) return 'text-[#FBBF24]';
    return 'text-[#F87171]';
  };
  const getScoreBg = (score: number | null) => {
    if (score === null) return isDark ? 'bg-gray-700/40' : 'bg-gray-100';
    if (score >= 80) return 'bg-[#34D399]/15';
    if (score >= 50) return 'bg-[#FBBF24]/15';
    return 'bg-[#F87171]/15';
  };

  /* ── Derived counts ───────────────────────────────────────────────────── */
  const byType = (t: string) => exercisesList.filter(e => e.type === t);
  const filtered = byType(contentTab);

  /* ════════════════════════════════════════════════════════════════════════ */
  return (
    <div className={`min-h-screen p-4 md:p-6 ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
      <div className="max-w-6xl mx-auto">
        <h1 className={`text-2xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>Administration</h1>

        {/* ── Top tabs ─────────────────────────────────────────────────── */}
        <div className={`flex gap-1 p-1 rounded-xl mb-6 w-fit ${isDark ? 'bg-[#131620]' : 'bg-gray-100'}`}>
          {([
            { key: 'overview', label: `Vue d'ensemble` },
            { key: 'learners', label: `Élèves (${learnerNames.length}${pendingLearnerNames.length ? ` · ${pendingLearnerNames.length} attente` : ''})` },
            { key: 'content',  label: `Exercices (${exercisesList.length})` },
          ] as const).map(({ key, label }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === key ? 'bg-[#6366F1] text-white shadow' : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
              }`}>
              {label}
            </button>
          ))}
        </div>

        {/* ══════════════════════════════════════════════════════════════ */}
        {/* VUE D'ENSEMBLE                                                  */}
        {/* ══════════════════════════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <AdminOverview
            progress={allProgress}
            totalExerciseCount={exercisesList.length}
            isDark={isDark}
          />
        )}

        {/* ══════════════════════════════════════════════════════════════ */}
        {/* LEARNERS                                                       */}
        {/* ══════════════════════════════════════════════════════════════ */}
        {activeTab === 'learners' && (
          <Card className={isDark ? 'bg-[#131620]' : 'bg-white'}>
            <div className="flex justify-between items-center mb-4">
              <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Liste des élèves</h2>
              <button onClick={clearAllData} className="px-3 py-1.5 text-sm bg-red-500/20 text-red-500 rounded-lg hover:bg-red-500/30">
                Tout effacer
              </button>
            </div>

            {pendingLearnerNames.length > 0 && (
              <div className={`mb-5 rounded-lg border ${isDark ? 'border-amber-500/30 bg-amber-500/10' : 'border-amber-200 bg-amber-50'}`}>
                <div className={`flex items-center gap-2 px-3 py-2 border-b ${isDark ? 'border-amber-500/20 text-amber-200' : 'border-amber-200 text-amber-800'}`}>
                  <Clock className="w-4 h-4" />
                  <span className="text-sm font-semibold">Demandes d'inscription</span>
                </div>
                <div className="divide-y divide-amber-500/15">
                  {pendingLearnerNames.map(name => (
                    <div key={name} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3">
                      <div>
                        <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{name}</div>
                        <div className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {users[name]?.email || 'Email non renseigné'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setUserStatus(name, 'approved')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-emerald-500/20 text-emerald-500 hover:bg-emerald-500/30"
                        >
                          <UserCheck className="w-4 h-4" />
                          Accepter
                        </button>
                        <button
                          onClick={() => rejectUser(name)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-red-500/20 text-red-500 hover:bg-red-500/30"
                        >
                          <UserX className="w-4 h-4" />
                          Refuser
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {learnerNames.length === 0 ? (
              <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Aucun élève inscrit.</p>
            ) : (
              <div className="space-y-2">
                {learnerNames.map(name => {
                  const prog = allProgress[name] || {};
                  const avgScore = getLearnerScore(name);
                  const completedSet = new Set(prog.completedExercises || []);
                  const exScores = (prog.scores as Record<string, number>) || {};
                  const struggling = exercisesList.filter(ex =>
                    !completedSet.has(ex.id) || (exScores[ex.id] !== undefined && exScores[ex.id] < 60)
                  );
                  const isExpanded = expandedStudent === name;
                  const tempPassword = tempPasswords[name];
                  return (
                    <div key={name} className={`rounded-lg border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                      <div className={`flex justify-between items-center p-3 ${isDark ? 'bg-[#1A1D2E]' : 'bg-gray-50'} rounded-lg`}>
                        <div className="flex-1">
                          <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{name}</div>
                          <div className={`text-xs mt-0.5 flex items-center gap-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            <span>Leçons : {(prog.completedLessons || []).length}</span>
                            <span>Exercices : {completedSet.size}/{exercisesList.length}</span>
                            <span className={`font-medium ${getScoreColor(avgScore)}`}>Score : {avgScore}%</span>
                            {struggling.length > 0 && (
                              <span className="flex items-center gap-1 text-[#F87171]">
                                <AlertTriangle className="w-3 h-3" />{struggling.length} difficulté{struggling.length > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                          {tempPassword && (
                            <div className={`mt-2 inline-flex items-center gap-2 px-2 py-1 rounded border text-xs font-mono ${
                              isDark ? 'border-amber-500/30 bg-amber-500/10 text-amber-200' : 'border-amber-200 bg-amber-50 text-amber-800'
                            }`}>
                              <span>Provisoire : {tempPassword}</span>
                              <button
                                onClick={() => copyTempPassword(tempPassword)}
                                className="p-1 rounded hover:bg-amber-500/20"
                                title="Copier"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => generateTempPassword(name)}
                            className="p-1.5 text-amber-500 hover:bg-amber-500/10 rounded"
                            title="Générer un mot de passe provisoire"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setExpandedStudent(isExpanded ? null : name)}
                            className={`p-1.5 rounded transition-colors ${isExpanded ? 'text-[#818CF8] bg-[#6366F1]/10' : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}
                          >
                            <BarChart2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => deleteUser(name)} className="p-1.5 text-red-500 hover:bg-red-500/10 rounded">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className={`px-3 pb-3 ${isDark ? 'bg-[#0d0f1a]' : 'bg-white'} rounded-b-lg`}>
                          {/* Per-student analytics: KPIs + 4 charts */}
                          <StudentDetail
                            progress={prog}
                            exercises={exercisesList}
                            lessons={lessons}
                            isDark={isDark}
                            conceptTitle={resolveConceptTitle}
                          />

                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}

        {/* ══════════════════════════════════════════════════════════════ */}
        {/* CONTENT                                                        */}
        {/* ══════════════════════════════════════════════════════════════ */}
        {activeTab === 'content' && (
          <div className="space-y-4">
            {/* ── Content sub-tabs ─────────────────────────────────────── */}
            {/* Stack vertically on mobile (tabs on top, action buttons below
                in their own row) — go side-by-side from sm: up. */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className={`flex-1 min-w-0 overflow-x-auto scrollbar-none -mx-1`}>
                <div className={`flex gap-1 p-1 rounded-xl w-max mx-1 ${isDark ? 'bg-[#131620]' : 'bg-gray-100'}`}>
                {([
                  { key: 'mcq',         icon: ClipboardCheck, label: 'QCM',          count: byType('mcq').length },
                  { key: 'fill-blanks', icon: Edit3,          label: 'Compléter',    count: byType('fill-blanks').length },
                  { key: 'problem',     icon: Code2,          label: 'Problèmes',    count: byType('problem').length },
                  { key: 'bug-fix',     icon: Bug,            label: 'Trouve le bug', count: byType('bug-fix').length },
                ] as const).map(({ key, icon: Icon, label, count }) => (
                  <button
                    key={key}
                    onClick={() => { setContentTab(key); setEditingId(null); setAddingOpen(false); }}
                    className={`shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                      contentTab === key ? 'bg-[#6366F1] text-white shadow' : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                    <span className={`px-1.5 py-0.5 text-xs rounded-full ${contentTab === key ? 'bg-white/20' : isDark ? 'bg-[#1A1D2E]' : 'bg-gray-200'}`}>
                      {count}
                    </span>
                  </button>
                ))}
                </div>
              </div>

              {/* Import + Add buttons.  On mobile the two buttons share the
                  row equally (flex-1) so the layout never looks lopsided.
                  On sm: up they shrink-fit and sit next to the tab strip. */}
              <div className="flex gap-2 sm:shrink-0">
                <button onClick={() => fileRef.current?.click()}
                  className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm whitespace-nowrap ${isDark ? 'bg-[#1A1D2E] text-gray-300 hover:bg-[#21253A]' : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'}`}>
                  <FileJson className="w-4 h-4" /> Importer JSON
                </button>
                <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImportJson} />

                <button
                  onClick={() => { setAddingOpen(v => !v); setEditingId(null); }}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm whitespace-nowrap bg-[#6366F1] hover:bg-[#5254cc] text-white"
                >
                  <Plus className="w-4 h-4" />
                  {addingOpen ? 'Annuler' : `Ajouter ${TYPE_LABEL[contentTab]}`}
                </button>
              </div>
            </div>

            {/* Import feedback */}
            {importMsg && (
              <div className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
                importMsg.ok ? isDark ? 'bg-green-500/10 text-[#34D399]' : 'bg-green-50 text-green-700'
                             : isDark ? 'bg-red-500/10 text-red-400'   : 'bg-red-50 text-red-700'
              }`}>
                {importMsg.ok ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                {importMsg.text}
              </div>
            )}

            {/* ════════════════════════════════════════════════════════ */}
            {/* ADD FORM                                                  */}
            {/* ════════════════════════════════════════════════════════ */}
            {addingOpen && (
              <Card className={`${isDark ? 'bg-[#131620]' : 'bg-white'} border-2 ${
                contentTab === 'mcq' ? 'border-[#34D399]/30'
                : contentTab === 'fill-blanks' ? 'border-amber-500/30'
                : contentTab === 'bug-fix'    ? 'border-rose-500/30'
                : 'border-[#6366F1]/30'
              }`}>
                <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Nouvel exercice — {TYPE_LABEL[contentTab]}
                </h3>

                {/* ── MCQ add ── */}
                {contentTab === 'mcq' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input value={newMcq.title} onChange={e => setNewMcq({...newMcq, title: e.target.value})} placeholder="Titre *" className={inputCls(isDark)} />
                      <select value={newMcq.concept} onChange={e => setNewMcq({...newMcq, concept: e.target.value})} className={inputCls(isDark)}>
                        {CONCEPT_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                      </select>
                    </div>
                    <textarea value={newMcq.question} onChange={e => setNewMcq({...newMcq, question: e.target.value})} placeholder="Question *" rows={2} className={inputCls(isDark)} />
                    <div className="grid grid-cols-2 gap-2">
                      {(['opt0','opt1','opt2','opt3'] as const).map((k, i) => (
                        <input key={k} value={newMcq[k]} onChange={e => setNewMcq({...newMcq, [k]: e.target.value})} placeholder={`Option ${String.fromCharCode(65+i)}`} className={inputCls(isDark)} />
                      ))}
                    </div>
                    <select value={newMcq.correctAnswer} onChange={e => setNewMcq({...newMcq, correctAnswer: parseInt(e.target.value)})} className={inputCls(isDark)}>
                      {[0,1,2,3].map(i => <option key={i} value={i}>Bonne réponse : {String.fromCharCode(65+i)}</option>)}
                    </select>
                    <textarea value={newMcq.explanation} onChange={e => setNewMcq({...newMcq, explanation: e.target.value})} placeholder="Explication (optionnelle)" rows={2} className={inputCls(isDark)} />
                    <button onClick={addMcq} disabled={!newMcq.title.trim() || !newMcq.question.trim()}
                      className="flex items-center gap-2 px-4 py-2 bg-[#34D399] text-white rounded-lg text-sm disabled:opacity-40">
                      <Check className="w-4 h-4" /> Ajouter le QCM
                    </button>
                  </div>
                )}

                {/* ── Fill-blank add ── */}
                {contentTab === 'fill-blanks' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input value={newFill.title} onChange={e => setNewFill({...newFill, title: e.target.value})} placeholder="Titre *" className={inputCls(isDark)} />
                      <select value={newFill.concept} onChange={e => setNewFill({...newFill, concept: e.target.value})} className={inputCls(isDark)}>
                        {CONCEPT_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                      </select>
                    </div>
                    <textarea value={newFill.question} onChange={e => setNewFill({...newFill, question: e.target.value})} placeholder="Description / consigne *" rows={2} className={inputCls(isDark)} />

                    {/* Template */}
                    <div>
                      <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        Gabarit (code avec <code className="bg-amber-500/20 text-amber-400 px-1 rounded">[1]</code>, <code className="bg-amber-500/20 text-amber-400 px-1 rounded">[2]</code>… à la place des blancs) *
                      </label>
                      <textarea
                        value={newFill.template}
                        onChange={e => setNewFill({...newFill, template: e.target.value})}
                        placeholder={`Algorithme MonAlgo;\nVar\n    X : Entier;\nDebut\n    X <- [1] + 1;\nFin`}
                        rows={8}
                        className={`${inputCls(isDark)} font-mono`}
                        spellCheck={false}
                      />
                    </div>

                    {/* Blanks */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          Réponses des blancs
                        </label>
                        <button onClick={addFillBlank} className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-amber-500/20 text-amber-400 hover:bg-amber-500/30">
                          <Plus className="w-3 h-3" /> Ajouter un blanc
                        </button>
                      </div>
                      <div className="space-y-2">
                        {newFill.blanks.map((b, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <span className={`w-7 h-7 flex items-center justify-center rounded text-xs font-bold bg-amber-500/20 text-amber-400 shrink-0`}>
                              [{b.id}]
                            </span>
                            <input
                              value={b.answer}
                              onChange={e => setFillBlank(i, 'answer', e.target.value)}
                              placeholder={`Réponse correcte pour [${b.id}]`}
                              className={`${inputCls(isDark)} font-mono`}
                            />
                            {newFill.blanks.length > 1 && (
                              <button onClick={() => removeFillBlank(i)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded shrink-0">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <select value={newFill.difficulty} onChange={e => setNewFill({...newFill, difficulty: e.target.value})} className={inputCls(isDark)}>
                        {DIFF_OPTIONS}
                      </select>
                      <input type="number" min={1} value={newFill.estimatedMinutes}
                        onChange={e => setNewFill({...newFill, estimatedMinutes: parseInt(e.target.value) || 3})}
                        placeholder="Durée (min)" className={inputCls(isDark)} />
                    </div>
                    <textarea value={newFill.explanation} onChange={e => setNewFill({...newFill, explanation: e.target.value})} placeholder="Explication affichée après correction (optionnelle)" rows={2} className={inputCls(isDark)} />

                    <button
                      onClick={addFill}
                      disabled={!newFill.title.trim() || !newFill.question.trim() || !newFill.template.trim() || newFill.blanks.some(b => !b.answer.trim())}
                      className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-lg text-sm disabled:opacity-40"
                    >
                      <Check className="w-4 h-4" /> Ajouter l'exercice Compléter
                    </button>
                  </div>
                )}

                {/* ── Problem add ── */}
                {contentTab === 'problem' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input value={newProblem.title} onChange={e => setNewProblem({...newProblem, title: e.target.value})} placeholder="Titre *" className={inputCls(isDark)} />
                      <select value={newProblem.concept} onChange={e => setNewProblem({...newProblem, concept: e.target.value})} className={inputCls(isDark)}>
                        {CONCEPT_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                      </select>
                    </div>
                    <textarea value={newProblem.question} onChange={e => setNewProblem({...newProblem, question: e.target.value})} placeholder="Description du problème *" rows={2} className={inputCls(isDark)} />
                    <input value={newProblem.objective} onChange={e => setNewProblem({...newProblem, objective: e.target.value})} placeholder="Objectif (ex: pour N=5, afficher 25)" className={inputCls(isDark)} />
                    <textarea value={newProblem.constraints} onChange={e => setNewProblem({...newProblem, constraints: e.target.value})} placeholder="Contraintes (une par ligne)" rows={3} className={inputCls(isDark)} />
                    <textarea value={newProblem.starterCode} onChange={e => setNewProblem({...newProblem, starterCode: e.target.value})} placeholder="Code de départ (pseudocode)" rows={7} className={`${inputCls(isDark)} font-mono`} />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <select value={newProblem.difficulty} onChange={e => setNewProblem({...newProblem, difficulty: e.target.value})} className={inputCls(isDark)}>
                        {DIFF_OPTIONS}
                      </select>
                      <input type="number" min={1} value={newProblem.estimatedMinutes}
                        onChange={e => setNewProblem({...newProblem, estimatedMinutes: parseInt(e.target.value) || 10})}
                        placeholder="Durée (min)" className={inputCls(isDark)} />
                    </div>
                    <button onClick={addProblem} disabled={!newProblem.title.trim() || !newProblem.question.trim()}
                      className="flex items-center gap-2 px-4 py-2 bg-[#6366F1] text-white rounded-lg text-sm disabled:opacity-40">
                      <Check className="w-4 h-4" /> Ajouter le Problème
                    </button>
                  </div>
                )}

                {/* ── Bug-fix add ── */}
                {contentTab === 'bug-fix' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input value={newBugFix.title}
                        onChange={e => setNewBugFix({...newBugFix, title: e.target.value})}
                        placeholder="Titre *" className={inputCls(isDark)} />
                      <select value={newBugFix.concept}
                        onChange={e => setNewBugFix({...newBugFix, concept: e.target.value})}
                        className={inputCls(isDark)}>
                        {CONCEPT_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                      </select>
                    </div>
                    <textarea value={newBugFix.question}
                      onChange={e => setNewBugFix({...newBugFix, question: e.target.value})}
                      placeholder="Énoncé : décris ce que le code DEVRAIT faire *" rows={2}
                      className={inputCls(isDark)} />
                    <textarea value={newBugFix.buggyCode}
                      onChange={e => setNewBugFix({...newBugFix, buggyCode: e.target.value})}
                      placeholder="Code BOGUÉ (avec le bug à trouver) *" rows={8}
                      className={`${inputCls(isDark)} font-mono`} />
                    <textarea value={newBugFix.solution}
                      onChange={e => setNewBugFix({...newBugFix, solution: e.target.value})}
                      placeholder="Code CORRIGÉ (la bonne réponse) *" rows={8}
                      className={`${inputCls(isDark)} font-mono`} />
                    <input value={newBugFix.bugHint}
                      onChange={e => setNewBugFix({...newBugFix, bugHint: e.target.value})}
                      placeholder="Indice (optionnel — affiché à la demande)"
                      className={inputCls(isDark)} />
                    <textarea value={newBugFix.explanation}
                      onChange={e => setNewBugFix({...newBugFix, explanation: e.target.value})}
                      placeholder="Explication affichée après réussite (optionnel)" rows={2}
                      className={inputCls(isDark)} />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <select value={newBugFix.difficulty}
                        onChange={e => setNewBugFix({...newBugFix, difficulty: e.target.value})}
                        className={inputCls(isDark)}>
                        {DIFF_OPTIONS}
                      </select>
                      <input type="number" min={1} value={newBugFix.estimatedMinutes}
                        onChange={e => setNewBugFix({...newBugFix, estimatedMinutes: parseInt(e.target.value) || 5})}
                        placeholder="Durée (min)" className={inputCls(isDark)} />
                    </div>
                    <button onClick={addBugFix}
                      disabled={!newBugFix.title.trim() || !newBugFix.question.trim() ||
                                !newBugFix.buggyCode.trim() || !newBugFix.solution.trim()}
                      className="flex items-center gap-2 px-4 py-2 bg-rose-500 text-white rounded-lg text-sm disabled:opacity-40">
                      <Check className="w-4 h-4" /> Ajouter l'exercice « Trouve le bug »
                    </button>
                  </div>
                )}
              </Card>
            )}

            {/* ════════════════════════════════════════════════════════ */}
            {/* EXERCISE LIST for current sub-tab                        */}
            {/* ════════════════════════════════════════════════════════ */}
            <Card className={isDark ? 'bg-[#131620]' : 'bg-white'}>
              {filtered.length === 0 ? (
                <p className={`text-sm py-4 text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Aucun exercice de type « {TYPE_LABEL[contentTab]} ». Cliquez sur « Ajouter » pour en créer un.
                </p>
              ) : (
                <div className="space-y-2">
                  {groupAdminByConcept(filtered, lessons).map(({ conceptId, items }) => {
                    // Compute the same difficulty/time meta the student page shows.
                    const mix = { facile: 0, moyen: 0, difficile: 0 };
                    let totalMinutes = 0;
                    for (const ex of items) {
                      if (ex.difficulty === 'facile')    mix.facile++;
                      if (ex.difficulty === 'moyen')     mix.moyen++;
                      if (ex.difficulty === 'difficile') mix.difficile++;
                      totalMinutes += ex.estimatedMinutes || 0;
                    }
                    return (
                    <ConceptAccordion
                      key={conceptId}
                      conceptId={conceptId}
                      conceptTitle={resolveConceptTitle(conceptId)}
                      // Admin view: count-only header (no progress bar / "x/y").
                      mode="count"
                      total={items.length}
                      completed={items.length}
                      difficultyMix={mix}
                      totalMinutes={totalMinutes}
                      isOpen={isAdminConceptOpen(contentTab, conceptId)}
                      onToggle={() => toggleAdminConcept(contentTab, conceptId)}
                      isDark={isDark}
                    >
                      <div className="space-y-2">
                  {items.map((ex, idx) => (
                    <div key={ex.id}>
                      {/* Row */}
                      <div className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
                        editingId === ex.id
                          ? isDark ? 'bg-[#6366F1]/10 ring-1 ring-[#6366F1]' : 'bg-indigo-50 ring-1 ring-indigo-300'
                          : isDark ? 'bg-[#1A1D2E]' : 'bg-gray-50'
                      }`}>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                              {idx + 1}. {ex.title}
                            </span>
                            <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                              ex.difficulty === 'facile'
                                ? isDark ? 'bg-[#34D399]/10 text-[#34D399]' : 'bg-green-50 text-green-700'
                                : ex.difficulty === 'moyen'
                                ? isDark ? 'bg-[#FBBF24]/10 text-[#FBBF24]' : 'bg-yellow-50 text-yellow-700'
                                : isDark ? 'bg-[#F87171]/10 text-[#F87171]' : 'bg-red-50 text-red-700'
                            }`}>{ex.difficulty}</span>
                            <span className={`text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>{ex.concept}</span>
                          </div>
                          <p className={`text-xs truncate mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{ex.question}</p>
                        </div>
                        <div className="flex items-center gap-1 ml-2 shrink-0">
                          {editingId === ex.id ? (
                            <>
                              <button onClick={saveEdit} className="p-1.5 text-green-500 hover:bg-green-500/10 rounded"><Check className="w-4 h-4" /></button>
                              <button onClick={cancelEdit} className="p-1.5 text-gray-400 hover:bg-gray-500/10 rounded"><X className="w-4 h-4" /></button>
                            </>
                          ) : (
                            <button onClick={() => startEdit(ex)} className="p-1.5 text-[#818CF8] hover:bg-[#6366F1]/10 rounded"><Edit className="w-4 h-4" /></button>
                          )}
                          <button onClick={() => deleteExercise(ex.id)} className="p-1.5 text-red-500 hover:bg-red-500/10 rounded"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>

                      {/* ── Inline edit form ── */}
                      {editingId === ex.id && editForm && (
                        <div className={`mt-1 p-4 rounded-lg border ${isDark ? 'border-[#6366F1]/30 bg-[#0d0f1a]' : 'border-indigo-200 bg-indigo-50'}`}>
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <input value={editForm.title} onChange={e => setEditForm({...editForm, title: e.target.value})} placeholder="Titre" className={inputCls(isDark)} />
                              <select value={editForm.concept} onChange={e => setEditForm({...editForm, concept: e.target.value})} className={inputCls(isDark)}>
                                {CONCEPT_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                              </select>
                            </div>
                            <textarea value={editForm.question} onChange={e => setEditForm({...editForm, question: e.target.value})} placeholder="Question" rows={2} className={inputCls(isDark)} />
                            <select value={editForm.difficulty} onChange={e => setEditForm({...editForm, difficulty: e.target.value as any})} className={inputCls(isDark)}>
                              {DIFF_OPTIONS}
                            </select>

                            {/* MCQ-specific fields */}
                            {editForm.type === 'mcq' && (
                              <>
                                <div className="grid grid-cols-2 gap-2">
                                  {(editForm.options || ['','','','']).map((opt, i) => (
                                    <input key={i} value={opt} onChange={e => setFormOpt(i, e.target.value)} placeholder={`Option ${String.fromCharCode(65+i)}`} className={inputCls(isDark)} />
                                  ))}
                                </div>
                                <select value={editForm.correctAnswer ?? 0} onChange={e => setEditForm({...editForm, correctAnswer: parseInt(e.target.value)})} className={inputCls(isDark)}>
                                  {[0,1,2,3].map(i => <option key={i} value={i}>Bonne réponse : {String.fromCharCode(65+i)}</option>)}
                                </select>
                                <textarea value={editForm.explanation || ''} onChange={e => setEditForm({...editForm, explanation: e.target.value})} placeholder="Explication" rows={2} className={inputCls(isDark)} />
                              </>
                            )}

                            {/* Fill-blank-specific fields */}
                            {editForm.type === 'fill-blanks' && (
                              <>
                                <div>
                                  <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                    Gabarit (avec <code className="bg-amber-500/20 text-amber-400 px-1 rounded">[1]</code>, <code className="bg-amber-500/20 text-amber-400 px-1 rounded">[2]</code>…)
                                  </label>
                                  <textarea value={editForm.template || ''} onChange={e => setEditForm({...editForm, template: e.target.value})} rows={8} className={`${inputCls(isDark)} font-mono`} spellCheck={false} />
                                </div>
                                <div>
                                  <div className="flex items-center justify-between mb-2">
                                    <label className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Réponses des blancs</label>
                                    <button onClick={addEditBlank} className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-amber-500/20 text-amber-400 hover:bg-amber-500/30">
                                      <Plus className="w-3 h-3" /> Ajouter
                                    </button>
                                  </div>
                                  <div className="space-y-2">
                                    {(editForm.blanks || []).map((b, i) => (
                                      <div key={i} className="flex items-center gap-2">
                                        <span className="w-7 h-7 flex items-center justify-center rounded text-xs font-bold bg-amber-500/20 text-amber-400 shrink-0">[{b.id}]</span>
                                        <input value={b.answer} onChange={e => setEditBlank(i, 'answer', e.target.value)} placeholder={`Réponse [${b.id}]`} className={`${inputCls(isDark)} font-mono`} />
                                        {(editForm.blanks || []).length > 1 && (
                                          <button onClick={() => removeEditBlank(i)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded shrink-0"><X className="w-3.5 h-3.5" /></button>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                <textarea value={editForm.explanation || ''} onChange={e => setEditForm({...editForm, explanation: e.target.value})} placeholder="Explication" rows={2} className={inputCls(isDark)} />
                              </>
                            )}

                            {/* Problem-specific fields */}
                            {editForm.type === 'problem' && (
                              <>
                                <input value={editForm.objective || ''} onChange={e => setEditForm({...editForm, objective: e.target.value})} placeholder="Objectif" className={inputCls(isDark)} />
                                <textarea value={(editForm.constraints || []).join('\n')} onChange={e => setEditForm({...editForm, constraints: e.target.value.split('\n')})} placeholder="Contraintes (une par ligne)" rows={3} className={inputCls(isDark)} />
                                <textarea value={editForm.starterCode || ''} onChange={e => setEditForm({...editForm, starterCode: e.target.value})} placeholder="Code de départ" rows={7} className={`${inputCls(isDark)} font-mono`} />
                              </>
                            )}

                            <div className="flex gap-2 pt-1">
                              <button onClick={saveEdit} className="flex items-center gap-2 px-4 py-2 bg-[#6366F1] text-white rounded-lg text-sm">
                                <Save className="w-4 h-4" /> Enregistrer
                              </button>
                              <button onClick={cancelEdit} className={`px-4 py-2 rounded-lg text-sm ${isDark ? 'bg-[#1A1D2E] text-gray-300' : 'bg-gray-200 text-gray-700'}`}>
                                Annuler
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                      </div>
                    </ConceptAccordion>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* JSON format hint — changes per active tab */}
            <details className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              <summary className="cursor-pointer select-none hover:underline">
                Format JSON attendu pour l'import ({TYPE_LABEL[contentTab]})
              </summary>

              {/* MCQ */}
              {contentTab === 'mcq' && (
                <pre className={`mt-2 p-3 rounded-lg overflow-x-auto ${isDark ? 'bg-[#0d0f1a] text-gray-400' : 'bg-gray-100 text-gray-600'}`}>{`[
  {
    "id": "mcq-custom-1",
    "title": "Mon QCM",
    "type": "mcq",
    "difficulty": "facile",
    "concept": "structure-sequentielle",
    "tags": ["QCM"],
    "question": "Que fait l'instruction Ecrire ?",
    "options": ["Lit une valeur", "Affiche une valeur", "Déclare une variable", "Rien"],
    "correctAnswer": 1,
    "explanation": "Ecrire affiche la valeur à l'écran.",
    "estimatedMinutes": 2
  }
]`}</pre>
              )}

              {/* Fill-blanks */}
              {contentTab === 'fill-blanks' && (
                <pre className={`mt-2 p-3 rounded-lg overflow-x-auto ${isDark ? 'bg-[#0d0f1a] text-gray-400' : 'bg-gray-100 text-gray-600'}`}>{`[
  {
    "id": "fill-custom-1",
    "title": "Mon exercice à compléter",
    "type": "fill-blanks",
    "difficulty": "moyen",
    "concept": "structure-sequentielle",
    "tags": ["Compléter"],
    "question": "Complétez l'algorithme.",
    "template": "Algorithme Somme\\nVar\\n  N, S : [1]\\nDebut\\n  Lire(N)\\n  S <- N + [2]\\n  Ecrire(S)\\nFin",
    "blanks": [
      { "id": "1", "answer": "Entier" },
      { "id": "2", "answer": "1" }
    ],
    "explanation": "S reçoit N + 1.",
    "estimatedMinutes": 3
  }
]`}</pre>
              )}

              {/* Problem */}
              {contentTab === 'problem' && (
                <pre className={`mt-2 p-3 rounded-lg overflow-x-auto ${isDark ? 'bg-[#0d0f1a] text-gray-400' : 'bg-gray-100 text-gray-600'}`}>{`[
  {
    "id": "problem-custom-1",
    "title": "Mon problème de code",
    "type": "problem",
    "difficulty": "difficile",
    "concept": "structure-sequentielle",
    "tags": ["Coder"],
    "question": "Écrivez un algorithme qui lit deux entiers et affiche leur somme.",
    "objective": "Utiliser Lire, l'affectation et Ecrire.",
    "constraints": ["Déclarez toutes les variables", "Utilisez Ecrire pour afficher le résultat"],
    "starterCode": "Algorithme Somme\\nVar\\n  A, B, S : Entier\\nDebut\\n  // votre code ici\\nFin",
    "estimatedMinutes": 5
  }
]`}</pre>
              )}

              {/* Bug-fix */}
              {contentTab === 'bug-fix' && (
                <pre className={`mt-2 p-3 rounded-lg overflow-x-auto ${isDark ? 'bg-[#0d0f1a] text-gray-400' : 'bg-gray-100 text-gray-600'}`}>{`[
  {
    "id": "bug-custom-1",
    "title": "Bug : Boucle qui ne s'arrête pas",
    "type": "bug-fix",
    "difficulty": "moyen",
    "concept": "boucles",
    "tags": ["Boucle", "Bug"],
    "question": "Ce code doit afficher 1 à 5 mais tourne à l'infini. Corrigez-le.",
    "buggyCode": "Algorithme Compter;\\nVar\\n    i : Entier;\\nDebut\\n    i <- 1;\\n    TantQue i <= 5 Faire\\n        Ecrire(i);\\n    FinTantQue\\nFin",
    "solution":   "Algorithme Compter;\\nVar\\n    i : Entier;\\nDebut\\n    i <- 1;\\n    TantQue i <= 5 Faire\\n        Ecrire(i);\\n        i <- i + 1;\\n    FinTantQue\\nFin",
    "bugHint": "Que devient i à chaque tour ?",
    "explanation": "Il manquait i <- i + 1 dans le corps de la boucle.",
    "estimatedMinutes": 4
  }
]`}</pre>
              )}
            </details>
          </div>
        )}
      </div>

      {/* Reusable confirmation dialog (student delete / exercise delete / clear all) */}
      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.title ?? ''}
        message={confirm?.message ?? ''}
        confirmLabel={confirm?.confirmLabel}
        isDark={isDark}
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          const action = confirm?.onYes;
          setConfirm(null);
          await action?.();
        }}
      />
    </div>
  );
}
