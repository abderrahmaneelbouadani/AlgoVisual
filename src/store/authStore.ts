import { create } from 'zustand';
import { supabase, arrivedFromRecoveryEmail } from '../lib/supabase';
import { checkEmailAsync, checkEmailSync } from '../utils/emailValidation';
import { useSettingsStore } from './settingsStore';

export type Role = 'admin' | 'student';
type ProfileStatus = 'pending' | 'approved' | 'rejected';

interface AuthState {
  user:        string | null;
  userId:      string | null;
  role:        Role   | null;
  initialized: boolean;
  forcePasswordChange: boolean;
  /** True only between the moment Supabase parses a recovery token from the
   *  URL and the moment the password is updated.  Prevents a regular logged-in
   *  user from accidentally landing on /reset-password and triggering an update. */
  recoveryMode: boolean;

  init:     () => void;
  login:    (emailOrAdmin: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (
    firstName: string,
    lastName:  string,
    email:     string,
    password:  string
  ) => Promise<{ ok: boolean; error?: string; needsConfirmation?: boolean; pendingApproval?: boolean }>;
  resendConfirmation:   (email: string)    => Promise<{ ok: boolean; error?: string }>;
  requestPasswordReset: (email: string)    => Promise<{ ok: boolean; error?: string }>;
  updatePassword:       (newPass: string)  => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

// ─── Constants ───────────────────────────────────────────────────────────────
// VITE_ADMIN_USER is just the short login alias ("admin") — not sensitive.
// The admin password is NEVER stored in the client; Supabase verifies it.
const ADMIN_USER  = import.meta.env.VITE_ADMIN_USER as string | undefined;
const ADMIN_EMAIL = 'admin@algovisual.app';           // single, hard-coded admin


// ─── Profile helper ──────────────────────────────────────────────────────────
async function fetchProfile(uid: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('full_name, role, status, must_change_password')
    .eq('id', uid)
    .maybeSingle();
  if (error && /status|must_change_password/i.test(error.message)) {
    const fallback = await supabase
      .from('profiles')
      .select('full_name, role')
      .eq('id', uid)
      .maybeSingle();
    return fallback.data
      ? { ...(fallback.data as { full_name: string; role: string }), status: 'approved' as ProfileStatus }
      : null;
  }
  return data as { full_name: string; role: string; status?: ProfileStatus | null; must_change_password?: boolean | null } | null;
}

function signOutSoon() {
  setTimeout(() => {
    supabase.auth.signOut().catch(() => { /* session already cleared or unavailable */ });
  }, 0);
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise
      .then(resolve, reject)
      .finally(() => clearTimeout(timer));
  });
}

