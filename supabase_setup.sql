-- ============================================================
-- AlgoVisual — run this ONCE in Supabase → SQL Editor
-- ============================================================

-- Clean slate
DROP TABLE IF EXISTS public.progress  CASCADE;
DROP TABLE IF EXISTS public.profiles  CASCADE;
DROP TABLE IF EXISTS public.exercises CASCADE;

-- ── 1. PROFILES ─────────────────────────────────────────────────────────────
CREATE TABLE public.profiles (
  id         UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name  TEXT        NOT NULL DEFAULT '',
  email      TEXT,
  role       TEXT        NOT NULL DEFAULT 'student'
                         CHECK (role IN ('student', 'admin')),
  status     TEXT        NOT NULL DEFAULT 'approved'
                         CHECK (status IN ('pending', 'approved', 'rejected')),
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  temp_password_set_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── 2. PROGRESS ─────────────────────────────────────────────────────────────
-- FK → profiles (not auth.users) so deleting a profile also cascades progress
CREATE TABLE public.progress (
  user_id             UUID        PRIMARY KEY
                                  REFERENCES public.profiles(id) ON DELETE CASCADE,
  completed_lessons   TEXT[]      DEFAULT '{}',
  completed_exercises TEXT[]      DEFAULT '{}',
  scores              JSONB       DEFAULT '{}',
  activity_history    JSONB       DEFAULT '{}',
  mistakes            JSONB       DEFAULT '{}',
  badges              TEXT[]      DEFAULT '{}',
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ── 3. EXERCISES ────────────────────────────────────────────────────────────
CREATE TABLE public.exercises (
  id         TEXT        PRIMARY KEY,
  data       JSONB       NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ════════════════════════════════════════════════════════════════════════════
-- Auto-create profile on sign-up
--
-- Security rules enforced HERE (server-side, SECURITY DEFINER):
--   • admin@algovisual.app  → role = 'admin'
--   • Every other email     → role = 'student'  (metadata is IGNORED for role)
--
-- This prevents any user from passing role:'admin' in signUp() metadata and
-- escalating their privileges.
-- ════════════════════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    CASE
      WHEN NEW.email = 'admin@algovisual.app' THEN 'admin'
      ELSE 'student'   -- always 'student' regardless of user-supplied metadata
    END,
    CASE
      WHEN NEW.email = 'admin@algovisual.app' THEN 'approved'
      ELSE 'pending'   -- new students must be approved by the admin
    END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ════════════════════════════════════════════════════════════════════════════
-- auto_confirm_signup(email)
--
-- Bypasses the email-confirmation step for accounts that were just created
-- via supabase.auth.signUp().  Sets email_confirmed_at on the matching row
-- in auth.users ONLY if it isn't already confirmed.
--
-- Safe to expose to the anon role:
--   • Setting email_confirmed_at on a pending signup doesn't give anyone
--     access — the caller still needs the password to sign in.
--   • Already-confirmed accounts are untouched (the WHERE clause filters
--     them), so this can't be used to "re-confirm" or hijack anything.
-- ════════════════════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.auto_confirm_signup(user_email TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  affected INT;
BEGIN
  UPDATE auth.users
     SET email_confirmed_at = NOW()
   WHERE LOWER(email) = LOWER(user_email)
     AND email_confirmed_at IS NULL;
  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.auto_confirm_signup(TEXT) TO anon, authenticated;

-- email_is_confirmed(email) — used by the register flow to block re-signup
-- attempts on accounts that have already verified their email.
CREATE OR REPLACE FUNCTION public.email_is_confirmed(email_to_check TEXT)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE email = LOWER(email_to_check)
      AND email_confirmed_at IS NOT NULL
  );
$$ LANGUAGE sql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.email_is_confirmed(TEXT) TO anon, authenticated;

-- delete_student(student_id) — admin-only.
-- Deletes the auth.users row, which cascades to profiles and progress.
CREATE OR REPLACE FUNCTION public.delete_student(student_id UUID)
RETURNS void AS $$
DECLARE
  caller_role TEXT;
  target_role TEXT;
BEGIN
  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
  IF caller_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'forbidden: only admin can delete users';
  END IF;

  SELECT role INTO target_role FROM public.profiles WHERE id = student_id;
  IF target_role IS DISTINCT FROM 'student' THEN
    RAISE EXCEPTION 'forbidden: target is not a student';
  END IF;

  DELETE FROM auth.users WHERE id = student_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

REVOKE ALL ON FUNCTION public.delete_student(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_student(UUID) TO authenticated;

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Admin-only: generate a one-time temporary password for a student.
CREATE OR REPLACE FUNCTION public.generate_student_temp_password(student_id UUID)
RETURNS TEXT AS $$
DECLARE
  caller_role TEXT;
  target_role TEXT;
  temp_password TEXT;
BEGIN
  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
  IF caller_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'forbidden: only admin can reset student passwords';
  END IF;

  SELECT role INTO target_role FROM public.profiles WHERE id = student_id;
  IF target_role IS DISTINCT FROM 'student' THEN
    RAISE EXCEPTION 'forbidden: target is not a student';
  END IF;

  temp_password :=
    'Av1!' ||
    translate(substr(encode(extensions.gen_random_bytes(12), 'base64'), 1, 12), '/+=', 'xyz');

  UPDATE auth.users
     SET encrypted_password = extensions.crypt(temp_password, extensions.gen_salt('bf', 10)),
         email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
         updated_at = NOW()
   WHERE id = student_id;

  UPDATE public.profiles
     SET must_change_password = TRUE,
         temp_password_set_at = NOW(),
         status = 'approved'
   WHERE id = student_id;

  RETURN temp_password;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, extensions;

REVOKE ALL ON FUNCTION public.generate_student_temp_password(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_student_temp_password(UUID) TO authenticated;

-- Student-only/self: called after updateUser({ password }) succeeds.
CREATE OR REPLACE FUNCTION public.complete_forced_password_change()
RETURNS void AS $$
BEGIN
  UPDATE public.profiles
     SET must_change_password = FALSE,
         temp_password_set_at = NULL
   WHERE id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.complete_forced_password_change() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_forced_password_change() TO authenticated;

-- ════════════════════════════════════════════════════════════════════════════
-- Row Level Security
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.profiles  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

-- ── profiles ─────────────────────────────────────────────────────────────────

-- Any authenticated user can read profiles (needed for admin dashboard)
CREATE POLICY "profiles: authenticated read all"
  ON public.profiles FOR SELECT TO authenticated USING (true);

-- Admin can delete ONLY student profiles (cannot delete the admin account itself)
CREATE POLICY "profiles: admin delete students"
  ON public.profiles FOR DELETE TO authenticated
  USING (
    role = 'student'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Admin can approve/reject student sign-up requests
CREATE POLICY "profiles: admin update student status"
  ON public.profiles FOR UPDATE TO authenticated
  USING (
    role = 'student'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  )
  WITH CHECK (
    role = 'student'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- ── progress ─────────────────────────────────────────────────────────────────

-- Any authenticated user can read all progress (admin dashboard)
CREATE POLICY "progress: authenticated read all"
  ON public.progress FOR SELECT TO authenticated USING (true);

-- Students can only insert/update their own row
CREATE POLICY "progress: student insert own"
  ON public.progress FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "progress: student update own"
  ON public.progress FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

-- Admin can delete any progress row (when removing a student account)
CREATE POLICY "progress: admin delete any"
  ON public.progress FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ── exercises ────────────────────────────────────────────────────────────────

-- Anyone (even anonymous) can read exercises
CREATE POLICY "exercises: public read"
  ON public.exercises FOR SELECT USING (true);

-- Only the admin can create / update / delete exercises
CREATE POLICY "exercises: admin write"
  ON public.exercises FOR ALL TO authenticated
  USING      (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
