import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSettingsStore } from '../store/settingsStore';
import {
  CheckCircle, XCircle, AlertCircle, Database, Play,
  FileText, Edit3, Trash2, ChevronDown, Terminal, Download, Upload,
  ChevronRight, Square, Lightbulb, ArrowLeft, Undo2, Redo2,
} from 'lucide-react';
import { highlight } from '../lib/language';
import { validateSyntax, executeAlgorithm, TEMPLATES, evalCondPreview } from '../lib/compiler';
import { useProgressStore } from '../store/progressStore';

// ── French error hint mapping ────────────────────────────────────────────────
function getErrorHint(msg: string): string | null {
  const m = msg.toLowerCase();
  if (m.includes('algorithme') && (m.includes('manquant') || m.includes('missing') || m.includes('attendu')))
    return '💡 Votre algorithme doit commencer par le mot-clé "Algorithme NomAlgorithme".';
  if (m.includes('debut') || m.includes('fin'))
    return '💡 Vérifiez que vous avez bien les mots-clés "Debut" et "Fin" pour délimiter le corps de l\'algorithme.';
  if (m.includes('finsi') || m.includes('fin si'))
    return '💡 Chaque bloc "Si…Alors" doit se terminer par "FinSi".';
  if (m.includes('finpour') || m.includes('fin pour'))
    return '💡 Chaque boucle "Pour…Faire" doit se terminer par "FinPour".';
  if (m.includes('fintantque') || m.includes('fin tantque'))
    return '💡 Chaque boucle "TantQue…Faire" doit se terminer par "FinTantQue".';
  if (m.includes('variable') && (m.includes('non déclarée') || m.includes('undeclared') || m.includes('undefined')))
    return '💡 Cette variable n\'a pas été déclarée dans le bloc "Var". Ajoutez-la avec son type (ex. : x : Entier).';
  if (m.includes('type') && (m.includes('incompatible') || m.includes('mismatch')))
    return '💡 Les types sont incompatibles. Par exemple, on ne peut pas affecter une Chaîne à un Entier.';
  if (m.includes('division') && m.includes('zéro'))
    return '💡 Division par zéro ! Assurez-vous que le diviseur est différent de 0 avant d\'effectuer la division.';
  if (m.includes('débordement') || m.includes('overflow'))
    return '💡 Dépassement de capacité. La valeur calculée est trop grande pour être stockée.';
  if (m.includes('lire') || m.includes('read'))
    return '💡 Erreur lors de la lecture d\'une valeur. Vérifiez que le type saisi correspond au type de la variable (Entier, Réel…).';
  if (m.includes('alors'))
    return '💡 La structure conditionnelle doit s\'écrire : Si <condition> Alors … FinSi';
  if (m.includes('faire'))
    return '💡 La boucle doit s\'écrire : Pour i De 1 A N Faire … FinPour  ou  TantQue <cond> Faire … FinTantQue';
  if (m.includes('syntaxe') || m.includes('syntax') || m.includes('inattendu') || m.includes('unexpected'))
    return '💡 Erreur de syntaxe. Relisez la ligne signalée et comparez-la à la syntaxe attendue dans l\'aide-mémoire.';
  return null;
}

interface VarInfo { value: any; type: string }

// Indentation helper — returns the leading whitespace of a line
function leadingSpaces(line: string): string {
  return line.match(/^(\s*)/)?.[1] ?? '';
}

// ─── Step narration ──────────────────────────────────────────────────────────
// Builds a short, plain-French explanation of what a code line is doing —
// shown next to the step controls so the student can connect each line to
// what's happening conceptually.
function describeStep(
  rawLine: string,
  vars: Record<string, any>,
): string {
  const raw = (rawLine ?? '').trim().replace(/;$/, '');
  if (!raw || raw.startsWith('//')) return 'Commentaire — rien à exécuter.';
  const lo = raw.toLowerCase();

  // assignment
  if (raw.includes('<-')) {
    const [lhs, rhs] = raw.split('<-').map(s => s.trim());
    return `Affecte « ${rhs} » à la variable ${lhs}.`;
  }
  // Lire
  const lireM = raw.match(/^lire\s*\(\s*(.*?)\s*\)/i);
  if (lireM) return `Lit une valeur saisie par l'utilisateur dans ${lireM[1]}.`;
  // Ecrire
  const ecrM = raw.match(/^ecrire\s*\((.*)\)/i);
  if (ecrM) return `Affiche dans la console : ${ecrM[1]}.`;
  // Si / SinonSi  — evaluate the condition LIVE so the student sees the result
  const siM = raw.match(/^(si|sinonsi)\s+(.*?)\s+alors/i);
  if (siM) {
    const kw   = siM[1].toLowerCase() === 'sinonsi' ? 'SinonSi' : 'Si';
    const cond = siM[2];
    const r    = evalCondPreview(cond, vars);
    if (r === true)
      return `${kw} : « ${cond} » → VRAI ✅ — la branche qui suit va s'exécuter.`;
    if (r === false)
      return `${kw} : « ${cond} » → FAUX ❌ — la branche qui suit est ignorée.`;
    return `${kw} : évalue la condition « ${cond} ».`;
  }
  if (lo === 'sinon')      return 'Branche « Sinon » — exécutée car aucune condition précédente n\'était vraie.';
  if (lo === 'finsi')      return 'Fin du bloc Si — on sort de la structure conditionnelle.';
  // Pour
  const pourM = raw.match(/^pour\s+(\w+)\s+de\s+(.+?)\s+a\s+(.+?)(?:\s+pas\s+(.+?))?\s+faire/i);
  if (pourM) {
    const cur = vars[pourM[1]];
    return cur !== undefined
      ? `Boucle Pour : ${pourM[1]} = ${cur} (va de ${pourM[2]} jusqu'à ${pourM[3]}).`
      : `Boucle Pour : ${pourM[1]} de ${pourM[2]} à ${pourM[3]}.`;
  }
  if (lo === 'finpour') return 'Fin de la boucle Pour — on remonte au compteur.';
  // TantQue — evaluate live so the student sees whether the loop will run
  const tqM = raw.match(/^tantque\s+(.*?)\s+faire/i);
  if (tqM) {
    const cond = tqM[1];
    const r    = evalCondPreview(cond, vars);
    if (r === true)
      return `TantQue : « ${cond} » → VRAI ✅ — on entre (ou reste) dans la boucle.`;
    if (r === false)
      return `TantQue : « ${cond} » → FAUX ❌ — on sort de la boucle, le corps est ignoré.`;
    return `TantQue : teste « ${cond} » avant chaque tour.`;
  }
  if (lo === 'fintantque') return 'Fin de la boucle TantQue — on retourne tester la condition.';
  if (lo === 'sortir')     return 'Sortie immédiate de l\'exécution.';
  if (lo === 'debut' || lo === 'début') return 'Début du corps de l\'algorithme.';
  if (lo === 'fin')        return 'Fin de l\'algorithme.';
  return raw;
}

