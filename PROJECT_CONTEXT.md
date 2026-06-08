# AlgoVisual — Project Context for PPE Report

Below is a comprehensive context document describing the project for the PPE report.

---

## 1. Project Identity

- **Name:** AlgoVisual (also stylised "algoVisual")
- **Subtitle:** *L'algorithmique, vu de l'intérieur.* — interactive platform for learning algorithmics in French pseudocode, aligned with the Moroccan **Tronc Commun (TC)** curriculum.
- **Type:** Single-page web application (SPA), responsive (desktop + mobile).
- **Languages supported in UI:** French (primary), English (secondary, via i18next).
- **Target users:** High-school students (TC) and their teacher (admin role).

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Frontend framework | React 18 + TypeScript + Vite |
| Styling | TailwindCSS (custom dark/light theme, accent `#6366F1` indigo) |
| Animations | Framer Motion |
| Icons | lucide-react |
| Routing | react-router-dom v6 |
| State management | Zustand (3 stores: `authStore`, `settingsStore`, `progressStore`) |
| Charts | Recharts v3 |
| i18n | react-i18next (fr/en) |
| Backend-as-a-Service | Supabase (PostgreSQL + Auth + Row-Level Security + SECURITY DEFINER RPCs) |
| Auth | Supabase Auth (email/password, project configured with `mailer_autoconfirm = true`; students still require admin approval before access) |
| Email (optional) | Resend (used only when email confirmation is on) |
| Build / type-check | `npx vite build`, `npx tsc --noEmit` |

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│  Browser  ─  React SPA (Vite)                                │
│  • Zustand stores (auth, settings, progress)                 │
│  • Custom French pseudocode compiler in TypeScript           │
│  • Step-by-step interpreter with onStep callback             │
└────────────────────────┬────────────────────────────────────┘
                         │  supabase-js
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  Supabase                                                    │
│  • auth.users (Supabase-managed)                             │
│  • public.profiles  ← FK to auth.users (trigger-created)     │
│  • public.progress  ← FK to profiles                         │
│  • public.exercises (admin-authored)                         │
│  • Row Level Security (RLS) on every table                   │
│  • SECURITY DEFINER RPCs:                                    │
│      handle_new_user, delete_student,                        │
│      email_is_confirmed, auto_confirm_signup                 │
│  • Admin approval workflow via profiles.status               │
└─────────────────────────────────────────────────────────────┘
```

## 4. Main Features

### 4.1 Public landing page (`/`)
- Hero section + 4 feature cards (Cours, Visualiseur, Exercices, Tableau de bord).
- Accessible without login. Header shows a "Se connecter" CTA.

### 4.2 Authentication (`/login`)
- Combined login + register + forgot-password screen.
- Email validation: synchronous (format + disposable-domain blocklist) **and** asynchronous (MX record check, blocks domains that can't receive mail).
- Strong password rules (5 criteria: length ≥ 8, upper, lower, digit, special) with live strength meter (Très faible → Très fort).
- Server-side trigger ignores user-supplied `role` metadata — every signup is forced to `student`, only `admin@algovisual.app` becomes admin. Prevents privilege escalation.
- New student registrations create a `profiles` row with `status = 'pending'`. The user is immediately signed out and sees a "Compte en attente" screen until an admin approves the account.
- Login blocks non-approved students:
  - `pending` → "Votre compte est en attente d'approbation par l'administrateur."
  - `rejected` legacy rows → refused message; current refusal flow deletes the account instead of keeping this status.
- Public-but-locked header: shows the in-app nav with 🔒 chips, clicking nudges to the form.
- Theme toggle (Sun/Moon) and language switcher (FR/EN) directly on the login page.

### 4.3 Cours (`/cours`) — Lessons
- Catalog of pseudocode lessons (variables, conditions, loops, etc.), each with examples and a list of concepts.
- "Mark lesson as complete" stored in `progress.completed_lessons`.

### 4.4 Visualiseur (`/visualiseur`) — Pseudocode editor + interpreter
- Custom French pseudocode language: `Algorithme`, `Var`, `Const`, `Debut`, `Fin`, `Si…Alors…SinonSi…Sinon…FinSi`, `Pour…De…A…[Pas …]…Faire…FinPour`, `TantQue…Faire…FinTantQue`, `Lire`, `Ecrire`, assignment `<-`, types `Entier`/`Reel`/`Chaine`/`Caractere`/`Booleen`, operators `ET`/`OU`/`Non`, `mod`/`div`/`^`/`racine`/`abs`.
- Two-phase compiler (`src/lib/compiler.ts`, ~1270 lines):
  1. `validateSyntax()` — structural validation with detailed French error messages (line + hint).
  2. `executeAlgorithm()` — tree-walking interpreter with `onStep` callback for step-by-step mode.
- Editor features:
  - Live syntax highlighting via custom `highlight()` overlay.
  - Auto-validation while typing (debounced 400 ms, toggleable "Auto-check").
  - Tab → 4 spaces, Enter → auto-indent.
  - **Undo/Redo** with 100-step history (Ctrl/Cmd+Z, Ctrl+Y, toolbar buttons).
  - Examples dropdown with 10+ example algorithms.
  - New / Open (`.algo` file) / Save / Clear.
- Execution console:
  - Inline input prompt for `Lire(…)` with type-aware validation.
  - Output panel with semantic coloring (===, ✅, ❌, > input echo).
  - "Step mode" with Suivant / Arrêter buttons.
- **Step-by-step pedagogical mode** (the differentiating feature):
  - Active line highlighted in amber.
  - "Skipped" lines (passed over without executing — e.g. a `Si` branch whose condition was false) fade to grey.
  - Output lines produced by the currently-running `Ecrire` are highlighted in yellow + pulse, visually linking code → console.
  - **Execution Narrator**: a plain-French explanation bar above the editor describing each step:
    - Assignments: *"Affecte « 12 » à la variable Note."*
    - Conditions evaluated live: *"Si : « Note >= 16 » → VRAI ✅ — la branche qui suit va s'exécuter."* / *"→ FAUX ❌ — la branche qui suit est ignorée."*
    - Loops: *"Boucle Pour : i = 3 (va de 1 jusqu'à 10)."* with current counter value.
- Compiler error coverage:
  - Undeclared variables (in any expression, with case-sensitivity hints).
  - Type-mismatch on assignment (Entier vs Réel vs Chaîne vs Booléen vs Caractère).
  - Missing operator in conditions (e.g. `Si A B Alors` → clear French error).
  - Unclosed blocks (FinSi / FinPour / FinTantQue missing).
  - Invalid loop syntax.
  - Identifier and algorithm-name validation.

### 4.5 Exercices (`/exercices`) — Practice
- Four exercise types:
  - **QCM** (multiple-choice questions).
  - **Compléter** (fill-in-the-blanks).
  - **Problèmes** (open-ended coding problems, solved in the Visualiseur).
  - **Trouve le bug** (bug-fix challenges).
- Concept accordions group exercises by lesson concept.
- **Difficulty-weighted points system** (`src/utils/scoring.ts`):
  - facile = 10 pts max, moyen = 25 pts max, difficile = 50 pts max.
  - DB stores raw 0-100 score; UI converts to weighted points.
- Visual elements:
  - Mastery stars (★☆☆ / ★★☆ / ★★★) per concept group.
  - Per-exercise badge showing earned/max points (e.g. `40/50 pts`).
  - Prev/Next navigation inside the modal with ←/→ keyboard support.
  - "Marquer comme terminé" shortcut at the bottom of every modal type.
- Round-trip integration: clicking "Résoudre dans le Visualiseur" on a problem stashes the exercise id in sessionStorage; a banner in the Visualiseur lets the student return and mark it done.
- Locked exercises until the prerequisite lesson is opened.

### 4.6 Tableau de bord (`/dashboard`) — Student progress
- Personal KPIs: lessons done, exercises done, points earned, current streak (consecutive activity days).
- Charts (Recharts): score distribution, performance by type, progress by concept, 30-day activity.

### 4.7 Admin (`/admin`) — Teacher interface
- **Three top-level tabs:**
  1. **Vue d'ensemble** — class-wide overview component (`AdminOverview`).
  2. **Élèves** — pending sign-up requests + approved student list, each approved row is an expandable per-student analytics drawer (`StudentDetail`).
  3. **Exercices** — CRUD interface for authoring all 4 exercise types, stored in `public.exercises`.
- **Student approval workflow:**
  - Pending students appear under **Demandes d'inscription**.
  - **Accepter** updates `profiles.status` to `approved`.
  - **Refuser** calls `delete_student(uuid)`, deleting the Supabase Auth user; `profiles` and `progress` are removed by cascade. This frees the email address for future registration.
- **Per-student analytics drawer** (`StudentDetail`):
  - 4 KPI tiles: Exercices done / Points / Cours (lessons completed) / Série (streak in days).
  - **Clickable KPI drill-downs:** clicking the Exercices tile opens a side-by-side "Terminés / Non terminés" list with each exercise's title, score, and difficulty. Clicking Points opens a per-exercise points breakdown sorted by points earned (e.g. "Somme — facile — 100% — 10/10 pts").
  - List of all lessons with check/circle indicator.
  - 4 charts: score distribution, performance by type, progress by concept, 30-day activity.
- Student deletion via SECURITY DEFINER RPC `delete_student(uuid)` — deletes `auth.users`, then cascades through `profiles → progress`.
- Admin can never be deleted, even by themselves.

### 4.8 Settings (`/settings`)
- Theme (light/dark), language (FR/EN), data reset.

## 5. Database Schema (Supabase, file `supabase_setup.sql`)

```sql
-- profiles  (FK → auth.users)
id UUID PK,
full_name TEXT,
email TEXT,
role TEXT CHECK IN ('student','admin'),
status TEXT CHECK IN ('pending','approved','rejected'),
created_at

