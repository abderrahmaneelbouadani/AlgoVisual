import { Exercise, AlgorithmExample } from './types';

export const exercises: Exercise[] = [
  // ── QCM ──────────────────────────────────────────────────────────────────────
  {
    id: 'ex-types',
    title: 'Types de données',
    type: 'mcq',
    difficulty: 'facile',
    concept: 'variables-types',
    tags: ['Variable', 'Type'],
    question: "Quel est le type adapté pour stocker la note 14.5 ?",
    options: ['Entier', 'Reel', 'Chaine', 'Booleen'],
    correctAnswer: 1,
    explanation: "Reel car 14.5 est un nombre décimal (non entier).",
    estimatedMinutes: 2
  },
  {
    id: 'ex-naming',
    title: 'Nommer une variable',
    type: 'mcq',
    difficulty: 'facile',
    concept: 'variables-types',
    tags: ['Variable', 'Nom'],
    question: "Lequel de ces noms de variable est valide en algorithmique ?",
    options: ['123toto', 'toto123', 'mon age', 'monAge'],
    correctAnswer: 1,
    explanation: "Un identificateur doit commencer par une lettre et ne pas contenir d'espaces.",
    estimatedMinutes: 2
  },

  // ── Compléter le code (fill-blanks) ─────────────────────────────────────────
  {
    id: 'fill-celsius',
    title: 'Compléter : Celsius → Fahrenheit',
    type: 'fill-blanks',
    difficulty: 'facile',
    concept: 'structure-sequentielle',
    tags: ['Séquentielle', 'Formule'],
    question: "Complétez la formule de conversion Celsius → Fahrenheit. La formule est : F = C × 1.8 + 32",
    template: `Algorithme CelsiusFahrenheit;
Var
    C, F : Reel;
Debut
    Ecrire("Temperature en Celsius : ");
    Lire(C);
    F <- [1] * 1.8 + 32;
    Ecrire(C, " C = ", F, " F");
Fin`,
    blanks: [{ id: '1', answer: 'C' }],
    explanation: "F <- C * 1.8 + 32 applique la formule de conversion.",
    estimatedMinutes: 3
  },
  {
    id: 'fill-parite',
    title: 'Compléter : Pair ou Impair',
    type: 'fill-blanks',
    difficulty: 'facile',
    concept: 'structure-selective',
    tags: ['Sélective', 'Condition'],
    question: "Complétez la condition pour tester si un nombre est pair (divisible par 2 sans reste).",
    template: `Algorithme Parite;
Var
    N : Entier;
Debut
    Ecrire("Entrez un nombre : ");
    Lire(N);
    Si N mod 2 [1] 0 Alors
        Ecrire("Pair");
    Sinon
        Ecrire("Impair");
    FinSi
Fin`,
    blanks: [{ id: '1', answer: '=' }],
    explanation: "N mod 2 = 0 est vrai quand N est divisible par 2, donc pair.",
    estimatedMinutes: 3
  },
  {
    id: 'fill-echange',
    title: 'Compléter : Échange de variables',
    type: 'fill-blanks',
    difficulty: 'moyen',
    concept: 'lire-ecrire-affecter',
    tags: ['Affectation', 'Variable temporaire'],
    question: "Complétez les trois affectations pour échanger les valeurs de A et B en utilisant Temp.",
    template: `Algorithme EchangeVariables;
Var
    A, B, Temp : Entier;
Debut
    Lire(A);
    Lire(B);
    Temp <- [1];
    A    <- [2];
    B    <- [3];
    Ecrire("A=", A, " B=", B);
Fin`,
    blanks: [
      { id: '1', answer: 'A' },
      { id: '2', answer: 'B' },
      { id: '3', answer: 'Temp' },
    ],
    explanation: "On sauvegarde A dans Temp, met B dans A, puis Temp (l'ancienne valeur de A) dans B.",
    estimatedMinutes: 5
  },

  // ── Problèmes séquentiels ────────────────────────────────────────────────────
  {
    id: 'prob-carre-surface',
    title: 'Carré – Surface',
    type: 'problem',
    difficulty: 'facile',
    concept: 'structure-sequentielle',
    tags: ['Séquentielle', 'Arithmétique'],
    question: "Calculer la surface d'un carré à partir de la longueur de son côté.",
    objective: "Si l'utilisateur entre 5, le programme affiche Surface = 25.",
    constraints: [
      "Déclarer Cote et Surface de type Reel",
      "Calculer  Surface <- Cote * Cote",
      "Afficher le résultat avec Ecrire"
    ],
    starterCode: `Algorithme SurfaceCarre;
Var
    Cote, Surface : Reel;
Debut
    Ecrire("Longueur du cote : ");
    Lire(Cote);
    Surface <- ???;
    Ecrire("Surface = ", Surface);
Fin`,
    solution: `Algorithme SurfaceCarre;
Var
    Cote, Surface : Reel;
Debut
    Ecrire("Longueur du cote : ");
    Lire(Cote);
    Surface <- Cote * Cote;
    Ecrire("Surface = ", Surface);
Fin`,
    estimatedMinutes: 5
  },
  {
    id: 'prob-rectangle-perimetre',
    title: 'Rectangle – Périmètre',
    type: 'problem',
    difficulty: 'facile',
    concept: 'structure-sequentielle',
    tags: ['Séquentielle', 'Arithmétique'],
    question: "Calculer le périmètre d'un rectangle à partir de sa longueur et sa largeur.",
    objective: "P = 2 × (Longueur + Largeur). Pour L=6 et l=4, afficher P = 20.",
    constraints: [
      "Déclarer Longueur, Largeur, Perimetre de type Reel",
      "Appliquer  Perimetre <- 2 * (Longueur + Largeur)",
      "Afficher le périmètre"
    ],
    starterCode: `Algorithme PerimetreRectangle;
Var
    Longueur, Largeur, Perimetre : Reel;
Debut
    Ecrire("Longueur : ");
    Lire(Longueur);
    Ecrire("Largeur : ");
    Lire(Largeur);
    Perimetre <- ???;
    Ecrire("Perimetre = ", Perimetre);
Fin`,
    solution: `Algorithme PerimetreRectangle;
Var
    Longueur, Largeur, Perimetre : Reel;
Debut
    Ecrire("Longueur : ");
    Lire(Longueur);
    Ecrire("Largeur : ");
    Lire(Largeur);
    Perimetre <- 2 * (Longueur + Largeur);
    Ecrire("Perimetre = ", Perimetre);
Fin`,
    estimatedMinutes: 5
  },
  {
    id: 'prob-celsius-fahrenheit',
    title: 'Conversion Celsius → Fahrenheit',
    type: 'problem',
    difficulty: 'facile',
    concept: 'structure-sequentielle',
    tags: ['Séquentielle', 'Conversion'],
    question: "Convertir une température en Celsius vers Fahrenheit.",
    objective: "Formule : F = C × 1.8 + 32. Pour C = 0, afficher F = 32.",
    constraints: [
      "Déclarer C et F de type Reel",
      "Appliquer  F <- C * 1.8 + 32",
      "Afficher le résultat"
    ],
    starterCode: `Algorithme CelsiusFahrenheit;
Var
    C, F : Reel;
Debut
    Ecrire("Temperature en Celsius : ");
    Lire(C);
    F <- ???;
    Ecrire(C, " C = ", F, " F");
Fin`,
    solution: `Algorithme CelsiusFahrenheit;
Var
    C, F : Reel;
Debut
    Ecrire("Temperature en Celsius : ");
    Lire(C);
    F <- C * 1.8 + 32;
    Ecrire(C, " C = ", F, " F");
Fin`,
    estimatedMinutes: 5
  },
  {
    id: 'prob-moyenne-notes',
    title: 'Moyenne de deux notes',
    type: 'problem',
    difficulty: 'facile',
    concept: 'structure-sequentielle',
    tags: ['Séquentielle', 'Arithmétique'],
    question: "Calculer et afficher la moyenne de deux notes saisies par l'utilisateur.",
    objective: "Pour Note1 = 14 et Note2 = 16, afficher Moyenne = 15.",
    constraints: [
      "Déclarer Note1, Note2, Moyenne de type Reel",
      "Calculer  Moyenne <- (Note1 + Note2) / 2",
      "Afficher la moyenne"
    ],
    starterCode: `Algorithme MoyenneDeux;
Var
    Note1, Note2, Moyenne : Reel;
Debut
    Ecrire("Note 1 : ");
    Lire(Note1);
    Ecrire("Note 2 : ");
    Lire(Note2);
    Moyenne <- ???;
    Ecrire("Moyenne = ", Moyenne);
Fin`,
    solution: `Algorithme MoyenneDeux;
Var
    Note1, Note2, Moyenne : Reel;
Debut
    Ecrire("Note 1 : ");
    Lire(Note1);
    Ecrire("Note 2 : ");
    Lire(Note2);
    Moyenne <- (Note1 + Note2) / 2;
    Ecrire("Moyenne = ", Moyenne);
Fin`,
    estimatedMinutes: 5
  },

  // ── Problèmes sélectifs ──────────────────────────────────────────────────────
  {
    id: 'prob-admission-mention',
    title: 'Admission avec mention',
    type: 'problem',
    difficulty: 'moyen',
    concept: 'structure-selective',
    tags: ['Sélective', 'Si/SinonSi'],
    question: "Afficher si un élève est Admis ou Non admis, et indiquer la mention.",
    objective: "Pour Note = 14 → 'Admis' et 'Bien'. Pour Note = 7 → 'Non admis'.",
    constraints: [
      "Utiliser Si / SinonSi / Sinon / FinSi",
      "Seuils : >=16 Tres Bien, >=14 Bien, >=12 Assez Bien, >=10 Passable",
      "Afficher d'abord Admis/Non admis, puis la mention si admis"
    ],
    starterCode: `Algorithme AdmissionMention;
Var
    Note : Reel;
Debut
    Ecrire("Entrez la note : ");
    Lire(Note);
    Si Note >= 10 Alors
        Ecrire("Admis");
        Si Note >= 16 Alors
            Ecrire("Tres Bien");
        SinonSi Note >= 14 Alors
            Ecrire("???");
        SinonSi Note >= 12 Alors
            Ecrire("???");
        Sinon
            Ecrire("Passable");
        FinSi
    Sinon
        Ecrire("???");
    FinSi
Fin`,
    solution: `Algorithme AdmissionMention;
Var
    Note : Reel;
Debut
    Ecrire("Entrez la note : ");
    Lire(Note);
    Si Note >= 10 Alors
        Ecrire("Admis");
        Si Note >= 16 Alors
            Ecrire("Tres Bien");
        SinonSi Note >= 14 Alors
            Ecrire("Bien");
        SinonSi Note >= 12 Alors
            Ecrire("Assez Bien");
        Sinon
            Ecrire("Passable");
        FinSi
    Sinon
        Ecrire("Non admis");
    FinSi
Fin`,
    estimatedMinutes: 10
  },
  {
    id: 'prob-echange-variables',
    title: 'Échange de deux variables',
    type: 'problem',
    difficulty: 'moyen',
    concept: 'lire-ecrire-affecter',
    tags: ['Affectation', 'Variable temporaire'],
    question: "Échanger les valeurs de deux variables A et B sans perdre de données.",
    objective: "Si A = 10 et B = 20, après l'échange : A = 20 et B = 10.",
    constraints: [
      "Utiliser une variable temporaire Temp",
      "Ne pas utiliser d'opérations arithmétiques",
      "Afficher A et B avant et après l'échange"
    ],
    starterCode: `Algorithme EchangeVariables;
Var
    A, B, Temp : Entier;
Debut
    Ecrire("Valeur de A : ");
    Lire(A);
    Ecrire("Valeur de B : ");
    Lire(B);
    Ecrire("Avant : A=", A, " B=", B);
    Temp <- ???;
    A <- ???;
    B <- ???;
    Ecrire("Apres : A=", A, " B=", B);
Fin`,
    solution: `Algorithme EchangeVariables;
Var
    A, B, Temp : Entier;
Debut
    Ecrire("Valeur de A : ");
    Lire(A);
    Ecrire("Valeur de B : ");
    Lire(B);
    Ecrire("Avant : A=", A, " B=", B);
    Temp <- A;
    A <- B;
    B <- Temp;
    Ecrire("Apres : A=", A, " B=", B);
Fin`,
    estimatedMinutes: 8
  },
  {
    id: 'prob-imc',
    title: 'Calcul de l\'IMC',
    type: 'problem',
    difficulty: 'facile',
    concept: 'structure-sequentielle',
    tags: ['Séquentielle', 'Formule'],
    question: "Calculer l'Indice de Masse Corporelle (IMC = poids / taille²).",
    objective: "Pour poids=70 kg et taille=1.75 m, afficher IMC ≈ 22.86.",
    constraints: [
      "Déclarer Poids, Taille, IMC de type Reel",
      "Calculer  IMC <- Poids / (Taille * Taille)",
      "Afficher l'IMC"
    ],
    starterCode: `Algorithme CalculIMC;
Var
    Poids, Taille, IMC : Reel;
Debut
    Ecrire("Poids (kg) : ");
    Lire(Poids);
    Ecrire("Taille (m) : ");
    Lire(Taille);
    IMC <- ???;
    Ecrire("IMC = ", IMC);
Fin`,
    solution: `Algorithme CalculIMC;
Var
    Poids, Taille, IMC : Reel;
Debut
    Ecrire("Poids (kg) : ");
    Lire(Poids);
    Ecrire("Taille (m) : ");
    Lire(Taille);
    IMC <- Poids / (Taille * Taille);
    Ecrire("IMC = ", IMC);
Fin`,
    estimatedMinutes: 5
  },

  // ── Trouve le bug (bug-fix) ─────────────────────────────────────────────────
  {
    id: 'bug-affectation-inversee',
    title: "Bug : Échange de variables",
    type: 'bug-fix',
    difficulty: 'facile',
    concept: 'lire-ecrire-affecter',
    tags: ['Affectation', 'Bug'],
    question: "Ce code essaie d'échanger les valeurs de A et B, mais à la fin A et B contiennent la même valeur. Corrigez-le.",
    buggyCode: `Algorithme Echange;
Var
    A, B : Entier;
Debut
    A <- 5;
    B <- 10;
    A <- B;
    B <- A;
    Ecrire(A, " ", B);
Fin`,
    solution: `Algorithme Echange;
Var
    A, B, Temp : Entier;
Debut
    A <- 5;
    B <- 10;
    Temp <- A;
    A <- B;
    B <- Temp;
    Ecrire(A, " ", B);
Fin`,
    bugHint: "Avant d'écraser A avec B, il faut sauvegarder l'ancienne valeur de A dans une variable temporaire.",
    explanation: "Pour échanger deux variables il faut une variable Temp qui garde la valeur initiale d'une des deux.",
    estimatedMinutes: 4
  },
  {
    id: 'bug-condition-inversee',
    title: "Bug : Condition d'admission",
    type: 'bug-fix',
    difficulty: 'facile',
    concept: 'structure-selective',
    tags: ['Condition', 'Bug'],
    question: "Ce programme doit afficher 'Admis' si la note est ≥ 10. Mais il affiche le contraire. Corrigez-le.",
    buggyCode: `Algorithme Admission;
Var
    Note : Reel;
Debut
    Lire(Note);
    Si Note < 10 Alors
        Ecrire("Admis");
    Sinon
        Ecrire("Non admis");
    FinSi
Fin`,
    solution: `Algorithme Admission;
Var
    Note : Reel;
Debut
    Lire(Note);
    Si Note >= 10 Alors
        Ecrire("Admis");
    Sinon
        Ecrire("Non admis");
    FinSi
Fin`,
    bugHint: "Regarde l'opérateur de comparaison dans le Si.",
    explanation: "La condition était inversée : on doit utiliser >= 10 pour 'Admis'.",
    estimatedMinutes: 3
  },
  {
    id: 'bug-boucle-infinie',
    title: "Bug : Boucle qui ne s'arrête pas",
    type: 'bug-fix',
    difficulty: 'moyen',
    concept: 'boucles',
    tags: ['Boucle', 'TantQue', 'Bug'],
    question: "Ce code doit afficher les nombres de 1 à 5. Mais il tourne à l'infini. Corrigez-le.",
    buggyCode: `Algorithme Compter;
Var
    i : Entier;
Debut
    i <- 1;
    TantQue i <= 5 Faire
        Ecrire(i);
    FinTantQue
Fin`,
    solution: `Algorithme Compter;
Var
    i : Entier;
Debut
    i <- 1;
    TantQue i <= 5 Faire
        Ecrire(i);
        i <- i + 1;
    FinTantQue
Fin`,
    bugHint: "Que devient la variable i à chaque tour de boucle ?",
    explanation: "Il manquait l'incrément i <- i + 1 dans le corps de la boucle. Sans lui, i reste à 1 pour toujours.",
    estimatedMinutes: 4
  },
  {
    id: 'bug-off-by-one',
    title: "Bug : Somme de 1 à N",
    type: 'bug-fix',
    difficulty: 'moyen',
    concept: 'boucles',
    tags: ['Boucle', 'Pour', 'Bug'],
    question: "Ce programme doit calculer la somme des entiers de 1 à N (inclus). Mais le résultat est toujours trop petit de N. Corrigez-le.",
    buggyCode: `Algorithme Somme;
Var
    N, i, S : Entier;
Debut
    Lire(N);
    S <- 0;
    Pour i de 1 a N - 1 Faire
        S <- S + i;
    FinPour
    Ecrire(S);
Fin`,
    solution: `Algorithme Somme;
Var
    N, i, S : Entier;
Debut
    Lire(N);
    S <- 0;
    Pour i de 1 a N Faire
        S <- S + i;
    FinPour
    Ecrire(S);
Fin`,
    bugHint: "Vérifie la borne supérieure de la boucle Pour.",
    explanation: "La borne était 'N - 1' au lieu de 'N' — donc on ratait le dernier terme. Ce type de bug s'appelle 'off-by-one'.",
    estimatedMinutes: 4
  },
  {
    id: 'bug-type-incompatible',
    title: "Bug : Moyenne entière",
    type: 'bug-fix',
    difficulty: 'moyen',
    concept: 'variables-types',
    tags: ['Type', 'Reel', 'Bug'],
    question: "Ce code calcule la moyenne de deux notes mais perd les décimales (12.5 affiche 12). Corrigez le type.",
    buggyCode: `Algorithme Moyenne;
Var
    A, B, Moy : Entier;
Debut
    Lire(A);
    Lire(B);
    Moy <- (A + B) / 2;
    Ecrire("Moyenne = ", Moy);
Fin`,
    solution: `Algorithme Moyenne;
Var
    A, B : Entier;
    Moy : Reel;
Debut
    Lire(A);
    Lire(B);
    Moy <- (A + B) / 2;
    Ecrire("Moyenne = ", Moy);
Fin`,
    bugHint: "Quel type peut contenir des décimales ?",
    explanation: "Moy doit être de type Reel pour conserver les décimales. Avec Entier, Pascal/Algorithme tronque la division.",
    estimatedMinutes: 4
  },
];

