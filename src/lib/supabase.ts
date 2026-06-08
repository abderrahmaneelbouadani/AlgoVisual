import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!url || !key) {
  console.warn(
    '[AlgoVisual] Supabase env vars are missing.\n' +
    'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.'
  );
}

// ── CAPTURE recovery flag BEFORE Supabase consumes the URL hash ─────────────
// detectSessionInUrl: true parses the hash on createClient() and fires
// PASSWORD_RECOVERY synchronously, often *before* React mounts.  By the time
// our auth listener attaches, the event is already gone and only the resulting
// SIGNED_IN remains.  Read the hash here, at module-load time, and stash the
// answer on a module export the auth store can read later.
function detectRecoveryFlow(): boolean {
  if (typeof window === 'undefined') return false;
  const h = window.location.hash || '';
  const q = window.location.search || '';
  return /[?&#]type=recovery(\b|&|$)/.test(h) || /[?&]type=recovery(\b|&|$)/.test(q);
}

export const arrivedFromRecoveryEmail: boolean = detectRecoveryFlow();

// Also: if we're in recovery flow but on any path other than /reset-password,
// kick the redirect off RIGHT NOW.  This happens before React even mounts, so
// the user never sees a flash of /login or /.
if (arrivedFromRecoveryEmail && typeof window !== 'undefined' &&
    window.location.pathname !== '/reset-password') {
  // Preserve the hash so detectSessionInUrl can still complete the token
  // exchange after navigation.
  const target = '/reset-password' + window.location.search + window.location.hash;
  window.history.replaceState(null, '', target);
}

// ── Per-tab storage isolation ──────────────────────────────────────────────
// Supabase's default storageKey is shared between tabs, so logging in as
// "admin" in one tab silently overwrites a "student" session in another.
//
// We give each tab its own UUID (stored in sessionStorage — tab-scoped,
// survives F5 reloads, dies on tab close) and prefix the auth-storage key
// with it.  Refreshing the same tab keeps the session; opening a fresh tab
// gives a fresh session.  Two tabs can now hold two completely independent
// accounts at the same time.
function getTabStorageKey(): string {
  if (typeof window === 'undefined') return 'sb-server-auth-token';
  let id = window.sessionStorage.getItem('sb-tab-id');
  if (!id) {
    id = (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
    window.sessionStorage.setItem('sb-tab-id', id);
  }
  return `sb-${id}-auth-token`;
}

export const supabase = createClient(url ?? '', key ?? '', {
  auth: {
    // Keep the session alive and refresh tokens automatically.
    autoRefreshToken: true,
    persistSession:   true,

    // Detect the auth code/token that Supabase appends to the URL after the
    // user clicks their email-confirmation link, and exchange it for a session
    // automatically — no extra code needed in the app.
    detectSessionInUrl: true,

    // Use the browser's localStorage so the session survives page reloads.
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,

    // Per-tab key (see helper above) — keeps two tabs independent.
    storageKey: getTabStorageKey(),
  },
});