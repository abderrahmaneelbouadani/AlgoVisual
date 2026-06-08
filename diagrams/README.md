# Diagrammes UML — AlgoVisual

Ce dossier contient les diagrammes UML du projet au format **PlantUML** (`.puml`).
Ils sont éditables avec n'importe quel éditeur de texte et peuvent être rendus
en PNG / SVG / PDF, ou importés dans **Astah UML**.

## Fichiers

| Fichier | Type | Contenu |
|---|---|---|
| `use-case-diagram.puml` | Cas d'utilisation | 3 acteurs (Visiteur, Élève, Admin) et toutes les fonctionnalités |
| `class-diagram.puml` | Classes | Domaine (Profile, Progress, Exercise…), Compiler, Stores Zustand, pages UI, Supabase |
| `sequence-login.puml` | Séquence | Flux de connexion (Login + auto-confirm + chargement profil) |
| `sequence-step-execution.puml` | Séquence | Exécution pas à pas dans le Visualiseur (onStep, narration, Ecrire, Lire) |
| `sequence-submit-exercise.puml` | Séquence | Soumission d'un QCM : mise à jour du score et persistance |
| `sequence-admin-view-student.puml` | Séquence | L'enseignant consulte la fiche d'un élève + drill-down KPI |

## Comment les ouvrir dans Astah UML

### Méthode 1 — Import direct (recommandé)

Astah Professional / Astah UML supporte l'import PlantUML via un plug-in.

1. **Installer le plug-in PlantUML pour Astah**
   - Téléchargez-le depuis : https://astah.net/product-plugins/plantuml-plugin
   - Dans Astah, faites `Tools → Plug-in List` et installez le fichier `.jar`.

2. **Importer un diagramme**
   - `Tools → PlantUML → Import` → sélectionnez le fichier `.puml`.
   - Astah crée un nouveau diagramme éditable que vous pouvez modifier
     graphiquement et exporter au format `.asta`.

### Méthode 2 — Rendre en image et insérer

Si vous ne voulez pas installer le plug-in, vous pouvez simplement obtenir
une image et l'insérer dans votre rapport :

- **En ligne** : copier-coller le contenu du `.puml` sur
  https://www.plantuml.com/plantuml/uml/ → image PNG/SVG à télécharger.
- **Localement** : installez le jar `plantuml.jar` (https://plantuml.com/download)
  puis exécutez :
  ```
  java -jar plantuml.jar diagrams/*.puml
  ```
  Les PNG sont générés à côté de chaque `.puml`.
- **VSCode** : extension *PlantUML* (jebbs) → prévisualisation et export.

### Méthode 3 — Refaire dans Astah à la main

Les fichiers `.puml` servent dans ce cas de **plan de référence** : ouvrez-les
dans un éditeur de texte, c'est lisible comme du langage naturel, et reproduisez
les classes / cas d'utilisation / interactions dans Astah à partir de cette
description.

## Astuce pour le rapport PPE

Pour le rendu final, exportez chaque diagramme en **PNG** ou **SVG** depuis Astah
(ou via plantuml.com) puis insérez-les dans le rapport Word / LaTeX.
La syntaxe PlantUML peut aussi être collée directement comme annexe technique.