-- progress  (FK → profiles)
user_id UUID PK,
completed_lessons TEXT[], completed_exercises TEXT[],
scores JSONB, activity_history JSONB, mistakes JSONB, badges TEXT[],
updated_at

-- exercises
id TEXT PK, data JSONB, updated_at
```

**Server-side trigger** `handle_new_user()` on `auth.users` insert:
- creates the matching profile,
- forces `role='student'` unless `email='admin@algovisual.app'`,
- sets admin status to `approved`,
- sets new student status to `pending`.

**RPCs (SECURITY DEFINER):**
- `delete_student(uuid)` — admin-only, deletes the Auth row and cascades deletion.
- `email_is_confirmed(text)` — used by the register flow.
- `auto_confirm_signup(text)` — bypasses email confirmation server-side (project is configured with `mailer_autoconfirm = true`, so signup returns a session immediately).

**Approval migration:** `supabase_approval_migration.sql` is the non-destructive migration for existing databases. It:
- adds `profiles.status`,
- replaces `handle_new_user()` with the pending-approval logic,
- installs/replaces `delete_student(uuid)`,
- cleans old orphaned or rejected `auth.users` rows so refused emails can be reused.

**RLS policies** ensure:
- Students can only read/write their own progress.
- Admin can read everything, approve/refuse sign-ups, and delete any student.
- Exercises are publicly readable, admin-only writable.

## 6. State Management (Zustand)

- **`authStore`** — `user`, `userId`, `role`, `initialized`, methods `init`, `login`, `register`, `logout`, `resendConfirmation`, `requestPasswordReset`. Init subscribes to Supabase `onAuthStateChange` for session restoration. It also enforces account approval by signing out non-approved students.
- **`settingsStore`** — `theme`, `language`, `code` (last code typed in Visualiseur), `output`, `autoCompil`. Persisted to localStorage.
- **`progressStore`** — `completedLessons`, `completedExercises`, `scores`, `activityHistory`, `mistakes`, `badges`. Loaded from Supabase on login; writes back via debounced updates.

## 7. Session Isolation (Multi-tab safety)
- Each browser tab gets a per-tab `storageKey` (sessionStorage UUID), passed to `createClient(...)`. This avoids the bug where opening admin and student tabs on the same machine clobbers each other's sessions.

## 8. Key Engineering Decisions / Patterns

- **Defense-in-depth security:** client-side validation + RLS + SECURITY DEFINER trigger that ignores client-supplied role metadata + admin-controlled account approval.
- **No password visibility for admins:** passwords are handled only by Supabase Auth. Admins can approve/refuse/delete accounts, but never read user passwords.
- **Refusal means deletion:** the UI treats "Refuser" as a hard account removal through `delete_student`, not as a hidden rejected account, so the email is released for future sign-up.
- **Pure functional helpers:** scoring (`scoreToPoints`, `totalEarnedPoints`), narration (`describeStep`), block-end detection in the compiler are all pure functions for easy testability.
- **`onStep(lineIdx, vars, types)` callback** decouples the interpreter from the UI: the same `executeAlgorithm` powers both "Run" and "Step" modes, only the callback changes.
- **Optimistic logout:** state is cleared synchronously; Supabase round-trip runs in the background so the user lands on `/login` instantly.
- **Highlight-layer mirror:** the editor's amber/grey overlay renders one `<div>` per code line using the same line-height and padding as the textarea, so highlight bands align pixel-perfectly without `top: calc(...)` arithmetic.

## 9. Pseudocode Compiler — Internals (key talking points for the report)

- **Two-pass validation:**
  - Pass 1: structural (Algorithme header, Var/Const blocks, Debut/Fin presence).
  - Pass 2: per-statement validation (declared variables, balanced blocks, condition shape, type coherence on assignment).
- **Expression evaluation (`evalExpr`):** stashes string literals, substitutes variable values, translates French keywords (`et`/`ou`/`non`/`mod`/`div`/`<>`/`=`) to JavaScript, then `eval()` — wrapped in try/catch with French error mapping.
- **Block execution model:** recursive `execLines(lines, start, end, vars, types, …)`. `Si` parses its branches via `parseBranches`, executes the first matching one, then jumps to `FinSi`.
- **Infinite-loop guard:** `MAX_ITERATIONS = 100_000`.
- **Type system:**
  - 5 types with French labels: Entier, Réel, Chaîne, Caractère, Booléen.
  - `parseValue(raw, expectedType)` does type-aware parsing for `Lire(…)`.
  - `validateAssignment(value, declaredType, varName, lineNo)` enforces type compatibility on every `<-`.

## 10. Testing / Quality
- TypeScript strict mode (`tsc --noEmit` clean).
- Vite production build clean.
- 10+ pre-built example algorithms shipped with the Visualiseur (Somme, Parité, Maximum, Mention, Table de multiplication, Factorielle, Moyenne, Fibonacci, PGCD, …).

## 11. Themes / Branding
- Accent color: indigo `#6366F1` (hover `#5558E3`, light `#818CF8`).
- Dark surfaces: `#0c0e14` (page), `#131620` (panels), `#1A1D2E` (hover).
- Light surfaces: `#f9fafb` (page), `#ffffff` (panels), `#f3f4f6` (hover).
- Difficulty palette: facile = `#34D399`, moyen = `#FBBF24`, difficile = `#F87171`.
- Logo: `<>` icon (Code2) in a rounded indigo square + "AlgoVisual" wordmark + "TC" pill.