// ─────────────────────────────────────────────────────────────────────────────
export const useAuthStore = create<AuthState>()((set, get) => ({
  user:         null,
  userId:       null,
  role:         null,
  initialized:  false,
  recoveryMode: false,
  forcePasswordChange: false,

  // ── Session management ────────────────────────────────────────────────────
  // onAuthStateChange handles every case:
  //   • page refresh         → INITIAL_SESSION (existing session or null)
  //   • email confirmation   → SIGNED_IN (after user clicks the link)
  //   • logout               → SIGNED_OUT
  init: () => {
    // If the page was opened from a recovery-email link, lock recoveryMode
    // *immediately* — even before any auth event fires.  This is the source
    // of truth, because PASSWORD_RECOVERY can fire before React mounts and
    // we'd otherwise miss it.  (See arrivedFromRecoveryEmail in supabase.ts.)
    if (arrivedFromRecoveryEmail) {
      set({ recoveryMode: true });
    }

    // Safety net: if onAuthStateChange never fires (network down, stale
    // refresh token, etc.), don't leave the user staring at the spinner.
    // After 3 seconds we force initialized=true and let the router fall
    // back to /login.
    const safetyTimer = setTimeout(() => {
      if (!get().initialized) set({ initialized: true });
    }, 3000);

    const applySessionUser = async (uid: string) => {
      const profile = await fetchProfile(uid);
      if (profile) {
        if (profile.role !== 'admin' && (profile.status ?? 'approved') !== 'approved') {
          signOutSoon();
          set({ user: null, userId: null, role: null, initialized: true });
          return;
        }
        set({
          user:        profile.full_name,
          userId:      uid,
          role:        profile.role as Role,
          forcePasswordChange: !!profile.must_change_password,
          initialized: true,
        });
        return;
      }

      await new Promise((r) => setTimeout(r, 800));
      const retry = await fetchProfile(uid);
      if (retry) {
        if (retry.role !== 'admin' && (retry.status ?? 'approved') !== 'approved') {
          signOutSoon();
          set({ user: null, userId: null, role: null, initialized: true });
          return;
        }
        set({
          user: retry.full_name,
          userId: uid,
          role: retry.role as Role,
          forcePasswordChange: !!retry.must_change_password,
          initialized: true,
        });
      } else {
        set({ initialized: true });
      }
    };

    supabase.auth.onAuthStateChange((event, session) => {
      clearTimeout(safetyTimer);
      // PASSWORD_RECOVERY fires when the user opens a link from a "forgot
      // password" email.  We send them straight to the reset screen and
      // skip setting `user` so RequireAuth doesn't bounce them home.
      if (event === 'PASSWORD_RECOVERY') {
        set({ initialized: true, recoveryMode: true });
        if (typeof window !== 'undefined' && window.location.pathname !== '/reset-password') {
          window.location.replace('/reset-password');
        }
        return;
      }

      // Recovery race: if the user arrived via a recovery email but the
      // PASSWORD_RECOVERY event already fired before our listener attached,
      // SIGNED_IN is what we see here.  Honor recoveryMode and route them
      // to the reset screen instead of fully signing them in.
      if (get().recoveryMode && session?.user) {
        set({ initialized: true });
        if (typeof window !== 'undefined' && window.location.pathname !== '/reset-password') {
          window.location.replace('/reset-password');
        }
        return;
      }

      if (session?.user) {
        setTimeout(() => { applySessionUser(session.user.id); }, 0);
      } else {
        set({ user: null, userId: null, role: null, forcePasswordChange: false, initialized: true });
      }
    });
  },

  // ── Login ─────────────────────────────────────────────────────────────────
  // Security note: the admin password is NEVER pre-checked on the client.
  // Supabase verifies it server-side (brute-force protected, rate-limited).
  login: async (emailOrAdmin, password) => {
    if (!emailOrAdmin.trim() || !password.trim())
      return { ok: false, error: 'Veuillez remplir tous les champs' };

    // Allow typing "admin" (or whatever VITE_ADMIN_USER says) as a shorthand
    const isAdminAlias =
      !emailOrAdmin.includes('@') &&
      !!ADMIN_USER &&
      emailOrAdmin.trim().toLowerCase() === ADMIN_USER.toLowerCase();

    const email = isAdminAlias ? ADMIN_EMAIL : emailOrAdmin.trim().toLowerCase();

    let { data, error } = await supabase.auth.signInWithPassword({ email, password });

    // If the account exists but is still unconfirmed (legacy signups from
    // before the email step was bypassed), Supabase returns "Invalid login
    // credentials" / "Email not confirmed".  Try a single auto-confirm pass
    // and retry the sign-in.  The RPC is a no-op if the account is already
    // confirmed or doesn't exist.
    if (error && /invalid login credentials|email not confirmed/i.test(error.message)) {
      try { await supabase.rpc('auto_confirm_signup', { user_email: email }); } catch { /* RPC missing → fall through */ }
      const retry = await supabase.auth.signInWithPassword({ email, password });
      data  = retry.data;
      error = retry.error;
    }

    if (error) {
      if (/invalid login credentials/i.test(error.message))
        return { ok: false, error: 'Email ou mot de passe incorrect' };
      if (/email not confirmed/i.test(error.message))
        return { ok: false, error: 'Confirmez votre email avant de vous connecter.' };
      return { ok: false, error: error.message };
    }

    if (!data.user) return { ok: false, error: 'Erreur de connexion' };

    const profile = await fetchProfile(data.user.id);
    if (!profile)
      return { ok: false, error: "Profil introuvable. Contactez l'administrateur." };
    if (profile.role !== 'admin' && profile.status === 'pending') {
      signOutSoon();
      set({ user: null, userId: null, role: null });
      return { ok: false, error: "Votre compte est en attente d'approbation par l'administrateur." };
    }
    if (profile.role !== 'admin' && profile.status === 'rejected') {
      signOutSoon();
      set({ user: null, userId: null, role: null });
      return { ok: false, error: "Votre demande d'inscription a été refusée. Contactez l'administrateur." };
    }

    // onAuthStateChange will also fire, but set directly here so Login.tsx
    // can read the role immediately for navigation.
    set({
      user: profile.full_name,
      userId: data.user.id,
      role: profile.role as Role,
      forcePasswordChange: !!profile.must_change_password,
    });
    return { ok: true };
  },

  // ── Register ──────────────────────────────────────────────────────────────
  register: async (firstName, lastName, email, password) => {
    const fn = firstName.trim();
    const ln = lastName.trim();
    const em = email.trim().toLowerCase();

    if (!fn || !ln || !em || !password.trim())
      return { ok: false, error: 'Veuillez remplir tous les champs' };

    // ── Block the reserved admin address ────────────────────────────────────
    if (em === ADMIN_EMAIL)
      return { ok: false, error: 'Cette adresse email est réservée.' };

    // ── Format + disposable-domain blocklist (synchronous, instant) ─────────
    const sync = checkEmailSync(em);
    if (!sync.valid) return { ok: false, error: sync.message };

    // ── MX check: reject domains that cannot receive mail ───────────────────
    // Server-side fail-open: if DNS is down we still let Supabase handle it,
    // since the user couldn't have done anything malicious to cause that.
    const async_ = await checkEmailAsync(em);
    if (!async_.valid && async_.reason === 'no_mx')
      return { ok: false, error: async_.message };
    if (!async_.valid && async_.reason === 'disposable')
      return { ok: false, error: async_.message };

    // ── Block emails that already belong to a CONFIRMED account ─────────────
    // (Unconfirmed accounts are allowed to retry — the user may have typed
    //  the wrong address the first time, or the admin may have deleted them.)
    const { data: alreadyConfirmed } = await supabase.rpc('email_is_confirmed', {
      email_to_check: em,
    });
    if (alreadyConfirmed === true)
      return { ok: false, error: 'Cette adresse email est déjà utilisée' };

    // ── Strong-password checks (mirrors the UI rules) ────────────────────────
    if (password.length < 8)
      return { ok: false, error: 'Le mot de passe doit contenir au moins 8 caractères.' };
    if (!/[A-Z]/.test(password))
      return { ok: false, error: 'Le mot de passe doit contenir au moins une lettre majuscule.' };
    if (!/[a-z]/.test(password))
      return { ok: false, error: 'Le mot de passe doit contenir au moins une lettre minuscule.' };
    if (!/[0-9]/.test(password))
      return { ok: false, error: 'Le mot de passe doit contenir au moins un chiffre.' };
    if (!/[^A-Za-z0-9]/.test(password))
      return { ok: false, error: 'Le mot de passe doit contenir au moins un caractère spécial (!@#$%…).' };

    const fullName = `${fn} ${ln}`;

    // NOTE: the server-side trigger ignores 'role' from metadata and always
    // assigns 'student'. Passing it here is only for display purposes.
    // The project is configured with mailer_autoconfirm = true, so signUp()
    // returns a session immediately — no email round-trip, no Resend call.
    const { data, error } = await supabase.auth.signUp({
      email:    em,
      password,
      options: { data: { full_name: fullName, role: 'student' } },
    });

    if (error) {
      if (/user already registered/i.test(error.message))
        return { ok: false, error: 'Cette adresse email est déjà utilisée' };
      if (/email rate limit/i.test(error.message)) {
        return {
          ok: false,
          error: "Trop de tentatives. Patientez quelques minutes et réessayez.",
        };
      }
      return { ok: false, error: error.message };
    }

    if (!data.user) return { ok: false, error: "Erreur lors de l'inscription" };

    // Resolve the freshly-created profile (server trigger inserts it on
    // auth.users insert; retry briefly if it hasn't propagated yet).
    let profile = await fetchProfile(data.user.id);
    if (!profile) {
      await new Promise(r => setTimeout(r, 600));
      profile = await fetchProfile(data.user.id);
    }
    signOutSoon();
      set({ user: null, userId: null, role: null, forcePasswordChange: false });
    return { ok: true, pendingApproval: true };
  },

  // ── Resend confirmation email ─────────────────────────────────────────────
  resendConfirmation: async (email) => {
    const { error } = await supabase.auth.resend({
      type:  'signup',
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  // ── Forgot password — send a recovery email ──────────────────────────────
  // Supabase emails the user a link of the form
  //    http://localhost:5173/#access_token=…&type=recovery
  // detectSessionInUrl parses it; onAuthStateChange fires PASSWORD_RECOVERY,
  // which the reset screen uses to allow updateUser({ password }).
  requestPasswordReset: async (email) => {
    const em = email.trim().toLowerCase();
    if (!em) return { ok: false, error: 'Veuillez saisir votre email' };

    // Same gate as registration — format + disposable-domain blocklist
    const sync = checkEmailSync(em);
    if (!sync.valid) return { ok: false, error: sync.message };

    const redirect = typeof window !== 'undefined'
      ? `${window.location.origin}/reset-password`
      : undefined;

    const { error } = await supabase.auth.resetPasswordForEmail(em, {
      redirectTo: redirect,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  // ── Update password — used by the reset-password screen ──────────────────
  // Must be called inside the recovery session (after the user clicked
  // the link in the email).  Supabase rejects it otherwise.
  updatePassword: async (newPass) => {
    if (newPass.length < 8)
      return { ok: false, error: 'Le mot de passe doit contenir au moins 8 caractères.' };
    if (!/[A-Z]/.test(newPass))
      return { ok: false, error: 'Le mot de passe doit contenir au moins une lettre majuscule.' };
    if (!/[a-z]/.test(newPass))
      return { ok: false, error: 'Le mot de passe doit contenir au moins une lettre minuscule.' };
    if (!/[0-9]/.test(newPass))
      return { ok: false, error: 'Le mot de passe doit contenir au moins un chiffre.' };
    if (!/[^A-Za-z0-9]/.test(newPass))
      return { ok: false, error: 'Le mot de passe doit contenir au moins un caractère spécial.' };

    const { error } = await withTimeout(
      supabase.auth.updateUser({ password: newPass }),
      15000,
      "La mise à jour prend trop de temps. Vérifiez la connexion puis réessayez.",
    );
    if (error) return { ok: false, error: error.message };
    await withTimeout(
      supabase.rpc('complete_forced_password_change'),
      10000,
      "Le mot de passe a été changé, mais la finalisation a pris trop de temps.",
    ).catch(() => null);
    set({ recoveryMode: false, forcePasswordChange: false });   // recovery flow consumed
    return { ok: true };
  },

  // ── Logout ────────────────────────────────────────────────────────────────
  // Optimistic: we wipe local auth + visualiser state IMMEDIATELY so the UI
  // updates the instant the user clicks the button.  The Supabase round-trip
  // (which can take 100-2000ms) runs in the background; even if it fails, the
  // user is already logged out from the app's perspective and the stale token
  // gets cleaned up via onAuthStateChange when it eventually resolves.
  logout: async () => {
    set({ user: null, userId: null, role: null, forcePasswordChange: false });
    useSettingsStore.getState().setCode('');
    useSettingsStore.getState().setOutput([]);
    // Fire and forget — don't block the UI on the network round-trip.
    supabase.auth.signOut().catch(() => { /* token already revoked locally */ });
  },
}));
