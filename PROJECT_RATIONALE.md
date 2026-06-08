# AlgoVisual — Rationale, Problem Context & Foundations

This document explains **why** the project exists, **what problem** it solves, **who** it is for, and the foundational decisions that shaped it. Use it alongside `PROJECT_CONTEXT.md` (which covers the technical side) when drafting your PPE report.

---

## 1. Educational Context

### 1.1 The Tronc Commun (TC) curriculum
In Morocco, the **Tronc Commun Sciences** is the first year of high school (lycée). Its **Informatique** module introduces students — most of them aged 15-16 — to algorithmic thinking for the very first time. The official curriculum is built around **French pseudocode**, not a real programming language. Students learn keywords such as `Algorithme`, `Variable`, `Si … Alors`, `Pour … Faire`, `TantQue`, `Ecrire`, `Lire`, etc. The intent is to teach **logic and reasoning** before syntax.

### 1.2 How it is currently taught
In practice, lessons happen on a **blackboard** or in a **paper notebook**:
- The teacher writes a pseudocode algorithm.
- Students copy it.
- The class "runs" the algorithm **mentally**, tracing values on a separate variable table by hand.
- Exercises are corrected on paper, often days later.

There is **no execution**. The student never sees the algorithm actually run. A wrong condition, a missing `FinSi`, a confused `ET`/`OU` — all stay invisible until the next graded paper.

---

## 2. The Problems We Identified

These are the concrete pain points that motivated AlgoVisual.

### 2.1 Algorithmic thinking is abstract
For a beginner, *"x prend la valeur de x + 1"* is not obvious. They need to **see** the variable change. Without that feedback loop, students memorise patterns instead of understanding them.

### 2.2 No immediate feedback
A student writes an algorithm on paper and waits days for correction. By then, they have forgotten what they were thinking when they wrote it. Learning is slow and discouraging.

### 2.3 Existing programming tools are not adapted
- **Online code editors** (Replit, CodeSandbox) use real languages (Python, JS, C). The student must translate French pseudocode to English-keyword code in their head — a second cognitive layer that defeats the purpose of pseudocode.
- **Block-based tools** (Scratch, Blockly) use a different paradigm and don't match the TC syntax.
- **Existing French-pseudocode tools** (Algobox, LARP) are desktop-only, dated UIs, no progress tracking, no exercises, no multi-user support, no analytics for the teacher.

There was a clear gap: **a modern, web-based, curriculum-aligned tool for the exact pseudocode the TC student writes in their notebook**.

### 2.4 Teachers have no visibility
A teacher of 35 students has no way to know **which** students struggle with **which** concept. They guess from class averages. Identifying that "5 students don't get loops" requires correcting and cross-referencing dozens of papers manually. In practice, struggling students go unnoticed until the final exam.

### 2.5 Class access needs control
In a school context, the teacher must know who is actually using the platform. If registration is completely open, students can create duplicate accounts, outsiders can enter with an unknown email, and the teacher's analytics become polluted. At the same time, the teacher should never see or manage raw passwords. Account control must therefore happen through **approval and deletion**, not password visibility.

### 2.6 Practice is fragmented
Lessons live in the textbook, exercises live on photocopied sheets, corrections live on the board, scores live in the teacher's notebook. Nothing is connected. A student who wants to revise a specific concept ("conditions imbriquées") has to dig through multiple sources.

### 2.7 Errors are silent
When a student writes `Si A B Alors` (missing operator) or assigns a `Chaîne` to an `Entier`, paper doesn't push back. They learn their mistake only when graded — if at all.

### 2.8 Demotivation
Without visible progress, scores, badges, or peer reference, beginners give up quickly. The subject acquires a reputation of being "hard and boring" that it does not deserve.

---

## 3. Why We Chose to Build AlgoVisual

Our hypothesis is simple:

> If a student could **write**, **see**, and **execute** the same pseudocode they learn in class — *step by step, in their language, with instant feedback* — and if the teacher could **see at a glance who is stuck where**, both learning and teaching would improve significantly.

That is exactly the gap AlgoVisual fills:

| Problem | AlgoVisual response |
|---|---|
| Abstract algorithms | A **visualiseur** that executes pseudocode step by step, highlighting the current line, fading skipped branches, and explaining each step in plain French. |
| No immediate feedback | **Live syntax check** while typing + descriptive error messages with the exact line and a French hint. |
| English tooling mismatch | The compiler accepts **exactly the TC syntax**: `Algorithme`, `Si … Alors`, `TantQue … Faire`, `ET`/`OU`/`Non`, `mod`/`div`/`<-`. No translation layer. |
| Teacher blindness | An **admin dashboard** with per-student analytics: which exercises done, which skipped, points per concept, 30-day activity, list of struggling students. |
| Uncontrolled class access | A **teacher approval workflow**: new accounts stay pending, the admin accepts real students, and refusals delete the account so the email can be reused. |
| Fragmented practice | Lessons + exercises + visualiser + progress are in **one place**, with deep links between them ("Résoudre dans le Visualiseur" → back to mark as done). |
| Silent errors | The compiler detects undeclared variables, type mismatches, missing operators in conditions, unclosed blocks, with case-sensitivity hints. |
| Demotivation | **Difficulty-weighted points** (10/25/50), mastery stars per concept, streaks, badges, and unlockable lessons turn practice into a small, rewarding game. |

