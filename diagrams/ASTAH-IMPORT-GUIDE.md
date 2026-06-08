# How to produce the `.asta` files in **Astah Evaluation**

Astah's `.asta` / `.jude` files are zipped, version-specific binary files that
have to be saved from **inside Astah itself** — they can't be written by an
external tool. But Astah Evaluation already has every importer you need.

You have **two paths**. Pick whichever is fastest for you.

---

## Path A — Class diagram via **XMI** (no plug-in, 30 seconds)

The XMI 2.1 file I generated is the **standard UML interchange format** that
Astah Pro / Evaluation reads natively.

1. Open Astah Evaluation.
2. Menu **`Tool` → `Import/Export` → `Import XMI…`**
3. Pick `diagrams/class-diagram.xmi`.
4. Astah opens a new project containing all the packages, classes,
   attributes, operations, generalisations and dependencies described in the
   XMI file.
5. Switch to the **Class Diagram** in the project tree, optionally
   auto-layout: **`Diagram` → `Auto Layout`**.
6. **`File` → `Save As…`** → in the *Files of type* dropdown choose
   **Project Files (.asta, .jude)** → name it
   `AlgoVisual-ClassDiagram.asta` → Save.

You now have a native `.asta` file you can keep editing and embed in your
report.

---

## Path B — All three diagrams via the **PlantUML plug-in** (recommended)

Astah Evaluation supports the PlantUML plug-in. It's free, official, and gives
you `.asta` files for the use-case and the four sequence diagrams too — XMI
import is shaky on those.

### 1. Install the plug-in (one-time, ~2 minutes)

- Download the latest plug-in from
  <https://astah.net/product-plugins/plantuml-plugin>.
- In Astah: **`Tool` → `Plug-in List` → `Install Plug-in`** → select the
  downloaded `.jar` file → restart Astah.

### 2. Import a diagram

- **`Tool` → `PlantUML` → `Import PlantUML`**
- Pick any `.puml` from `diagrams/`:
  - `use-case-diagram.puml`
  - `class-diagram.puml`
  - `sequence-login.puml`
  - `sequence-step-execution.puml`
  - `sequence-submit-exercise.puml`
  - `sequence-admin-view-student.puml`
- Astah converts the source into a native, editable diagram.

### 3. Save as `.asta`

- **`File` → `Save As…`** → *Files of type* = **Project Files (.asta, .jude)**
  → name it (for example `AlgoVisual-UseCase.asta`) → **Save**.

Repeat for each `.puml`. Or — cleaner for your rapport — create **one** Astah
project and **import each `.puml` into it** so you end up with a single
`AlgoVisual.asta` file that contains **all six diagrams** in the project tree.

---

## Quick reference

| File | Diagram type | Best import path |
|---|---|---|
| `class-diagram.xmi`  | Class           | XMI (Path A) |
| `class-diagram.puml` | Class           | PlantUML (Path B) — has the same content as the XMI, pick whichever |
| `use-case-diagram.puml` | Use case      | PlantUML (Path B) |
| `sequence-login.puml`         | Sequence | PlantUML (Path B) |
| `sequence-step-execution.puml`| Sequence | PlantUML (Path B) |
| `sequence-submit-exercise.puml`| Sequence| PlantUML (Path B) |
| `sequence-admin-view-student.puml`| Sequence | PlantUML (Path B) |

---

## Tip — bundle everything in a single `.asta` project

For the rapport, the cleanest deliverable is **one** `.asta` file containing
all diagrams. Workflow:

1. Open a fresh Astah project.
2. Use **Path B** to import each `.puml` one after another — each lands as a
   new diagram in the same project.
3. Optionally rename the diagrams in the project tree:
   - `Diagramme de cas d'utilisation`
   - `Diagramme de classes`
   - `Séquence — Connexion`
   - `Séquence — Pas à pas`
   - `Séquence — Soumission QCM`
   - `Séquence — Admin consulte élève`
4. **`File` → `Save As…`** → `AlgoVisual.asta`.

That single file is exactly what your screenshot's *Project Files (.asta, .jude)*
save dialog produces — and it's the deliverable your evaluator can open
directly.
