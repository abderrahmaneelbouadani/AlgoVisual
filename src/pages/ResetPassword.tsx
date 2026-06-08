import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSettingsStore } from '../store/settingsStore';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import { Code2, Eye, EyeOff, Loader2, Check, X, KeyRound } from 'lucide-react';

/* Same 5-rule strength meter as Login.tsx */
interface PasswordRule { label: string; met: boolean }
function getPasswordRules(p: string): PasswordRule[] {
  return [
    { label: 'Au moins 8 caractères',         met: p.length >= 8 },
    { label: 'Une lettre majuscule (A-Z)',    met: /[A-Z]/.test(p) },
    { label: 'Une lettre minuscule (a-z)',    met: /[a-z]/.test(p) },
    { label: 'Un chiffre (0-9)',              met: /[0-9]/.test(p) },
    { label: 'Un caractère spécial (!@#…)',   met: /[^A-Za-z0-9]/.test(p) },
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

export default function ResetPassword() {
  const navigate         = useNavigate();
  const isDark           = useSettingsStore((s) => s.theme) === 'dark';
  const updatePassword   = useAuthStore((s) => s.updatePassword);

  /* ── Recovery-session guard ────────────────────────────────────────────── */
  // Two conditions BOTH required:
  //   1. recoveryMode flag was flipped on by the PASSWORD_RECOVERY event in
  //      authStore.init  → proves we got here via a recovery email link
  //   2. an active session exists                → proves the token is valid
  // Without (1) a regular logged-in user navigating to /reset-password by hand
  // would otherwise see the form; with (1) only people coming from the email
  // get through.
  const recoveryMode = useAuthStore((s) => s.recoveryMode);
  const forcePasswordChange = useAuthStore((s) => s.forcePasswordChange);
  const [checking, setChecking] = useState(true);
  const [valid,    setValid]    = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setValid(!!((recoveryMode || forcePasswordChange) && data.session?.user));
      setChecking(false);
    });
  }, [recoveryMode, forcePasswordChange]);

  /* ── Form state ───────────────────────────────────────────────────────── */
  const [pass,     setPass]     = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [showP,    setShowP]    = useState(false);
  const [showC,    setShowC]    = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [success,  setSuccess]  = useState(false);

  const rules         = useMemo(() => getPasswordRules(pass), [pass]);
  const strength      = useMemo(() => getStrengthInfo(rules),  [rules]);
  const strong        = rules.every(r => r.met);
  const matches       = pass !== '' && pass === confirm;

  const inputCls = `w-full px-4 py-3 rounded-lg border ${
    isDark
      ? 'bg-[#1A1D2E] border-gray-700 text-white focus:border-[#6366F1]'
      : 'bg-white border-gray-300 text-gray-900 focus:border-[#6366F1]'
  } focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20 disabled:opacity-60`;
  const labelCls = `block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`;

  /* ── Submit ───────────────────────────────────────────────────────────── */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!strong)  { setError('Le mot de passe ne respecte pas tous les critères.'); return; }
    if (!matches) { setError('Les mots de passe ne correspondent pas.'); return; }
    setLoading(true);
    const res = await updatePassword(pass);
    setLoading(false);
    if (!res.ok) { setError(res.error ?? 'Erreur'); return; }
    setSuccess(true);
    // Sign the user out — they'll log in again with the new password
    supabase.auth.signOut().catch(() => null);
    setTimeout(() => navigate('/login', { replace: true }), 1500);
  };

  /* ── Loading / invalid-link guards ────────────────────────────────────── */
  if (checking) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
        <Loader2 className="w-8 h-8 text-[#6366F1] animate-spin" />
      </div>
    );
  }
  if (!valid) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
        <div className={`w-full max-w-md ${isDark ? 'bg-[#131620]' : 'bg-white'} rounded-xl p-8 shadow-lg text-center`}>
          <h2 className={`text-xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Lien invalide ou expiré
          </h2>
          <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Cette page est disponible après une connexion avec mot de passe provisoire
            ou depuis un lien de réinitialisation valide.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="w-full py-3 bg-[#6366F1] hover:bg-[#5558E3] text-white rounded-lg font-medium"
          >
            Retour à la connexion
          </button>
        </div>
      </div>
    );
  }

  /* ── Success screen ───────────────────────────────────────────────────── */
  if (success) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
        <div className={`w-full max-w-md ${isDark ? 'bg-[#131620]' : 'bg-white'} rounded-xl p-8 shadow-lg text-center`}>
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center">
              <Check className="w-8 h-8 text-green-500" />
            </div>
          </div>
          <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Mot de passe mis à jour
          </h2>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Redirection vers la page de connexion…
          </p>
        </div>
      </div>
    );
  }

  /* ── Main form ────────────────────────────────────────────────────────── */
  return (
    <div className={`min-h-screen flex items-center justify-center p-4 ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
      <div className={`w-full max-w-md ${isDark ? 'bg-[#131620]' : 'bg-white'} rounded-xl p-8 shadow-lg`}>

        <div className="flex items-center gap-3 mb-6 justify-center">
          <div className="w-12 h-12 rounded-lg bg-[#6366F1] flex items-center justify-center">
            <Code2 className="w-6 h-6 text-white" />
          </div>
          <span className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>AlgoVisual</span>
        </div>

        <div className="flex justify-center mb-4">
          <div className="w-12 h-12 rounded-full bg-[#6366F1]/20 flex items-center justify-center">
            <KeyRound className="w-6 h-6 text-[#6366F1]" />
          </div>
        </div>

        <h2 className={`text-xl font-semibold text-center mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Choisissez un nouveau mot de passe
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelCls}>Nouveau mot de passe</label>
            <div className="relative">
              <input
                type={showP ? 'text' : 'password'}
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                disabled={loading}
                placeholder="Mot de passe fort"
                className={`${inputCls} pr-12`}
                autoComplete="new-password"
              />
              <button type="button" onClick={() => setShowP(!showP)} disabled={loading}
                className={`absolute right-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {showP ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            {pass.length > 0 && (
              <div className="mt-2">
                <div className="flex gap-1 mb-1">
                  {[1,2,3,4,5].map(i => (
                    <div key={i}
                      className={`h-1.5 flex-1 rounded-full ${
                        i <= strength.score ? strength.bar : isDark ? 'bg-gray-700' : 'bg-gray-200'
                      }`} />
                  ))}
                </div>
                <p className={`text-xs font-medium ${strength.color}`}>{strength.label}</p>
                <ul className={`mt-2 space-y-1 p-3 rounded-lg text-xs ${isDark ? 'bg-[#0d0f1a]' : 'bg-gray-50'}`}>
                  {rules.map(r => (
                    <li key={r.label} className={`flex items-center gap-2 ${r.met ? 'text-green-500' : isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {r.met ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5 text-red-400" />}
                      {r.label}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div>
            <label className={labelCls}>Confirmer le mot de passe</label>
            <div className="relative">
              <input
                type={showC ? 'text' : 'password'}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                disabled={loading}
                placeholder="Répétez le mot de passe"
                className={`${inputCls} pr-12 ${
                  confirm.length > 0
                    ? matches ? 'border-green-500' : 'border-red-500'
                    : ''
                }`}
                autoComplete="new-password"
              />
              <button type="button" onClick={() => setShowC(!showC)} disabled={loading}
                className={`absolute right-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {showC ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {confirm.length > 0 && (
              <p className={`mt-1 text-xs flex items-center gap-1 ${matches ? 'text-green-500' : 'text-red-500'}`}>
                {matches
                  ? <><Check className="w-3 h-3" /> Les mots de passe correspondent</>
                  : <><X     className="w-3 h-3" /> Les mots de passe ne correspondent pas</>}
              </p>
            )}
          </div>

          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <button
            type="submit"
            disabled={loading || !strong || !matches}
            className="w-full py-3 bg-[#6366F1] hover:bg-[#5558E3] text-white rounded-lg font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Mettre à jour le mot de passe
          </button>
        </form>
      </div>
    </div>
  );
}