---

## 4. Target Users

### 4.1 Primary — the TC student (15-16 years old)
- First contact with algorithmics.
- Reads and writes French only.
- Often uses a shared school computer, sometimes a smartphone at home.
- Variable digital literacy; the UI must be self-explanatory.
- Needs encouragement: visible progress, immediate success, no scary error walls.

### 4.2 Secondary — the teacher (admin)
- Manages 25-40 students per class.
- Limited time to grade and individualise.
- Wants per-student visibility and a quick way to author exercises specific to their course progression.
- Needs to control who joins the class space, without handling or seeing student passwords.
- Cannot install software (school IT restrictions): needs a web app.

### 4.3 Tertiary — the parent / repeating student
- Not a designed-for persona, but anyone with the URL can browse the public **Accueil** page and the lesson catalogue without an account, lowering the barrier to discovery.

---

## 5. Use Cases / Typical Scenarios

1. **A student writes an algorithm in class** on paper, types it into the Visualiseur at home, hits **"Pas à pas"**, and watches each line execute. The narrator bar tells them *"Si : « Note >= 16 » → FAUX ❌ — la branche qui suit est ignorée"*. Now they understand why the wrong branch was running.

2. **A student is stuck on a `TantQue`** that loops forever. The Visualiseur's `MAX_ITERATIONS` guard catches it instantly with a clear error ("Boucle infinie détectée"). They look at the condition, change `ET` to `OU`, and the loop now exits correctly.

3. **A student finishes a QCM exercise**. Their score is stored, displayed in their dashboard, weighted by difficulty (a `difficile` worth 50 pts moves the dial more than a `facile`). A mastery star appears next to the concept once they pass 80%.

4. **A teacher opens the admin dashboard at the end of the week**. They expand the row of *"Hafsa EL AMRANI"*, click the **Exercices** KPI tile, and instantly see which 4 of 41 exercises she hasn't attempted. They click **Points** and see she has 0 pts on every loop exercise — a clear signal she needs help with `Pour` and `TantQue`.

5. **A teacher creates a new exercise** in the admin Exercices tab. They pick the type (QCM, Compléter, Problème, or Trouve le bug), fill in the question, the concept it belongs to, and the difficulty. It appears in every student's catalogue immediately.

6. **A new student signs up**. The account is created but remains in **pending approval**. The teacher sees it under **Demandes d'inscription**, clicks **Accepter**, and only then can the student log in. If the request is wrong or duplicated, the teacher clicks **Refuser**, which deletes the account instead of keeping an unusable user in the database.

---

## 6. Constraints & Trade-offs

### 6.1 Operational constraints
- **No installation:** schools rarely allow installing desktop software → must be a web app.
- **Low budget:** no paid hosting → Supabase free tier + static hosting.
- **Modest hardware:** must run smoothly on a 5-year-old school laptop with a basic browser → light bundle, no heavy 3D, lazy-loaded routes.
- **French-first:** all errors, labels, and content default to French; English is a fallback for completeness.
- **Privacy:** student data (name, email, scores) is stored on Supabase with Row-Level Security; the admin can approve, refuse, or delete accounts but can never read passwords (Supabase handles auth); we never share data with third parties.

### 6.2 Technical trade-offs we made
- **TypeScript instead of plain JS:** more code upfront, but the compiler and the auth/scoring logic catch bugs at build time. Worth it for a project of this size.
- **Custom pseudocode interpreter** instead of compiling to JavaScript and executing real JS: the interpreter is slower but gives us full control over **error messages**, **step-by-step**, and **language semantics** (e.g. `ET` short-circuits the way TC textbooks describe it).
- **Zustand instead of Redux:** Redux's boilerplate isn't justified at this size. Zustand keeps state simple and testable.
- **Supabase instead of a custom backend:** building auth, RLS, real-time, file storage from scratch would have consumed the whole project. Supabase gave us all of that for free; we focused our effort on the pedagogical features that actually differentiate the app.
- **Approval workflow instead of visible passwords:** the teacher's real need is account control, not password access. Showing passwords would be insecure and impossible with proper hashing. Approval/refusal solves the classroom-management problem while preserving authentication security.
- **No native mobile app:** a responsive web app covers 95% of the value at 10% of the cost.

---

## 7. Project Goals (the criteria we use to judge success)

1. **A TC student can write, run, and debug a pseudocode algorithm without leaving the app.**
2. **Every error message is in French, points to the exact line, and offers a hint.**
3. **Step mode visibly shows which lines run and which are skipped, with a plain-French narration of each step.**
4. **A student's progress (lessons, exercises, points, streaks) is automatically tracked and visible to them and to the teacher.**
5. **The teacher can author a new exercise in under 2 minutes.**
6. **The teacher can identify a struggling student in under 30 seconds.**
7. **The teacher can approve or refuse new student registrations without ever seeing a password.**
8. **The app works on a school laptop running Chrome / Edge, including with adblockers and restricted networks.**
9. **The codebase stays maintainable: type-checked, modular, and documented.**

