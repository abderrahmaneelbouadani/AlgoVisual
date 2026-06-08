# AlgoVisual

> Interactive web platform for learning algorithmics in French pseudocode (Module 3 — Algorithmique, IO 2005 syllabus / Tronc Commun).

Live pseudocode interpreter with step-by-step variable visualisation, four exercise types, full student/admin authentication, and an analytics dashboard for teachers.

---

##  Features

### For students
- **Interactive Visualiseur** — write pseudocode, see live syntax validation, execute step-by-step with variable inspection
- **23 structured lessons** — Variables, Lire/Écrire, Si/Sinon, Pour, TantQue, etc.
- **4 types of exercises** — QCM, Compléter le code, Problèmes à résoudre, *« Trouve le bug »*
  - Auto-graded; difficulty-sorted within each concept
  - Per-exercise modal opens on click; swipe-down-to-dismiss on mobile
- **Resume / Recommended strip** — picks up where the student left off
- **Progress tracking** — scores, badges, daily activity streak
- **Forgot-password flow** — email reset link, dedicated reset page
- **Real-time email validation** — format check + DNS MX lookup + disposable-domain blocklist

### For admins / teachers
- **Vue d'ensemble dashboard** — KPI cards, score distribution histogram, 30-day activity line chart
- **Student approval workflow** — new sign-ups stay pending until an admin accepts them
- **Student management** — view per-student progress, accept/refuse sign-ups, delete account (with cascade)
- **Exercise CRUD** — add / edit / delete exercises in any of the 4 types, JSON import support, grouped by concept like the student view

---

## Tech stack

| Layer | Tools |
|---|---|
| **Front-end** | React 18, TypeScript, Vite, TailwindCSS |
| **State** | Zustand |
| **Routing** | React Router v6 |
| **Animations** | Framer Motion |
| **Charts** | Recharts |
| **Icons** | Lucide React |
| **i18n** | react-i18next (FR / EN / AR scaffolding) |
| **Back-end** | Supabase (PostgreSQL + Auth + Row-Level Security) |
| **SMTP (optional)** | Resend (for password-reset emails) |
| **Compiler** | Custom French-pseudocode interpreter in TypeScript (`src/lib/compiler.ts`) — runs entirely client-side |

Sensitive operations (approve/refuse students, delete student, check email uniqueness) are guarded by Postgres `SECURITY DEFINER` functions so the service-role key stays out of the browser.

---

##  Quick start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure `.env`
Copy the placeholders and fill them in:
```env
# Supabase — public keys, safe to bundle
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...

# Server-side only (no VITE_ prefix → never bundled)
SUPABASE_SERVICE_KEY=eyJ...     # service-role key, used by setup scripts
SUPABASE_PAT=sbp_...            # personal access token, for one-shot config
SUPABASE_PROJECT_REF=<slug>     # the slug in your Supabase URL

# Admin shorthand (UI display only)
VITE_ADMIN_USER=admin
ADMIN_PASS=<choose a strong password>

# Optional — Resend SMTP for password-reset emails
RESEND_API_KEY=re_...
```

### 3. One-shot Supabase setup (run each script once)
```bash
node setup-supabase.mjs                          # creates the admin account
node scripts/deploy-rpc.mjs                      # installs delete_student + email_is_confirmed RPCs
node configure-resend-smtp.mjs                   # (optional) wires Resend into Supabase Auth
```

Then paste and run `supabase_setup.sql` in the Supabase SQL editor for a fresh project.

For an existing database, run this non-destructive migration instead:

```sql
-- Supabase SQL Editor
-- Paste the contents of supabase_approval_migration.sql and run it.
```

This migration adds the `profiles.status` workflow:

| Status | Meaning |
|---|---|
| `pending` | New student account waiting for admin approval |
| `approved` | Student can log in and use the app |
| `rejected` | Legacy status; refused accounts are now deleted from Auth |

### 4. Run dev server
```bash
npm run dev
```
Open http://localhost:5173 (the `predev` hook auto-kills any stale process on port 5173).

### 5. Build for production
```bash
npm run build      # output: dist/
npm run preview    # serve the build locally
```

---

