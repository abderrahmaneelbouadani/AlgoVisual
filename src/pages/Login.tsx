import { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSettingsStore } from '../store/settingsStore';
import { useProgressStore } from '../store/progressStore';
import { useAuthStore } from '../store/authStore';
import { checkEmailSync, checkEmailAsync } from '../utils/emailValidation';
import {
  Code2, Eye, EyeOff, Loader2, MailCheck, ArrowLeft, Check, X,
  Sun, Moon, BookOpen, Play, ClipboardCheck, BarChart2, Lock, LogIn,
} from 'lucide-react';

/* ── Password strength helpers ─────────────────────────────────────────────── */
interface PasswordRule { label: string; met: boolean }

function getPasswordRules(password: string): PasswordRule[] {
  return [
    { label: 'Au moins 8 caractères',         met: password.length >= 8 },
    { label: 'Une lettre majuscule (A-Z)',     met: /[A-Z]/.test(password) },
    { label: 'Une lettre minuscule (a-z)',     met: /[a-z]/.test(password) },
    { label: 'Un chiffre (0-9)',               met: /[0-9]/.test(password) },
    { label: 'Un caractère spécial (!@#…)',    met: /[^A-Za-z0-9]/.test(password) },
  ];
}

function getStrengthInfo(rules: PasswordRule[]) {
  const met = rules.filter(r => r.met).length;
  if (met <= 1) return { score: met, label: 'Très faible', color: 'text-red-500',    bar: 'bg-red-500'    };
  if (met === 2) return { score: met, label: 'Faible',      color: 'text-orange-500', bar: 'bg-orange-500' };
  if (met === 3) return { score: met, label: 'Moyen',        color: 'text-yellow-500', bar: 'bg-yellow-500' };
  if (met === 4) return { score: met, label: 'Fort',         color: 'text-blue-500',   bar: 'bg-blue-500'   };
  return               { score: met, label: 'Très fort',    color: 'text-green-500',  bar: 'bg-green-500'  };
}