---

## 8. Methodology

The project was developed **iteratively**, in short cycles:

1. **Identify a real pain point** (e.g. "students can't see why a Si branch is ignored").
2. **Design the smallest possible UI change** that addresses it (e.g. fade skipped lines, narrate the condition result).
3. **Implement it inside one file/feature** without touching unrelated code.
4. **Type-check + build + manually test the scenario.**
5. **Get feedback** (from the actual end user) and repeat.

This is reflected in the project's version history: dozens of focused commits, each fixing one issue or adding one small pedagogical improvement, rather than a single big-bang release.

We deliberately rejected complex features that would have added cost without much pedagogical value:
- No collaborative real-time editing (too heavy, not asked for).
- No automated grading of free-form problems (too risky for false negatives).
- No mobile-specific UI rework (responsive web already enough).
- No social features (chat, comments) — keeps the app focused and avoids moderation work.

---

## 9. Foundational Elements (Glossary of basic concepts the report should define)

- **Pseudocode :** description algorithmique en langage quasi-naturel, indépendante d'un langage de programmation réel. Utilisée dans l'enseignement pour se concentrer sur la logique avant la syntaxe.
- **Algorithme :** suite finie d'instructions permettant de résoudre un problème en un nombre fini d'étapes.
- **Variable, Type :** emplacement nommé en mémoire associé à un type (Entier, Réel, Chaîne, Caractère, Booléen).
- **Structures conditionnelles :** `Si…Alors…Sinon…FinSi`, `SinonSi`. Évaluées via opérateurs `<, >, <=, >=, =, <>` et combinées avec `ET`, `OU`, `Non`.
- **Structures itératives :** `Pour…De…A…Faire…FinPour` (boucle bornée), `TantQue…Faire…FinTantQue` (boucle conditionnelle).
- **Entrées / sorties :** `Lire(variable)` pour saisir une valeur, `Ecrire(expression)` pour afficher un résultat.
- **Compilation :** vérification syntaxique du programme avant exécution.
- **Interprétation :** exécution ligne par ligne du programme, sans génération de code machine. AlgoVisual interprète le pseudocode directement.
- **Exécution pas à pas (step-by-step) :** mode où l'interpréteur s'arrête après chaque instruction, permettant à l'élève d'observer l'état des variables, la ligne courante et la prochaine ligne à exécuter.
- **Application web monopage (SPA) :** application chargée en une fois dans le navigateur, qui navigue entre ses écrans sans recharger la page.
- **BaaS (Backend-as-a-Service) :** service en ligne qui fournit la base de données, l'authentification et la sécurité au lieu de les coder soi-même. Supabase joue ce rôle.
- **Row Level Security (RLS) :** mécanisme PostgreSQL qui contrôle ligne par ligne quel utilisateur peut lire ou modifier quelle donnée. Garantit qu'un élève ne peut pas voir les notes d'un autre.
- **SECURITY DEFINER :** fonction PostgreSQL exécutée avec les privilèges de son créateur, utilisée pour des opérations qui doivent contourner RLS de manière contrôlée (ex. suppression d'élève par l'admin).
- **Validation d'inscription :** processus où un nouveau compte élève reste en attente (`pending`) jusqu'à l'acceptation par l'administrateur. Cela évite les comptes non autorisés sans exposer les mots de passe.
- **Suppression en cascade :** suppression d'une ligne principale (`auth.users`) qui entraîne automatiquement la suppression des données liées (`profiles`, `progress`) grâce aux clés étrangères.

---

## 10. Summary in One Paragraph (drop-in intro for the report)

> AlgoVisual est une application web pédagogique conçue pour répondre à un problème concret observé dans les classes de Tronc Commun marocain : l'algorithmique s'enseigne sur papier, sans exécution, sans retour immédiat, et sans visibilité pour le professeur. Les outils existants sont soit dans des langages réels (Python, JavaScript), soit dépassés, soit en anglais — aucun ne parle exactement la langue pseudocodée du programme officiel. AlgoVisual comble ce manque en proposant un **éditeur de pseudocode français**, un **interpréteur pas à pas avec narration en clair**, des **exercices à difficulté pondérée**, un **suivi de progression** pour l'élève, un **workflow d'approbation des inscriptions**, et un **tableau d'analyse** pour l'enseignant — le tout dans un navigateur, sans installation, et accessible à n'importe quel ordinateur scolaire.

---

Use this document together with `PROJECT_CONTEXT.md` for the technical details and the templates / examples of the pseudocode the app supports. Together they should cover every section a PPE report typically asks for: *introduction*, *contexte*, *problématique*, *objectifs*, *cahier des charges*, *choix techniques*, *fonctionnalités*, *architecture*, *conclusion*.
