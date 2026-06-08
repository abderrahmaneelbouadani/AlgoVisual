/**
 * Replaces the auth.users trigger so a profile row is created ONLY when the
 * user's email is actually confirmed (i.e. they clicked the link in the
 * confirmation email).  Unconfirmed signups stay invisible everywhere — they
 * exist only as a "pending invitation" in auth.users and never show up in
 * the admin panel or the public profiles table.
 *
 * Run:  node scripts/deploy-confirmed-only-trigger.mjs
 */
import { readFileSync } from 'fs';

const env = {};
for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i < 1) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}
const PAT = env['SUPABASE_PAT'];

const SQL = `
-- Replace handle_new_user() so it ONLY creates a profile when the user's
-- email is confirmed.  Triggers on:
--   • INSERT  with NEW.email_confirmed_at NOT NULL  (admin-created users)
--   • UPDATE  setting email_confirmed_at from NULL → not-null (link-click)
-- Plain INSERT with email_confirmed_at NULL (a fresh signup) → no-op.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- 1. If the user is still unconfirmed, do nothing.
  IF NEW.email_confirmed_at IS NULL THEN
    RETURN NEW;
  END IF;

  -- 2. On UPDATE: only fire when email_confirmed_at *just* became non-null.
  --    Without this guard, every later UPDATE on auth.users (password change,
  --    metadata update, etc.) would re-trigger the INSERT.
  IF TG_OP = 'UPDATE' AND OLD.email_confirmed_at IS NOT NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    CASE
      WHEN NEW.email = 'admin@algovisual.app' THEN 'admin'
      ELSE 'student'   -- always 'student' regardless of user-supplied metadata
    END
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

-- Drop the old INSERT-only trigger and install one that fires on both
-- INSERT and UPDATE-of-email_confirmed_at.
DROP TRIGGER IF EXISTS on_auth_user_created   ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;

CREATE TRIGGER on_auth_user_confirmed
  AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
`;

const PROJECT_REF = env['SUPABASE_PROJECT_REF'] || 'uuhpajzlxmaogjccoxjh';
const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + PAT, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: SQL }),
});
const out = await res.json();
if (!res.ok) { console.error('❌ SQL deploy failed:', out); process.exit(1); }
console.log('✅ Trigger replaced — profiles are now only created on email confirmation');