export default function Login() {
  const navigate = useNavigate();

  /* ── form state ────────────────────────────────────────────────────────── */
  const [loginEmail,   setLoginEmail]   = useState('');
  const [loginPass,    setLoginPass]    = useState('');
  const [firstName,    setFirstName]    = useState('');
  const [lastName,     setLastName]     = useState('');
  const [regEmail,     setRegEmail]     = useState('');
  const [regPass,      setRegPass]      = useState('');
  const [regConfirm,   setRegConfirm]   = useState('');

  /* ── UI state ──────────────────────────────────────────────────────────── */
  const [error,          setError]          = useState('');
  const [isRegister,     setIsRegister]     = useState(false);
  const [showPassword,   setShowPassword]   = useState(false);
  const [showConfirm,    setShowConfirm]    = useState(false);
  const [showRules,      setShowRules]      = useState(false);
  const [loading,        setLoading]        = useState(false);
  const [confirmEmail,   setConfirmEmail]   = useState('');
  const [approvalEmail,  setApprovalEmail]  = useState('');

  const login                = useAuthStore((s) => s.login);
  const register             = useAuthStore((s) => s.register);
  const resendConfirmation   = useAuthStore((s) => s.resendConfirmation);
  const requestPasswordReset = useAuthStore((s) => s.requestPasswordReset);
  const loadUserProgress     = useProgressStore((s) => s.loadUserProgress);
  const isDark    = useSettingsStore((s) => s.theme) === 'dark';
  const setTheme  = useSettingsStore((s) => s.setTheme);
  const language  = useSettingsStore((s) => s.language);
  const setLang   = useSettingsStore((s) => s.setLanguage);

  /* ── resend-email state ────────────────────────────────────────────────── */
  const [resendStatus, setResendStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [resendMsg,    setResendMsg]    = useState('');

  /* ── forgot-password state ─────────────────────────────────────────────── */
  const [forgotMode,   setForgotMode]   = useState(false);
  const [forgotEmail,  setForgotEmail]  = useState('');
  const [forgotStatus, setForgotStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [forgotMsg,    setForgotMsg]    = useState('');

  /* ── email-validity status (for the registration email field) ──────────── */
  type EmailStatus =
    | { state: 'idle' }
    | { state: 'checking' }
    | { state: 'valid' }
    | { state: 'invalid'; message: string };
  const [emailStatus, setEmailStatus] = useState<EmailStatus>({ state: 'idle' });
  const validationAbortRef = useRef<AbortController | null>(null);

  /* ── Password strength (computed reactively) ─────────────────────────── */
  const passwordRules  = useMemo(() => getPasswordRules(regPass), [regPass]);
  const strengthInfo   = useMemo(() => getStrengthInfo(passwordRules),  [passwordRules]);
  const passwordStrong = passwordRules.every(r => r.met);
  const passwordsMatch = regPass !== '' && regPass === regConfirm;

  /* ── Real-time email validation (debounced) ───────────────────────────── */
  // 1. instant sync check: format + disposable blocklist
  // 2. after 500 ms of no typing, MX-record DNS lookup
  // 3. cancel inflight check if user types again
  useEffect(() => {
    if (!isRegister) return;

    const em = regEmail.trim().toLowerCase();
    if (em === '') {
      setEmailStatus({ state: 'idle' });
      return;
    }
    if (em === 'admin@algovisual.app') {
      setEmailStatus({ state: 'invalid', message: 'Cette adresse email est réservée.' });
      return;
    }

    // Cheap sync check first
    const sync = checkEmailSync(em);
    if (!sync.valid) {
      setEmailStatus({ state: 'invalid', message: sync.message ?? 'Email invalide' });
      return;
    }

    setEmailStatus({ state: 'checking' });

    // Cancel previous DNS request, schedule a new one
    validationAbortRef.current?.abort();
    const ctrl = new AbortController();
    validationAbortRef.current = ctrl;

    const timer = setTimeout(async () => {
      const result = await checkEmailAsync(em, ctrl.signal);
      if (ctrl.signal.aborted) return;
      if (result.valid) setEmailStatus({ state: 'valid' });
      else if (result.reason === 'network') setEmailStatus({ state: 'idle' }); // DNS unreachable — don't block, server will retry
      else setEmailStatus({ state: 'invalid', message: result.message ?? 'Email invalide' });
    }, 500);

    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [regEmail, isRegister]);

  const inputCls = `w-full px-4 py-3 rounded-lg border ${
    isDark
      ? 'bg-[#1A1D2E] border-gray-700 text-white focus:border-[#6366F1]'
      : 'bg-white border-gray-300 text-gray-900 focus:border-[#6366F1]'
  } focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20 disabled:opacity-60`;
  const labelCls = `block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`;

  /* ── submit ────────────────────────────────────────────────────────────── */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isRegister) {
      // Block the reserved admin email on the client side as well
      if (regEmail.trim().toLowerCase() === 'admin@algovisual.app') {
        setError('Cette adresse email est réservée.');
        return;
      }
      // Email must be marked valid by the live MX check before we even try
      if (emailStatus.state === 'invalid') {
        setError(emailStatus.message);
        return;
      }
      if (emailStatus.state === 'checking') {
        setError("Veuillez patienter pendant la vérification de l'adresse email…");
        return;
      }
      if (emailStatus.state !== 'valid') {
        setError("Veuillez saisir une adresse email valide.");
        return;
      }
      if (!passwordStrong) {
        setError('Le mot de passe ne respecte pas tous les critères de sécurité.');
        setShowRules(true);
        return;
      }
      if (!passwordsMatch) {
        setError('Les mots de passe ne correspondent pas.');
        return;
      }
    }

    setLoading(true);
    try {
      if (isRegister) {
        const result = await register(firstName, lastName, regEmail, regPass);
        if (!result.ok) { setError(result.error ?? 'Erreur'); return; }
        if (result.pendingApproval) {
          setApprovalEmail(regEmail);
          return;
        }
        if (result.needsConfirmation) {
          setConfirmEmail(regEmail);
          return;
        }
        await loadUserProgress(useAuthStore.getState().user ?? '');
        navigate('/');
      } else {
        const result = await login(loginEmail, loginPass);
        if (!result.ok) { setError(result.error ?? 'Erreur'); return; }
        const role = useAuthStore.getState().role;
        const forcePasswordChange = useAuthStore.getState().forcePasswordChange;
        if (forcePasswordChange) {
          navigate('/reset-password');
          return;
        }
        if (role === 'admin') {
          navigate('/admin');
        } else {
          await loadUserProgress(useAuthStore.getState().user ?? '');
          navigate('/');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsRegister((v) => !v);
    setError('');
    setShowPassword(false);
    setShowConfirm(false);
    setShowRules(false);
    setRegConfirm('');
    setApprovalEmail('');
    setEmailStatus({ state: 'idle' });          // clear stale ✅/❌ indicator
    validationAbortRef.current?.abort();         // cancel any inflight DNS check
  };

  /* ══════════════════════════════════════════════════════════════════════ */
  /* FORGOT-PASSWORD SCREEN                                                 */
  /* ══════════════════════════════════════════════════════════════════════ */
  if (forgotMode) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
        <div className={`w-full max-w-md ${isDark ? 'bg-[#131620]' : 'bg-white'} rounded-xl p-8 shadow-lg`}>
          <div className="flex items-center gap-3 mb-6 justify-center">
            <div className="w-12 h-12 rounded-lg bg-[#6366F1] flex items-center justify-center">
              <Code2 className="w-6 h-6 text-white" />
            </div>
            <span className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>AlgoVisual</span>
          </div>

          <h2 className={`text-xl font-semibold text-center mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Mot de passe oublié ?
          </h2>
          <p className={`text-center text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Contactez votre enseignant ou l'administrateur. Il pourra générer
            un mot de passe provisoire à utiliser pour vous connecter.
          </p>

          <div className="text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 rounded-full bg-[#6366F1]/20 flex items-center justify-center">
                <MailCheck className="w-8 h-8 text-[#6366F1]" />
              </div>
            </div>
            <p className={`text-sm mb-6 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Après connexion avec ce mot de passe provisoire, l'application
              vous demandera automatiquement de choisir un nouveau mot de passe.
            </p>
            <button
              onClick={() => { setForgotMode(false); setForgotStatus('idle'); setForgotEmail(''); }}
              className={`flex items-center gap-2 mx-auto text-sm ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}
            >
              <ArrowLeft className="w-4 h-4" />
              Retour à la connexion
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ══════════════════════════════════════════════════════════════════════ */
  /* CHECK-YOUR-EMAIL SCREEN                                                */
  /* ══════════════════════════════════════════════════════════════════════ */
  if (confirmEmail) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
        <div className={`w-full max-w-md ${isDark ? 'bg-[#131620]' : 'bg-white'} rounded-xl p-8 shadow-lg text-center`}>
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-full bg-[#6366F1]/20 flex items-center justify-center">
              <MailCheck className="w-8 h-8 text-[#6366F1]" />
            </div>
          </div>
          <h2 className={`text-xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Vérifiez votre boîte mail
          </h2>
          <p className={`text-sm mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Un lien de confirmation a été envoyé à :
          </p>
          <p className="text-[#6366F1] font-semibold mb-6">{confirmEmail}</p>
          <p className={`text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Cliquez sur le lien dans l'email pour activer votre compte.
            Votre session s'ouvrira automatiquement.
          </p>
          <p className={`text-xs mb-6 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            Vérifiez aussi le dossier <strong>Spam</strong> ou <strong>Promotions</strong>.
          </p>

          {/* Resend email button */}
          <button
            type="button"
            disabled={resendStatus === 'sending' || resendStatus === 'sent'}
            onClick={async () => {
              setResendStatus('sending'); setResendMsg('');
              const res = await resendConfirmation(confirmEmail);
              if (res.ok) { setResendStatus('sent'); setResendMsg('Email renvoyé ✓'); }
              else        { setResendStatus('error'); setResendMsg(res.error ?? 'Erreur'); }
            }}
            className="w-full mb-4 py-2.5 px-4 rounded-lg border border-[#6366F1] text-[#6366F1] hover:bg-[#6366F1]/10 font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {resendStatus === 'sending' && <Loader2 className="w-4 h-4 animate-spin" />}
            {resendStatus === 'sent'    ? 'Email renvoyé ✓' : 'Renvoyer l’email de confirmation'}
          </button>
          {resendStatus === 'error' && (
            <p className="text-red-500 text-xs mb-3">{resendMsg}</p>
          )}

          <button
            onClick={() => { setConfirmEmail(''); setIsRegister(false); setResendStatus('idle'); }}
            className={`flex items-center gap-2 mx-auto text-sm ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'} transition-colors`}
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à la connexion
          </button>
        </div>
      </div>
    );
  }

  /* ══════════════════════════════════════════════════════════════════════ */
  /* PENDING ADMIN APPROVAL SCREEN                                          */
  /* ══════════════════════════════════════════════════════════════════════ */
  if (approvalEmail) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
        <div className={`w-full max-w-md ${isDark ? 'bg-[#131620]' : 'bg-white'} rounded-xl p-8 shadow-lg text-center`}>
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-full bg-[#6366F1]/20 flex items-center justify-center">
              <MailCheck className="w-8 h-8 text-[#6366F1]" />
            </div>
          </div>
          <h2 className={`text-xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Compte en attente
          </h2>
          <p className={`text-sm mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Votre compte a été créé avec :
          </p>
          <p className="text-[#6366F1] font-semibold mb-6">{approvalEmail}</p>
          <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Un administrateur doit accepter votre inscription avant que vous puissiez vous connecter.
          </p>
          <button
            onClick={() => { setApprovalEmail(''); setIsRegister(false); }}
            className={`flex items-center gap-2 mx-auto text-sm ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'} transition-colors`}
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à la connexion
          </button>
        </div>
      </div>
    );
  }

  /* ══════════════════════════════════════════════════════════════════════ */
  /* MAIN LOGIN / REGISTER FORM                                             */
  /* ══════════════════════════════════════════════════════════════════════ */
  return (
    <div className={`min-h-screen flex flex-col ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>

      {/* ── Public top bar (preview of the in-app header) ────────────────── */}
      {(() => {
        const isFr = language === 'fr';
        // "Accueil" is public, the rest stay locked until login
        const navItems = [
          { icon: BookOpen,        label: isFr ? 'Accueil'          : 'Home',       to: '/'    as const, locked: false },
          { icon: BookOpen,        label: isFr ? 'Cours'            : 'Courses',    to: null,                locked: true  },
          { icon: Play,            label: isFr ? 'Visualiseur'      : 'Visualizer', to: null,                locked: true  },
          { icon: ClipboardCheck,  label: isFr ? 'Exercices'        : 'Exercises',  to: null,                locked: true  },
          { icon: BarChart2,       label: isFr ? 'Tableau de bord'  : 'Dashboard',  to: null,                locked: true  },
        ];
        const lockedMsg = isFr
          ? 'Connectez-vous pour accéder à cette section.'
          : 'Sign in to access this section.';
        const ringLocked = (e: React.MouseEvent<HTMLButtonElement>) => {
          // Subtle nudge to draw attention to the sign-in form
          (e.currentTarget as HTMLElement).blur();
          setError(lockedMsg);
        };
        return (
          <header className={`sticky top-0 z-10 border-b backdrop-blur ${
            isDark ? 'bg-[#131620]/90 border-[rgba(255,255,255,0.06)]'
                   : 'bg-white/90 border-gray-200'
          }`}>
            <div className="flex items-center justify-between h-16 px-4 md:px-6 max-w-7xl mx-auto">

              {/* LEFT — logo + brand name only */}
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#6366F1] flex items-center justify-center">
                  <Code2 className="w-5 h-5 text-white" />
                </div>
                <span className={`text-lg font-semibold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  AlgoVisual
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[#6366F1]/20 text-[#818CF8] rounded">TC</span>
              </div>

              {/* CENTER — Accueil is a real link, the rest stay locked */}
              <nav className="hidden md:flex items-center gap-1">
                {navItems.map(({ icon: Icon, label, to, locked }) =>
                  locked ? (
                    <button
                      key={label}
                      type="button"
                      onClick={ringLocked}
                      title={lockedMsg}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm cursor-not-allowed opacity-60 ${
                        isDark ? 'text-gray-500 hover:bg-[#1A1D2E]'
                               : 'text-gray-400 hover:bg-gray-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{label}</span>
                      <Lock className="w-3 h-3" />
                    </button>
                  ) : (
                    <Link
                      key={label}
                      to={to!}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
                        isDark ? 'text-gray-300 hover:text-white hover:bg-[#1A1D2E]'
                               : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{label}</span>
                    </Link>
                  )
                )}
              </nav>

              {/* RIGHT — language, theme, "Se connecter" */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLang(language === 'fr' ? 'en' : 'fr')}
                  className={`px-3 py-1.5 text-sm rounded-lg ${
                    isDark ? 'text-gray-400 bg-[#1A1D2E] hover:text-white'
                           : 'text-gray-600 bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  {language.toUpperCase()}
                </button>

                <button
                  type="button"
                  onClick={() => setTheme(isDark ? 'light' : 'dark')}
                  aria-label={isDark ? 'Mode clair' : 'Mode sombre'}
                  title={isDark ? 'Mode clair' : 'Mode sombre'}
                  className={`p-2 rounded-lg ${
                    isDark ? 'text-yellow-300 hover:text-white bg-[#1A1D2E]'
                           : 'text-gray-600 hover:text-gray-900 bg-gray-100'
                  }`}
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    // Reset to the clean Login (Se connecter) view
                    setIsRegister(false); setForgotMode(false); setConfirmEmail('');
                    setError(''); setResendStatus('idle'); setForgotStatus('idle');
                    // Scroll the form into view on tall screens / mobile
                    document.getElementById('login-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-[#6366F1] hover:bg-[#5558E3] text-white"
                >
                  <LogIn className="w-4 h-4" />
                  {isFr ? 'Se connecter' : 'Sign in'}
                </button>
              </div>
            </div>
          </header>
        );
      })()}

      <div className="flex-1 flex items-center justify-center p-4">
      <div id="login-form-card" className={`w-full max-w-md ${isDark ? 'bg-[#131620]' : 'bg-white'} rounded-xl p-8 shadow-lg`}>

        {/* Logo */}
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="w-12 h-12 rounded-lg bg-[#6366F1] flex items-center justify-center">
            <Code2 className="w-6 h-6 text-white" />
          </div>
          <span className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>AlgoVisual</span>
        </div>

        <h2 className={`text-xl font-semibold text-center mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          {isRegister ? 'Créer un compte' : 'Connexion'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* ── REGISTER ─────────────────────────────────────────────── */}
          {isRegister && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Prénom</label>
                  <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)}
                    disabled={loading} placeholder="Prénom" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Nom</label>
                  <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)}
                    disabled={loading} placeholder="Nom de famille" className={inputCls} />
                </div>
              </div>

              <div>
                <label className={labelCls}>Adresse email</label>
                <div className="relative">
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    disabled={loading}
                    placeholder="exemple@gmail.com"
                    className={`${inputCls} pr-10 ${
                      emailStatus.state === 'valid'   ? 'border-green-500' :
                      emailStatus.state === 'invalid' ? 'border-red-500'   : ''
                    }`}
                    autoComplete="email"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {emailStatus.state === 'checking' && <Loader2 className="w-5 h-5 animate-spin text-gray-400" />}
                    {emailStatus.state === 'valid'    && <Check className="w-5 h-5 text-green-500" />}
                    {emailStatus.state === 'invalid'  && <X     className="w-5 h-5 text-red-500" />}
                  </div>
                </div>
                {emailStatus.state === 'checking' && (
                  <p className={`mt-1 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Vérification du domaine…
                  </p>
                )}
                {emailStatus.state === 'invalid' && (
                  <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                    <X className="w-3 h-3" />
                    {emailStatus.message}
                  </p>
                )}
                {emailStatus.state === 'valid' && (
                  <p className="mt-1 text-xs text-green-500 flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Adresse email valide
                  </p>
                )}
              </div>

              {/* Password + strength */}
              <div>
                <label className={labelCls}>Mot de passe</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={regPass}
                    onChange={(e) => { setRegPass(e.target.value); setShowRules(true); }}
                    onFocus={() => setShowRules(true)}
                    disabled={loading}
                    placeholder="Créez un mot de passe fort"
                    className={`${inputCls} pr-12`}
                    autoComplete="new-password"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} disabled={loading}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>

                {/* Strength bar */}
                {regPass.length > 0 && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4, 5].map((lvl) => (
                        <div
                          key={lvl}
                          className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
                            lvl <= strengthInfo.score ? strengthInfo.bar : isDark ? 'bg-gray-700' : 'bg-gray-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className={`text-xs font-medium ${strengthInfo.color}`}>{strengthInfo.label}</p>
                  </div>
                )}

                {/* Rules checklist */}
                {showRules && regPass.length > 0 && (
                  <ul className={`mt-2 space-y-1 p-3 rounded-lg text-xs ${isDark ? 'bg-[#0d0f1a]' : 'bg-gray-50'}`}>
                    {passwordRules.map((rule) => (
                      <li key={rule.label} className={`flex items-center gap-2 ${rule.met ? 'text-green-500' : isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {rule.met
                          ? <Check className="w-3.5 h-3.5 shrink-0" />
                          : <X    className="w-3.5 h-3.5 shrink-0 text-red-400" />}
                        {rule.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Confirm password */}
              <div>
                <label className={labelCls}>Confirmer le mot de passe</label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    disabled={loading}
                    placeholder="Répétez votre mot de passe"
                    className={`${inputCls} pr-12 ${
                      regConfirm.length > 0
                        ? passwordsMatch
                          ? isDark ? 'border-green-500 focus:border-green-400' : 'border-green-500 focus:border-green-500'
                          : 'border-red-500 focus:border-red-500'
                        : ''
                    }`}
                    autoComplete="new-password"
                  />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} disabled={loading}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {regConfirm.length > 0 && (
                  <p className={`mt-1 text-xs flex items-center gap-1 ${passwordsMatch ? 'text-green-500' : 'text-red-500'}`}>
                    {passwordsMatch
                      ? <><Check className="w-3 h-3" /> Les mots de passe correspondent</>
                      : <><X     className="w-3 h-3" /> Les mots de passe ne correspondent pas</>}
                  </p>
                )}
              </div>
            </>
          )}

          {/* ── LOGIN ────────────────────────────────────────────────── */}
          {!isRegister && (
            <>
              <div>
                <label className={labelCls}>Email</label>
                <input type="text" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)}
                  disabled={loading} placeholder="votre@email.com" autoComplete="username" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Mot de passe</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)} disabled={loading}
                    placeholder="••••••••" autoComplete="current-password" className={`${inputCls} pr-12`} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} disabled={loading}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <div className="text-right mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      // pre-fill if the user already typed an email
                      if (loginEmail.includes('@')) setForgotEmail(loginEmail);
                    }}
                    disabled={loading}
                    className="text-xs text-[#6366F1] hover:underline disabled:opacity-60"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
              </div>
            </>
          )}

          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <button
            type="submit"
            disabled={
              loading ||
              (isRegister && (
                !passwordStrong ||
                !passwordsMatch ||
                emailStatus.state !== 'valid'
              ))
            }
            className="w-full py-3 bg-[#6366F1] hover:bg-[#5558E3] text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {isRegister ? 'Créer mon compte' : 'Se connecter'}
          </button>
        </form>

        <p className={`text-center mt-6 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          {isRegister ? 'Déjà un compte ?' : 'Pas de compte ?'}
          <button onClick={switchMode} disabled={loading}
            className="ml-1 text-[#6366F1] hover:underline disabled:opacity-60">
            {isRegister ? 'Se connecter' : "S'inscrire"}
          </button>
        </p>

      </div>
      </div>
    </div>
  );
}