// Keywords that open a new indented block on the next line
const INDENT_OPEN = /^(si\b.*alors|sinonsi\b.*alors|sinon|pour\b.*faire|tantque\b.*faire|debut)\s*;?$/i;


export default function Visualiseur() {
  const theme    = useSettingsStore((s) => s.theme);
  const language = useSettingsStore((s) => s.language);
  const isDark   = theme === 'dark';
  const isFr     = language === 'fr';
  const navigate = useNavigate();
  const { awardBadge, recordActivity } = useProgressStore();

  // Did the student arrive here by clicking "Résoudre dans le Visualiseur" on
  // an exercise?  If so we keep the id and surface a "Retour à l'exercice"
  // banner; clicking it returns to /exercices and reopens the same modal.
  const [returnToExerciseId, setReturnToExerciseId] = useState<string | null>(() => {
    try { return sessionStorage.getItem('vis-from-exercise'); } catch { return null; }
  });
  const returnToExercise = () => {
    if (!returnToExerciseId) return;
    try { sessionStorage.removeItem('vis-from-exercise'); } catch { /* ignore */ }
    navigate(`/exercices?open=${encodeURIComponent(returnToExerciseId)}`);
    setReturnToExerciseId(null);
  };

  const savedCode   = useSettingsStore((s) => s.code);
  const savedOutput = useSettingsStore((s) => s.output);
  const savedAuto   = useSettingsStore((s) => s.autoCompil);

  // Start with whatever the user previously typed in this browser session.
  // If they have no saved code yet (fresh login or after logout-clear), the
  // editor opens EMPTY — the user explicitly asked for "exemple vide".
  // The pre-filled DEFAULT_TEMPLATE is still available on demand via the
  // "Templates" dropdown.
  const [code,         setCode]         = useState(savedCode ?? '');
  const [output,       setOutput]       = useState<string[]>(savedOutput || []);
  const [autoCompil,   setAutoCompil]   = useState(savedAuto ?? true);
  const [error,        setError]        = useState<string | null>(null);
  const [syntaxOk,     setSyntaxOk]     = useState<boolean | null>(null);
  const [variables,    setVariables]    = useState<Record<string, VarInfo>>({});
  const [isRunning,    setIsRunning]    = useState(false);
  const [showTemplates,setShowTemplates]= useState(false);
  const [selTemplate,  setSelTemplate]  = useState(-1);
  const [inputPrompt,  setInputPrompt]  = useState<{
    show: boolean; message: string; expectedType?: string
  } | null>(null);
  // Controlled value for the inline input prompt — guarantees that the field
  // empties between consecutive Lire() calls (React was keeping the previous
  // value because the DOM input was reused across re-renders).
  const [inputValue,   setInputValue]   = useState('');

  const [isStepMode,  setIsStepMode]  = useState(false);
  const [activeLine,  setActiveLine]  = useState<number | null>(null);
  // Parallel array to `output`: which code line produced each output line.
  // `null` for system markers ("=== Exécution ===", error rows, > input echo).
  // Lets us highlight the output row whose Ecrire is currently active.
  const [outputLines, setOutputLines] = useState<(number | null)[]>([]);
  // Plain-French one-liner describing what the active step is doing.
  const [narration,   setNarration]   = useState<string | null>(null);
  // Every code line the executor has stepped through.  Lines that come BEFORE
  // the current active line but were never visited are rendered faded — that
  // makes "skipped branches" (e.g. a Si body that didn't run because the
  // condition was false) instantly recognizable.
  const [executedLines, setExecutedLines] = useState<Set<number>>(new Set());
  // Ref tracking the most recent stepped line — used to attribute Ecrire output
  // to the code line that produced it, without plumbing extra params through
  // the compiler API.
  const lastStepLineRef = useRef<number | null>(null);

  // ── Undo / Redo history ──────────────────────────────────────────────────
  // Two stacks of past / future code snapshots.  Every code change that
  // doesn't come from undo/redo itself pushes the previous code onto `undo`
  // and clears `redo` (standard linear-history behaviour).
  const HISTORY_LIMIT = 100;
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const skipHistoryRef = useRef(false);
  const lastCodeRef    = useRef(code);
  useEffect(() => {
    if (skipHistoryRef.current) { skipHistoryRef.current = false; lastCodeRef.current = code; return; }
    if (code === lastCodeRef.current) return;
    setUndoStack(s => {
      const next = [...s, lastCodeRef.current];
      if (next.length > HISTORY_LIMIT) next.shift();
      return next;
    });
    setRedoStack([]);
    lastCodeRef.current = code;
  }, [code]);
  const doUndo = useCallback(() => {
    setUndoStack(prev => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack(r => [...r, lastCodeRef.current]);
      skipHistoryRef.current = true;
      lastCodeRef.current = last;
      setCode(last);
      return prev.slice(0, -1);
    });
  }, []);
  const doRedo = useCallback(() => {
    setRedoStack(prev => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setUndoStack(u => [...u, lastCodeRef.current]);
      skipHistoryRef.current = true;
      lastCodeRef.current = last;
      setCode(last);
      return prev.slice(0, -1);
    });
  }, []);

  const editorRef        = useRef<HTMLTextAreaElement>(null);
  const overlayRef       = useRef<HTMLPreElement>(null);
  const highlightLayerRef = useRef<HTMLDivElement>(null);   // scroll-synced highlight container
  const lineNumbersRef   = useRef<HTMLDivElement>(null);     // scroll-synced gutter
  const outputRef        = useRef<HTMLDivElement>(null);
  const inputResolve     = useRef<((v: string) => void) | null>(null);
  const stepSignal       = useRef<{ resolve: () => void; reject: (e: Error) => void } | null>(null);

  // Persist to settings store
  useEffect(() => { useSettingsStore.getState().setCode(code); }, [code]);
  useEffect(() => { useSettingsStore.getState().setOutput(output); }, [output]);
  useEffect(() => { useSettingsStore.getState().setAutoCompil(autoCompil); }, [autoCompil]);

  // Auto-scroll output
  useEffect(() => {
    if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
  }, [output]);

  // Auto-scroll editor to active step line.
  // We sync highlightLayerRef directly (no React state) so the yellow bar
  // never lags a render cycle behind the scroll position.
  useEffect(() => {
    if (activeLine === null || !editorRef.current) return;
    const ta = editorRef.current;
    const lineH = ta.scrollHeight / (code.split('\n').length || 1); // actual px per line
    const lineTop = lineH * activeLine;
    const newScrollTop = Math.max(0, lineTop - ta.clientHeight / 2 + lineH / 2);
    ta.scrollTop = newScrollTop;
    if (overlayRef.current)        overlayRef.current.scrollTop        = newScrollTop;
    if (highlightLayerRef.current) highlightLayerRef.current.scrollTop = newScrollTop;
  }, [activeLine, code]);

  // Auto-validation — fires on EVERY code change regardless of input source
  useEffect(() => {
    if (!autoCompil) return;
    if (!code.trim()) { setError(null); setSyntaxOk(null); return; }
    const timer = setTimeout(() => {
      const r = validateSyntax(code);
      if (r.valid) { setError(null); setSyntaxOk(true); }
      else         { setError(r.error ?? null); setSyntaxOk(false); }
    }, 400);
    return () => clearTimeout(timer);
  }, [code, autoCompil]);

  const handleCodeChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCode(e.target.value);
    setSelTemplate(-1);
  }, []);

  // ── Keyboard handling: Tab → 4 spaces, Enter → auto-indent ──────────────
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = editorRef.current;
    if (!ta) return;

    // Ctrl/Cmd + Z → undo,  Ctrl/Cmd + Shift + Z  or  Ctrl/Cmd + Y → redo
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); doUndo(); return; }
      if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); doRedo(); return; }
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const { selectionStart: ss, selectionEnd: se, value } = ta;
      if (ss === se) {
        // single cursor → insert 4 spaces
        const next = value.slice(0, ss) + '    ' + value.slice(se);
        setCode(next);
        requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = ss + 4; });
      } else {
        // selection → indent each selected line
        const before = value.slice(0, ss);
        const sel    = value.slice(ss, se);
        const after  = value.slice(se);
        const indented = sel.split('\n').map(l => '    ' + l).join('\n');
        setCode(before + indented + after);
        requestAnimationFrame(() => {
          ta.selectionStart = ss;
          ta.selectionEnd   = ss + indented.length;
        });
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const { selectionStart: ss, value } = ta;
      const lineStart = value.lastIndexOf('\n', ss - 1) + 1;
      const currentLine = value.slice(lineStart, ss);
      const trimmed = currentLine.trim().toLowerCase().replace(/;$/, '');

      let indent = leadingSpaces(currentLine);
      // close keyword: de-indent the line above if needed (handled by INDENT_CLOSE)
      if (INDENT_OPEN.test(trimmed)) indent += '    ';

      const next = value.slice(0, ss) + '\n' + indent + value.slice(ss);
      setCode(next);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = ss + 1 + indent.length;
      });
      return;
    }
  }, [doUndo, doRedo]);

  // Sync scroll between textarea, syntax-highlight overlay, and step-highlight layer.
  // All three are kept in lockstep via direct DOM writes — no React state, no lag.
  const handleScroll = useCallback(() => {
    if (!editorRef.current) return;
    const { scrollTop, scrollLeft } = editorRef.current;
    if (overlayRef.current) {
      overlayRef.current.scrollTop  = scrollTop;
      overlayRef.current.scrollLeft = scrollLeft;
    }
    if (lineNumbersRef.current) {
      // Line gutter scrolls vertically only — never horizontally.
      lineNumbersRef.current.scrollTop = scrollTop;
    }
    if (highlightLayerRef.current) {
      highlightLayerRef.current.scrollTop  = scrollTop;
      highlightLayerRef.current.scrollLeft = scrollLeft;
    }
  }, []);

  // ── Actions ────────────────────────────────────────────────────────────────
  const doNew = () => {
    if (!confirm(isFr ? 'Créer un nouveau fichier ?' : 'Create new file?')) return;
    setCode(''); setOutput([]); setOutputLines([]); setError(null); setSyntaxOk(null); setVariables({});
    setActiveLine(null); setSelTemplate(-1); setNarration(null); setExecutedLines(new Set());
  };

  const doOpen = () => document.getElementById('vis-file')?.click();

  const doFileRead = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => { setCode(ev.target?.result as string ?? ''); };
    reader.readAsText(f);
    e.target.value = '';
  };

  const doSave = () => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'algorithme.algo'; a.click();
    URL.revokeObjectURL(url);
  };

  const doTemplate = (idx: number) => {
    setCode(TEMPLATES[idx].code);
    setError(null); setSyntaxOk(null); setVariables({});
    setSelTemplate(idx); setShowTemplates(false);
  };

  const doCompile = (): boolean => {
    const r = validateSyntax(code);
    if (r.valid) {
      setError(null); setSyntaxOk(true);
      setOutput([`✅ ${isFr ? 'Syntaxe valide — aucune erreur' : 'Syntax valid — no errors'}`]);
      return true;
    } else {
      setError(r.error); setSyntaxOk(false);
      return false;
    }
  };

  const readInput = (prompt: string): Promise<string> =>
    new Promise(resolve => {
      const [msg, type] = prompt.split('|');
      setInputPrompt({ show: true, message: msg, expectedType: type });
      inputResolve.current = resolve;
    });

  const submitInput = () => {
    if (!inputResolve.current) return;
    const val = inputValue.trim();
    inputResolve.current(val);
    inputResolve.current = null;
    setInputPrompt(null);
    setInputValue('');                                // clear so the next Lire() starts fresh
    setOutput(prev => [...prev, `> ${val}`]);
    setOutputLines(prev => [...prev, null]);          // input echo isn't tied to a single code line
  };

  // Wraps the compiler's onOutput callback so each pushed output row remembers
  // which code line produced it (the last line announced via onStep).
  const pushOutputForActiveLine = (s: string) => {
    setOutput(p => [...p, s]);
    setOutputLines(p => [...p, lastStepLineRef.current]);
  };

  const doRun = async () => {
    if (!doCompile()) return;
    setIsRunning(true);
    setVariables({});
    setOutput([isFr ? '=== Exécution ===' : '=== Execution ===']);
    setOutputLines([null]);
    lastStepLineRef.current = null;
    // Award first-problem badge + record daily activity
    awardBadge('first-problem');
    recordActivity(new Date().toISOString().split('T')[0]);
    try {
      const r = await executeAlgorithm(code, readInput, pushOutputForActiveLine);
      setVariables(r.variables);
      setSyntaxOk(true);
    } catch (ex: any) {
      setOutput(p => [...p, `❌ ${ex.message}`]);
      setOutputLines(p => [...p, null]);
      setError(null);
      setSyntaxOk(true);
    } finally {
      setIsRunning(false);
    }
  };

  const doClear = () => {
    setCode('');
    setOutput([]);
    setOutputLines([]);
    setVariables({});
    setError(null);
    setSyntaxOk(null);
    setSelTemplate(-1);
    setActiveLine(null);
    setNarration(null);
    setExecutedLines(new Set());
  };

  // ── Step-by-step mode ─────────────────────────────────────────────────────
  const waitForStep = (): Promise<void> =>
    new Promise((resolve, reject) => { stepSignal.current = { resolve, reject }; });

  const doNext = () => { stepSignal.current?.resolve(); stepSignal.current = null; };

  const doStopStep = () => {
    stepSignal.current?.reject(new Error('Arrêté'));
    stepSignal.current = null;
  };

  const doRunStep = async () => {
    const check = validateSyntax(code);
    if (!check.valid) {
      setError(check.error); setSyntaxOk(false);
      return;
    }
    setError(null); setSyntaxOk(true);
    setIsRunning(true);
    setIsStepMode(true);
    setActiveLine(null);
    setVariables({});
    setOutput([isFr ? '=== Exécution ===' : '=== Execution ===']);
    setOutputLines([null]);
    setNarration(null);
    setExecutedLines(new Set());
    lastStepLineRef.current = null;
    try {
      const r = await executeAlgorithm(
        code,
        readInput,
        pushOutputForActiveLine,
        async (lineIdx, stepVars, stepTypes) => {
          setActiveLine(lineIdx);
          lastStepLineRef.current = lineIdx;
          setExecutedLines(prev => {
            if (prev.has(lineIdx)) return prev;
            const next = new Set(prev); next.add(lineIdx); return next;
          });
          // Build the plain-French explanation for this step
          const rawLine = code.split('\n')[lineIdx] ?? '';
          setNarration(describeStep(rawLine, stepVars));
          const result: Record<string, VarInfo> = {};
          for (const [k, v] of Object.entries(stepVars))
            result[k] = { value: v, type: stepTypes[k] ?? 'unknown' };
          setVariables(result);
          await waitForStep();
        },
      );
      setVariables(r.variables);
      setSyntaxOk(true);
    } catch (ex: any) {
      if (ex.message !== 'Arrêté') {
        setOutput(p => [...p, `❌ ${ex.message}`]);
        setOutputLines(p => [...p, null]);
        setError(null);
        setSyntaxOk(true);
      }
    } finally {
      setIsRunning(false);
      setIsStepMode(false);
      setActiveLine(null);
      setNarration(null);
    }
  };

  // ── Theme helpers ──────────────────────────────────────────────────────────
  const bg      = isDark ? 'bg-[#0c0e14]'  : 'bg-gray-50';
  const panel   = isDark ? 'bg-[#131620]'  : 'bg-white';
  const border  = isDark ? 'border-gray-700' : 'border-gray-200';
  const text    = isDark ? 'text-gray-100' : 'text-gray-900';
  const muted   = isDark ? 'text-gray-400' : 'text-gray-500';
  const btnGray = isDark ? 'bg-[#1e2230] hover:bg-[#272b3a]' : 'bg-gray-100 hover:bg-gray-200';

  const lineCount = code.split('\n').length;

  // In step mode, fade the lines that were "passed over" without running.
  // A line qualifies as SKIPPED only if:
  //   1. it sits before the current active line in source order,
  //   2. it's a real STATEMENT (the executor *would* fire onStep for it
  //      if it ran — assignments, Lire, Ecrire, Si/Pour/TantQue headers),
  //   3. and the executor never actually fired onStep for it.
  //
  // Lines that the executor NEVER announces via onStep (block headers like
  // Algorithme/Var/Const/Debut/Fin, declaration lines, and control-flow
  // closers/branchers Sinon/SinonSi/FinSi/FinPour/FinTantQue) are ignored —
  // greying them every time would be misleading, since they're never in
  // executedLines even on the happy path.
  const isStructuralLine = (lo: string): boolean => {
    if (!lo || lo.startsWith('//'))                                       return true;
    if (lo === 'debut' || lo === 'début' || lo === 'fin')                 return true;
    if (lo === 'var'   || lo === 'const' || lo === 'variable' || lo === 'constante') return true;
    if (lo === 'sinon' || lo === 'finsi' || lo === 'finpour' || lo === 'fintantque') return true;
    if (/^sinonsi\s.*\balors\s*$/.test(lo))                               return true;
    if (/^algorithme\b/.test(lo))                                         return true;
    // Variable declaration:  "name[, name…] : Type"
    if (/:\s*(entier|reel|réel|chaine|chaîne|caractere|caractère|booleen|booléen)\s*$/.test(lo)) return true;
    // Constant declaration:  "NAME = value"  (only valid inside a Const block,
    // but harmless to skip elsewhere — assignments use '<-', not '=')
    if (/^[a-zA-ZÀ-ÿ_]\w*\s*=\s*\S/.test(lo) && !lo.includes('<-') && !/^si\b|^sinonsi\b|^tantque\b|^pour\b/.test(lo)) return true;
    return false;
  };

  const skippedSet = new Set<number>();
  if (isStepMode && activeLine !== null) {
    const lines = code.split('\n');
    for (let i = 0; i < activeLine; i++) {
      const lo = (lines[i] ?? '').trim().toLowerCase().replace(/;$/, '');
      if (isStructuralLine(lo))    continue;
      if (executedLines.has(i))    continue;
      skippedSet.add(i);
    }
  }

  return (
    <div className={`min-h-screen p-3 md:p-5 ${bg}`}>
      <div className="max-w-7xl mx-auto space-y-3">

        {/* "Retour à l'exercice" banner — only shown when arriving from an
            exercise's "Résoudre dans le Visualiseur" button. */}
        {returnToExerciseId && (
          <div className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border ${
            isDark
              ? 'bg-[#6366F1]/10 border-[#6366F1]/30 text-[#818CF8]'
              : 'bg-indigo-50 border-indigo-200 text-indigo-700'
          }`}>
            <span className="text-sm">
              {isFr
                ? 'Vous travaillez sur un exercice — quand vous avez fini, revenez le marquer comme terminé.'
                : 'You are solving an exercise — when done, head back to mark it complete.'}
            </span>
            <button
              onClick={returnToExercise}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-[#6366F1] hover:bg-[#5558E3] text-white font-medium shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              {isFr ? 'Retour à l\'exercice' : 'Back to exercise'}
            </button>
          </div>
        )}

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className={`flex items-center justify-between px-4 py-3 rounded-xl ${panel} border ${border}`}>
          <div>
            <h1 className={`text-lg font-bold ${text}`}>algoVisual</h1>
            <p className={`text-xs ${muted}`}>{isFr ? 'Éditeur de pseudocode' : 'Pseudocode editor'}</p>
          </div>
          <span className={`text-xs ${muted}`}>{lineCount} {isFr ? 'lignes' : 'lines'}</span>
        </div>

        {/* ── Toolbar ─────────────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-2">

          {/* Undo / Redo — sit "behind" the Templates / New / Open / Save row */}
          <button
            onClick={doUndo}
            disabled={undoStack.length === 0}
            title={isFr ? 'Annuler (Ctrl+Z)' : 'Undo (Ctrl+Z)'}
            className={`flex items-center justify-center w-9 h-9 rounded-lg ${btnGray} ${text} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={doRedo}
            disabled={redoStack.length === 0}
            title={isFr ? 'Rétablir (Ctrl+Y)' : 'Redo (Ctrl+Y)'}
            className={`flex items-center justify-center w-9 h-9 rounded-lg ${btnGray} ${text} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <Redo2 className="w-4 h-4" />
          </button>

          {/* Templates dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowTemplates(v => !v)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm ${btnGray} ${text}`}
            >
              <FileText className="w-4 h-4" />
              {isFr ? 'Exemples' : 'Examples'}
              <ChevronDown className={`w-3 h-3 transition-transform ${showTemplates ? 'rotate-180' : ''}`} />
            </button>
            {showTemplates && (
              <div className={`absolute top-full left-0 mt-1 w-60 max-h-72 overflow-y-auto rounded-xl shadow-xl z-50 ${panel} border ${border}`}>
                {TEMPLATES.map((t, idx) => (
                  <button
                    key={idx}
                    onClick={() => doTemplate(idx)}
                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                      selTemplate === idx
                        ? 'bg-indigo-500/20 text-indigo-400'
                        : `${text} ${isDark ? 'hover:bg-[#1e2230]' : 'hover:bg-gray-50'}`
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button onClick={doNew}  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm ${btnGray} ${text}`}>
            <Edit3 className="w-4 h-4" />{isFr ? 'Nouveau' : 'New'}
          </button>
          <button onClick={doOpen} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm ${btnGray} ${text}`}>
            <Upload className="w-4 h-4" />{isFr ? 'Ouvrir' : 'Open'}
          </button>
          <button onClick={doSave} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm ${btnGray} ${text}`}>
            <Download className="w-4 h-4" />{isFr ? 'Enregistrer' : 'Save'}
          </button>

          <label className={`flex items-center gap-2 text-sm ${text} cursor-pointer ml-1`}>
            <input
              type="checkbox" checked={autoCompil}
              onChange={e => setAutoCompil(e.target.checked)}
              className="w-4 h-4 rounded accent-indigo-500"
            />
            {isFr ? 'Auto-vérification' : 'Auto-check'}
          </label>

          <div className="flex-1" />

          <button
            onClick={doCompile}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm
              ${isDark ? 'bg-emerald-700/40 hover:bg-emerald-700/60 text-emerald-300'
                       : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-700'}`}
          >
            <Terminal className="w-4 h-4" />{isFr ? 'Vérifier' : 'Check'}
          </button>

          <button
            onClick={doRun}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium
              bg-indigo-500 hover:bg-indigo-600 text-white disabled:opacity-50 transition-colors"
          >
            <Play className="w-4 h-4" />
            {isRunning && !isStepMode ? (isFr ? 'Exécution…' : 'Running…') : (isFr ? 'Exécuter' : 'Run')}
          </button>

          {!isStepMode && (
            <button
              onClick={doRunStep}
              disabled={isRunning}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium
                bg-amber-500 hover:bg-amber-600 text-white disabled:opacity-50 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
              {isFr ? 'Pas à pas' : 'Step'}
            </button>
          )}

          {isStepMode && (
            <>
              <button
                onClick={doNext}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium
                  bg-amber-500 hover:bg-amber-600 text-white"
              >
                <ChevronRight className="w-4 h-4" />
                {isFr ? 'Suivant' : 'Next'}
              </button>
              <button
                onClick={doStopStep}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium
                  bg-red-600 hover:bg-red-700 text-white"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                {isFr ? 'Arrêter' : 'Stop'}
              </button>
            </>
          )}

          <button onClick={doClear} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm
            ${isDark ? 'bg-red-900/40 hover:bg-red-900/60 text-red-300'
                     : 'bg-red-50 hover:bg-red-100 text-red-600'}`}
          >
            <Trash2 className="w-4 h-4" />{isFr ? 'Effacer' : 'Clear'}
          </button>

          <input type="file" id="vis-file" className="hidden" accept=".algo,.txt" onChange={doFileRead} />
        </div>

        {/* ── Step-mode narrator: explains the current line in plain French ── */}
        {isStepMode && narration && (
          <div className={`flex items-start gap-2 px-4 py-2.5 rounded-xl border ${
            isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                   : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}>
            <Lightbulb className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="flex-1 text-sm">
              <span className={`font-semibold mr-2 ${isDark ? 'text-amber-300' : 'text-amber-900'}`}>
                {isFr ? `Ligne ${(activeLine ?? 0) + 1}` : `Line ${(activeLine ?? 0) + 1}`} —
              </span>
              {narration}
            </div>
          </div>
        )}

        {/* ── Editor + Output ─────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">

          {/* Editor pane — fixed height; long code scrolls inside */}
          <div className={`rounded-xl border ${border} ${panel} overflow-hidden flex flex-col h-[420px]`}>
            <div className={`flex items-center justify-between px-4 py-2.5 border-b ${border}`}>
              <span className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>
                {isFr ? 'Éditeur' : 'Editor'}
              </span>
              <div className="flex items-center gap-1.5">
                {syntaxOk === true  && <CheckCircle className="w-4 h-4 text-emerald-400" />}
                {syntaxOk === false && <XCircle     className="w-4 h-4 text-red-400" />}
              </div>
            </div>

            {/* Code editor with highlight overlay */}
            <div className="relative flex flex-1 min-h-0">
              {/* Line numbers — scroll-synced with the textarea via lineNumbersRef.
                  overflow-hidden + scrollTop driven by handleScroll keeps the gutter
                  perfectly aligned without showing its own scrollbar. */}
              <div
                ref={lineNumbersRef}
                className={`flex-shrink-0 w-10 pt-3 pb-3 select-none text-right pr-2
                  font-mono text-xs overflow-hidden ${isDark ? 'text-gray-600 bg-[#0c0e14]' : 'text-gray-400 bg-gray-50'}`}
                style={{ lineHeight: '1.6rem' }}
                aria-hidden
              >
                {Array.from({ length: lineCount }, (_, i) => (
                  <div key={i + 1}>{i + 1}</div>
                ))}
              </div>

              {/* Active-line + skipped-line highlight layer.
                  We mirror the EXACT layout of the textarea/overlay (same
                  padding, font-size, line-height) and render one transparent
                  row per source line — so every coloured row sits pixel-perfect
                  on its counterpart in the editor, regardless of zoom level or
                  sub-pixel rounding.  The container is scroll-synced via
                  highlightLayerRef → handleScroll. */}
              <div
                ref={highlightLayerRef}
                className="absolute pointer-events-none overflow-hidden"
                style={{ left: '2.5rem', right: 0, top: 0, bottom: 0, zIndex: 6 }}
              >
                <pre
                  aria-hidden
                  className="m-0 pt-3 pb-3 pl-3 pr-3 font-mono text-sm whitespace-pre"
                  style={{ lineHeight: '1.6rem', background: 'transparent' }}
                >
                  {code.split('\n').map((_, i) => {
                    const isActive  = i === activeLine;
                    const isSkipped = !isActive && skippedSet.has(i);
                    const style: React.CSSProperties = {
                      display: 'block',
                      height:  '1.6rem',
                      marginLeft: '-0.75rem',     // bleed under the editor's left padding
                      paddingLeft: '0.75rem',
                      borderLeft: '3px solid transparent',
                      background: 'transparent',
                    };
                    if (isActive) {
                      style.background = 'rgba(251, 191, 36, 0.20)';
                      style.borderLeft = '3px solid #fbbf24';
                    } else if (isSkipped) {
                      style.background = isDark ? 'rgba(15, 18, 28, 0.65)'
                                                : 'rgba(229, 231, 235, 0.75)';
                      style.borderLeft = isDark ? '3px solid rgba(107, 114, 128, 0.5)'
                                                : '3px solid rgba(156, 163, 175, 0.6)';
                    }
                    return <span key={i} style={style}>{' '}</span>;
                  })}
                </pre>
              </div>

              {/* Highlight overlay (read-only, sits behind textarea) */}
              <pre
                ref={overlayRef}
                aria-hidden
                className={`absolute left-10 right-0 top-0 bottom-0 m-0 pt-3 pb-3 pl-3 pr-3
                  font-mono text-sm overflow-auto whitespace-pre pointer-events-none z-0
                  ${isDark ? 'text-gray-200' : 'text-gray-800'}`}
                style={{ lineHeight: '1.6rem', background: 'transparent' }}
                dangerouslySetInnerHTML={{ __html: highlight(code) }}
              />

              {/* Actual textarea (transparent text, orange caret) */}
              <textarea
                ref={editorRef}
                value={code}
                onChange={handleCodeChange}
                onKeyDown={handleKeyDown}
                onScroll={handleScroll}
                spellCheck={false}
                placeholder={isFr ? 'Écrivez votre algorithme…' : 'Write your algorithm…'}
                className={`absolute left-10 right-0 top-0 bottom-0 pt-3 pb-3 pl-3 pr-3
                  font-mono text-sm resize-none bg-transparent text-transparent z-10
                  outline-none border-none overflow-y-auto`}
                style={{ lineHeight: '1.6rem', caretColor: '#f97316' }}
              />
            </div>

            {/* Error bar */}
            {error && (
              <div className={`px-4 py-3 border-t ${border} space-y-1.5
                ${isDark ? 'bg-red-950/40' : 'bg-red-50'}`}
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className={`w-4 h-4 flex-shrink-0 mt-0.5 ${isDark ? 'text-red-400' : 'text-red-600'}`} />
                  <span className={`text-sm whitespace-pre-line ${isDark ? 'text-red-300' : 'text-red-700'}`}>{error}</span>
                </div>
                {getErrorHint(error) && (
                  <div className={`flex items-start gap-2 pl-6 text-sm ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                    <Lightbulb className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                    <span>{getErrorHint(error)!.replace('💡 ', '')}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Output pane — same fixed height as the editor for visual symmetry */}
          <div className={`rounded-xl border ${border} ${panel} flex flex-col h-[420px]`}>
            <div className={`flex items-center justify-between px-4 py-2.5 border-b ${border}`}>
              <span className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>
                {isFr ? 'Sortie' : 'Output'}
              </span>

              {/* Inline input prompt */}
              {inputPrompt && (
                <div className="flex items-center gap-2 flex-1 ml-4">
                  <span className={`text-xs ${isDark ? 'text-indigo-300' : 'text-indigo-600'}`}>
                    {inputPrompt.message}
                    {inputPrompt.expectedType ? ` (${inputPrompt.expectedType})` : ''} :
                  </span>
                  <input
                    id="vis-input"
                    type="text"
                    autoFocus
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    className={`flex-1 max-w-40 px-2 py-1 text-sm font-mono rounded border ${border}
                      ${isDark ? 'bg-[#0c0e14] text-gray-200' : 'bg-white text-gray-900'}`}
                    placeholder={isFr ? 'Valeur…' : 'Value…'}
                    onKeyDown={e => { if (e.key === 'Enter') submitInput(); }}
                  />
                  <button
                    onClick={submitInput}
                    className="px-2 py-1 text-xs rounded bg-indigo-500 hover:bg-indigo-600 text-white"
                  >
                    OK
                  </button>
                </div>
              )}
            </div>

            <div
              ref={outputRef}
              className={`flex-1 min-h-0 p-4 font-mono text-sm overflow-y-auto ${isDark ? 'text-gray-200' : 'text-gray-800'}`}
            >
              {output.length === 0 ? (
                <span className={muted}>
                  {isFr
                    ? 'Écrivez un algorithme et cliquez sur "Exécuter".'
                    : 'Write an algorithm and click "Run".'}
                </span>
              ) : (
                output.map((line, i) => {
                  // In step mode, the output row whose source code line is the
                  // CURRENT active line gets highlighted — visually linking the
                  // running Ecrire to the text it just printed.
                  const isFromActive = activeLine !== null && outputLines[i] === activeLine;
                  return (
                    <div
                      key={i}
                      className={
                        (line.startsWith('===')        ? `font-semibold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}` :
                         line.startsWith('✅')         ? `${isDark ? 'text-emerald-400' : 'text-emerald-600'}` :
                         line.startsWith('❌')         ? `${isDark ? 'text-red-400' : 'text-red-600'}` :
                         line.startsWith('>')          ? `${isDark ? 'text-yellow-300' : 'text-yellow-700'} ml-2` :
                         '') +
                        (isFromActive
                          ? ` -mx-2 px-2 rounded ${isDark ? 'bg-yellow-300/15 text-yellow-200 ring-1 ring-yellow-300/40'
                                                          : 'bg-yellow-100 text-yellow-900 ring-1 ring-yellow-400/50'} animate-pulse`
                          : '')
                      }
                    >
                      {line}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* ── Variables panel ─────────────────────────────────────────────── */}
        <div className={`rounded-xl border ${border} ${panel} p-4`}>
          <div className="flex items-center gap-2 mb-3">
            <Database className={`w-4 h-4 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`} />
            <span className={`text-sm font-semibold ${text}`}>
              {isFr ? 'État des variables' : 'Variable state'}
            </span>
            {Object.keys(variables).length > 0 && <CheckCircle className="w-4 h-4 text-emerald-400" />}
          </div>

          {Object.keys(variables).length === 0 ? (
            <span className={`text-sm ${muted}`}>
              {isFr ? 'Aucune variable — exécutez l\'algorithme d\'abord.' : 'No variables — run the algorithm first.'}
            </span>
          ) : (
            <div className="flex flex-wrap gap-2">
              {Object.entries(variables).map(([name, info]) => (
                <div
                  key={name}
                  className={`px-3 py-1.5 rounded-lg text-sm border ${border}
                    ${isDark ? 'bg-[#1e2230]' : 'bg-gray-50'}`}
                >
                  <span className={`font-semibold ${isDark ? 'text-indigo-300' : 'text-indigo-600'}`}>{name}</span>
                  <span className={`mx-1.5 ${muted}`}>:</span>
                  <span className={text}>{JSON.stringify(info.value)}</span>
                  <span className={`ml-2 text-xs ${muted}`}>({info.type})</span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