export const examples: AlgorithmExample[] = [
  {
    id: 'ex-somme',
    title: 'Somme de 2 nombres',
    category: 'sequentielle',
    code: `Algorithme SommeDeuxNombres;
Var
    A, B, Somme : Entier;
Debut
    Ecrire("Entrez A : ");
    Lire(A);
    Ecrire("Entrez B : ");
    Lire(B);
    Somme <- A + B;
    Ecrire("La somme est : ", Somme);
Fin`,
    description: "Calcule la somme de deux nombres saisis au clavier"
  },
  {
    id: 'ex-surface-rectangle',
    title: "Surface d'un rectangle",
    category: 'sequentielle',
    code: `Algorithme SurfaceRectangle;
Var
    Longueur, Largeur, Surface : Reel;
Debut
    Ecrire("Longueur : ");
    Lire(Longueur);
    Ecrire("Largeur : ");
    Lire(Largeur);
    Surface <- Longueur * Largeur;
    Ecrire("Surface = ", Surface);
Fin`,
    description: "Calcule la surface d'un rectangle"
  },
  {
    id: 'ex-celsius-fahrenheit',
    title: 'Conversion Celsius → Fahrenheit',
    category: 'sequentielle',
    code: `Algorithme CelsiusFahrenheit;
Var
    C, F : Reel;
Debut
    Ecrire("Temperature Celsius : ");
    Lire(C);
    F <- C * 1.8 + 32;
    Ecrire("Fahrenheit : ", F);
Fin`,
    description: "Convertit une température Celsius en Fahrenheit"
  },
  {
    id: 'ex-echange',
    title: 'Échange de deux variables',
    category: 'sequentielle',
    code: `Algorithme EchangeVariables;
Var
    A, B, Temp : Entier;
Debut
    Lire(A);
    Lire(B);
    Temp <- A;
    A <- B;
    B <- Temp;
    Ecrire("A=", A, " B=", B);
Fin`,
    description: "Échange les valeurs de deux variables avec un temporaire"
  },
  {
    id: 'ex-imc',
    title: 'Calcul IMC',
    category: 'sequentielle',
    code: `Algorithme CalculIMC;
Var
    Poids, Taille, IMC : Reel;
Debut
    Ecrire("Poids (kg) : ");
    Lire(Poids);
    Ecrire("Taille (m) : ");
    Lire(Taille);
    IMC <- Poids / (Taille * Taille);
    Ecrire("IMC = ", IMC);
Fin`,
    description: "Calcule l'Indice de Masse Corporelle"
  },
  {
    id: 'ex-admission-eleve',
    title: "Admission élève",
    category: 'selective',
    code: `Algorithme AdmissionEleve;
Var
    Note : Reel;
Debut
    Ecrire("Entrez la note : ");
    Lire(Note);
    Si Note >= 10 Alors
        Ecrire("Admis");
    Sinon
        Ecrire("Non admis");
    FinSi
Fin`,
    description: "Affiche si un élève est admis selon sa note"
  },
  {
    id: 'ex-parite',
    title: 'Parité d\'un nombre',
    category: 'selective',
    code: `Algorithme Parite;
Var
    N : Entier;
Debut
    Ecrire("Entrez un nombre : ");
    Lire(N);
    Si N mod 2 = 0 Alors
        Ecrire("Pair");
    Sinon
        Ecrire("Impair");
    FinSi
Fin`,
    description: "Détermine si un nombre est pair ou impair"
  },
  {
    id: 'ex-mention-bac',
    title: 'Mention du Baccalauréat',
    category: 'selective',
    code: `Algorithme MentionBac;
Var
    Note : Reel;
Debut
    Lire(Note);
    Si Note >= 16 Alors
        Ecrire("Tres Bien");
    SinonSi Note >= 14 Alors
        Ecrire("Bien");
    SinonSi Note >= 12 Alors
        Ecrire("Assez Bien");
    SinonSi Note >= 10 Alors
        Ecrire("Passable");
    Sinon
        Ecrire("Insuffisant");
    FinSi
Fin`,
    description: "Affiche la mention du Baccalauréat"
  },
];