## 12. Deployment / Scripts
- `setup-supabase.mjs` — initial DB bootstrap.
- `scripts/deploy-rpc.mjs` — deploys the SECURITY DEFINER RPCs to Supabase via the Management API.
- `scripts/cleanup-unconfirmed.mjs` — retroactively confirms legacy unconfirmed signups.
- `scripts/disable-email-confirm.mjs` — toggles `mailer_autoconfirm = true` via Supabase Management API (the fix that made signup work without Resend).
- `supabase_approval_migration.sql` — non-destructive migration for existing databases; adds the approval workflow and cleans old rejected/orphaned Auth users.

## 13. Pedagogical Value (highlight points for the report)
1. **French pseudocode-first:** matches exactly what teachers write on the blackboard, removing the cognitive load of translating to "real" code.
2. **Step mode with live narration:** every line is explained in plain French, conditions are evaluated live ("→ VRAI ✅" / "→ FAUX ❌"), and skipped branches fade — students *see* the algorithm's flow rather than guess at it.
3. **Difficulty-weighted points:** rewards effort proportional to challenge, encouraging students to attempt harder exercises.
4. **Round-trip exercise ↔ visualiseur:** students can write, debug, and verify their solution in the same environment they learn in.
5. **Admin analytics:** lets the teacher identify struggling students per concept and intervene early.
6. **Controlled classroom access:** the teacher decides which registered students enter the platform, avoiding accidental/unauthorised class accounts while keeping password handling secure.

---

Use this context together with the PPE report guide when drafting the final report.
