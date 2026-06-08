-- ============================================================
-- AlgoVisual — migration non destructive pour validation admin
-- ============================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'approved'
  CHECK (status IN ('pending', 'approved', 'rejected'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS temp_password_set_at TIMESTAMPTZ;

UPDATE public.profiles
   SET status = 'approved'
 WHERE status IS NULL;

-- Nettoie les anciens comptes Auth restés sans profil après une suppression incomplète.
-- Dans cette application, chaque auth.users doit avoir un public.profiles correspondant.
DELETE FROM auth.users u
 WHERE LOWER(u.email) <> 'admin@algovisual.app'
   AND NOT EXISTS (
     SELECT 1 FROM public.profiles p
     WHERE p.id = u.id
   );

-- Nettoie aussi les anciens comptes refusés avant que le bouton "Refuser"
-- ne supprime réellement auth.users.
DELETE FROM auth.users u
 USING public.profiles p
 WHERE p.id = u.id
   AND p.role = 'student'
   AND p.status = 'rejected';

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
      ELSE 'student'
    END,
    CASE
      WHEN NEW.email = 'admin@algovisual.app' THEN 'approved'
      ELSE 'pending'
    END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP POLICY IF EXISTS "profiles: admin update student status" ON public.profiles;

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

-- Supprime vraiment le compte d'authentification.
-- La suppression de auth.users déclenche ensuite le CASCADE vers profiles/progress.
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

-- Admin-only: generate a one-time temporary password for an approved student.
-- The temporary password is returned once to the admin, and the student must
-- choose a new password immediately after logging in.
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
