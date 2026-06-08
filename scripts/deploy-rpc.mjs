/**
 * Deploys the RPC helpers needed by:
 *   • Admin.tsx    → public.delete_student(uuid)
 *   • Login.tsx    → public.email_is_confirmed(text)
 *
 * Run:  node scripts/deploy-rpc.mjs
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
const PROJECT_REF = env['SUPABASE_PROJECT_REF'] || 'uuhpajzlxmaogjccoxjh';

const SQL = `
-- ════════════════════════════════════════════════════════════════════════════
-- public.delete_student(student_id UUID)
-- Admin-only.  Deletes from auth.users → cascades to profiles (and progress).
-- ════════════════════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.delete_student(student_id UUID)
RETURNS void AS $$
DECLARE
  caller_role TEXT;
  target_role TEXT;
BEGIN
  -- 1. Caller must be authenticated and an admin
  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
  IF caller_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'forbidden: only admin can delete users';
  END IF;

  -- 2. Cannot delete admin accounts (only students)
  SELECT role INTO target_role FROM public.profiles WHERE id = student_id;
  IF target_role IS DISTINCT FROM 'student' THEN
    RAISE EXCEPTION 'forbidden: target is not a student';
  END IF;

  -- 3. Delete the auth.users row → ON DELETE CASCADE removes profile + progress
  DELETE FROM auth.users WHERE id = student_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

REVOKE ALL ON FUNCTION public.delete_student(UUID) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.delete_student(UUID) TO authenticated;

-- ════════════════════════════════════════════════════════════════════════════
-- public.email_is_confirmed(email_to_check TEXT) RETURNS BOOLEAN
-- Public.  Lets the registration form know whether an email is already
-- bound to a CONFIRMED account (so unconfirmed emails can still re-register).
-- Does NOT leak any other user data.
-- ════════════════════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.email_is_confirmed(email_to_check TEXT)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE lower(email) = lower(email_to_check)
      AND email_confirmed_at IS NOT NULL
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth;

REVOKE ALL ON FUNCTION public.email_is_confirmed(TEXT) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.email_is_confirmed(TEXT) TO anon, authenticated;

-- ════════════════════════════════════════════════════════════════════════════
-- public.auto_confirm_signup(user_email TEXT) RETURNS BOOLEAN
-- Bypasses the email-confirmation round-trip.  Sets email_confirmed_at on the
-- matching auth.users row ONLY if it isn't already confirmed.  Safe for anon:
-- the caller still needs the password to actually sign in.
-- ════════════════════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.auto_confirm_signup(user_email TEXT)
RETURNS boolean AS $$
DECLARE
  affected INT;
BEGIN
  UPDATE auth.users
     SET email_confirmed_at = NOW()
   WHERE lower(email) = lower(user_email)
     AND email_confirmed_at IS NULL;
  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

REVOKE ALL ON FUNCTION public.auto_confirm_signup(TEXT) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.auto_confirm_signup(TEXT) TO anon, authenticated;

-- ════════════════════════════════════════════════════════════════════════════
-- public.signup_direct(user_email, user_password, user_full_name)
--
-- Bypasses supabase.auth.signUp() entirely (which insists on contacting the
-- SMTP provider).  Inserts the auth.users row with a bcrypt-hashed password
-- and email_confirmed_at = NOW() in a single transaction.  The existing
-- on_auth_user_created trigger then creates the matching public.profiles row.
--
-- After this RPC returns OK, the client can call signInWithPassword()
-- normally and get a session — no email round-trip.
--
-- Safe for anon:
--   • Caller still needs the password to actually sign in.
--   • Returns the same generic "already registered" error if the email exists,
--     so user enumeration risk is unchanged from native signUp().
-- ════════════════════════════════════════════════════════════════════════════
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.signup_direct(
  user_email     TEXT,
  user_password  TEXT,
  user_full_name TEXT
) RETURNS uuid AS $$
DECLARE
  new_id uuid;
  em     TEXT := lower(trim(user_email));
BEGIN
  IF em IS NULL OR em = '' OR user_password IS NULL OR length(user_password) < 8 THEN
    RAISE EXCEPTION 'invalid signup payload';
  END IF;

  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = em) THEN
    RAISE EXCEPTION 'user already registered' USING ERRCODE = '23505';
  END IF;

  new_id := gen_random_uuid();

  INSERT INTO auth.users (
    id, instance_id, aud, role,
    email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data,
    is_super_admin, is_sso_user, is_anonymous,
    created_at, updated_at
  ) VALUES (
    new_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated',
    em,
    extensions.crypt(user_password, extensions.gen_salt('bf', 10)),
    NOW(),
    jsonb_build_object('provider', 'email', 'providers', ARRAY['email']),
    jsonb_build_object('full_name', user_full_name, 'role', 'student', 'email_verified', true),
    false, false, false,
    NOW(), NOW()
  );

  -- Supabase requires at least one identity row for password sign-in to work.
  -- provider_id MUST equal the user's UUID (text form), NOT the email.
  INSERT INTO auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(), new_id,
    jsonb_build_object(
      'sub',            new_id::text,
      'email',          em,
      'email_verified', true,
      'phone_verified', false
    ),
    'email', new_id::text,
    NOW(), NOW(), NOW()
  );

  RETURN new_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, extensions;

REVOKE ALL ON FUNCTION public.signup_direct(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.signup_direct(TEXT, TEXT, TEXT) TO anon, authenticated;
`;

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + PAT, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: SQL }),
});
const out = await res.json();
if (!res.ok) { console.error('❌ SQL deploy failed:', out); process.exit(1); }
console.log('✅ RPCs deployed');
console.log(JSON.stringify(out));