##  Project structure
```
.
├── public/
│   └── favicon.svg                       # </> code-bracket logo on the brand purple
├── src/
│   ├── components/
│   │   ├── admin/AdminOverview.tsx        # KPI cards + 2 charts
│   │   ├── exercices/                     # ConceptAccordion, ExerciseModal, ExerciseRow, ResumeStrip
│   │   ├── layout/Header.tsx
│   │   ├── ui/                            # Button, Card, CodeBlock, ConfirmDialog…
│   ├── data/
│   │   ├── curriculum.ts                  # 23 lessons
│   │   ├── exercises.ts                   # ~25 seed exercises (mcq / fill-blanks / problem / bug-fix)
│   │   └── types.ts
│   ├── i18n/                              # fr.json (default) + en.json + ar.json scaffold
│   ├── lib/
│   │   ├── compiler.ts                    # pseudocode lexer + parser + interpreter
│   │   ├── language.ts                    # syntax highlighter
│   │   ├── contentStore.ts                # static + Supabase-backed exercise/lesson merge
│   │   └── supabase.ts
│   ├── pages/                             # Home, Cours, Visualiseur, Exercices, Dashboard, Admin, Login, ResetPassword
│   ├── store/                             # Zustand: auth, settings, progress
│   ├── utils/emailValidation.ts           # MX-record + disposable check
│   └── index.css
├── scripts/
│   ├── clear-port.cjs                     # invoked by `npm run predev`
│   ├── delete-non-admin-users.mjs         # wipe DB except admin
│   ├── deploy-rpc.mjs
│   └── deploy-confirmed-only-trigger.mjs # legacy email-confirmation trigger, not used by approval flow
├── setup-supabase.mjs
├── configure-resend-smtp.mjs
├── supabase_setup.sql                     # one-shot schema (paste into Supabase SQL editor on a new project)
├── supabase_approval_migration.sql        # non-destructive migration for existing projects
├── EXERCICES.md   SYNTAXE.md              # reference docs
├── tailwind.config.js   vite.config.ts   tsconfig.json
└── package.json
```

---

## Admin approval workflow

Student accounts are not usable immediately after sign-up.

1. A student creates an account from the login page.
2. Supabase Auth creates the user, and the database trigger creates a `profiles` row with `status = 'pending'`.
3. The student is signed out and sees a "Compte en attente" message.
4. The admin opens **Administration → Élèves**.
5. Pending accounts appear under **Demandes d'inscription**.
6. **Accepter** changes the profile status to `approved`.
7. **Refuser** calls `delete_student`, which removes the account from `auth.users`; `profiles` and `progress` are removed by cascade.

Because refused accounts are deleted from `auth.users`, the same email address can be used again for a later sign-up.

If an email still says "Cette adresse email est déjà utilisée" after an old refusal, rerun `supabase_approval_migration.sql`. It cleans up legacy rejected/orphaned Auth users.

---

## Pseudocode syntax (recap)

```
Algorithme NomAlgorithme;
Var
    A, B, S : Entier;
    Note    : Reel;
Debut
    Lire(A);
    Lire(B);
    Si A > B Alors
        S <- A + B;
    Sinon
        S <- A - B;
    FinSi
    Pour i de 1 a 10 Faire
        Ecrire(i);
    FinPour
    TantQue B > 0 Faire
        B <- B - 1;
    FinTantQue
    Ecrire("Résultat = ", S);
Fin
```

**Types** : `Entier`, `Reel`, `Chaine`, `Caractere`, `Booleen`
**Operators** : `<-` (affectation), `+ - * / Mod Div`, `< > <= >= = <>`, `Et / Ou / Non`
See `SYNTAXE.md` and the in-app **Cours** for the full reference.

---

## Theming

The whole app uses a single accent colour (`#6366F1` indigo). To re-skin:

1. Open VS Code → **`Ctrl+Shift+H`** (project-wide find/replace)
2. Replace these 4 hex codes with your new palette:
   - `#6366F1` → main accent
   - `#818CF8` → lighter shade (~indigo-400)
   - `#5558E3` → hover shade
   - `#5254cc` → darker hover
3. Save all → hard-refresh

Use [uicolors.app/create](https://uicolors.app/create) to generate a matching set.

---

## How scoring works

Each exercise is graded `0–100`, **best score is kept** (re-attempts only upgrade):

| Type | Calculation |
|---|---|
| **QCM** | Correct → 100 ・ Wrong → 40 |
| **Compléter** | All blanks correct → 100 |
| **Problème** | "Marqué comme terminé" → 100 ・ "Résolu dans le Visualiseur" → 50 |
| **Trouve le bug** | Base 100 − 20 per hint − 30 if solution peeked first (floor 40) |

Aggregate stats (admin dashboard) derive from these per-exercise numbers.

---

## Testing locally

The app needs to be reachable from the browser. If you want to test on another device/from a friend's machine without deploying, use a tunnel:

```bash
npx localtunnel --port 5173             # zero-install, no account
# OR
ngrok http 5173                          # needs free signup, more reliable
```

Add the tunnel host to `vite.config.ts > server.allowedHosts` if Vite rejects it.

---

## License

Educational project — free for non-commercial use.

---

*Built with ❤️ for Tronc Commun students learning algorithmics.*
