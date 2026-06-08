import { LessonType } from './types';

export const lessons: LessonType[] = [
  // ── Leçon 1 : Variables, Constantes et Types ─────────────────────────
  {
    id: 'variables-types',
    number: 1,
    titleKey: 'Variables, Constantes et Types',
    subtitle: 'Les briques fondamentales de tout algorithme',
    duration: 15,
    icon: 'Variable',
    tags: ['Var', 'Const', 'Entier', 'Réel', 'Chaîne', 'Booléen'],
    concepts: [
      {
        title: 'Variable — Définition',
        content:
          "Une variable est comme une boîte avec une étiquette. Dans cette boîte, vous pouvez mettre une valeur. Imaginez que vous avez une boîte étiquetée \"âge\" et vous y mettez le nombre 15. Plus tard, vous pouvez regarder dans cette boîte pour savoir quel âge est stocké, ou vous pouvez changer la valeur à 16.",
        syntax: `Var\n    nomVariable : type;`,
        example: `Var\n    age     : entier;\n    nom     : chaine;\n    moyenne : reel;`,
        variant: 'info',
      },
      {
        title: 'Types de données',
        content: 'Voici les cinq types disponibles dans AlgoVisual :',
        table: {
          headers: ['Type', 'Signification', 'Exemples'],
          rows: [
            ['entier',    'Nombre entier',      '5, -10, 0, 1000'],
            ['reel',      'Nombre décimal',     '3.14, -0.5, 2.0'],
            ['chaine',    'Texte',              '"Bonjour", "123"'],
            ['caractere', 'Un seul caractère',  '"a", "5", "!"'],
            ['booleen',   'Vrai ou faux',       'vrai, faux'],
          ],
        },
        variant: 'success',
      },
      {
        title: 'Constante — Définition',
        content:
          "Une constante est comme une variable, mais sa valeur ne peut jamais changer. Les constantes sont utiles pour les valeurs fixes comme le nombre Pi.",
        syntax: `Const\n    NOM_CONSTANTE = valeur;`,
        example: `Const\n    PI = 3.14159`,
        variant: 'info',
      },
    ],
    examples: [
      `Algorithme DeclarationVariables;\nVar\n    age     : entier;\n    nom     : chaine;\n    moyenne : reel;\nDebut\n    age     <- 17;\n    nom     <- "Abdo";\n    moyenne <- 18.50;\n    Ecrire("Nom :", nom);\n    Ecrire("Age :", age);\n    Ecrire("Moyenne :", moyenne);\nFin`,
    ],
  },

  // ── Leçon 2 : Lire, Écrire et Affectation ────────────────────────────
  {
    id: 'lire-ecrire-affecter',
    number: 2,
    titleKey: 'Instructions : Lire, Écrire et Affectation',
    subtitle: 'Les opérations entrée, sortie et affectation de valeurs',
    duration: 15,
    icon: 'Code2',
    tags: ['Lire', 'Ecrire', '<-', 'Affectation'],
    concepts: [
      {
        title: 'Affectation — Définition',
        content:
          'Une fois qu\'une variable est déclarée, vous pouvez lui donner une valeur. On utilise la flèche <- pour dire "mettre dans". Lisez toujours cette flèche comme "reçoit la valeur".',
        syntax: `variable <- valeur;`,
        example:
          `Debut\n    age     <- 15;\n    nom     <- "Abdo";\n    moyenne <- 18.50;\nFin`,
        note: 'À ce moment-là, age contient 15, nom contient "Abdo", et moyenne contient 18.50.',
        variant: 'info',
      },
      {
        title: 'Écrire — Définition',
        content:
          "Pour afficher quelque chose à l'écran, on utilise l'instruction Ecrire(). Cela signifie : \"Montre ce message à l'utilisateur\".",
        syntax:
          `Ecrire("message");\nEcrire(variable);\nEcrire("message", variable);`,
        example:
          `Var\n    age : entier;\nDebut\n    age <- 17;\n    Ecrire("Votre âge est :", age);\nFin`,
        note: 'Ce programme affiche : Votre âge est : 17',
        variant: 'info',
      },
      {
        title: 'Lire — Définition',
        content:
          "Pour demander à l'utilisateur d'entrer une valeur, on utilise Lire(). Cela signifie : \"Attends que l'utilisateur tape quelque chose, puis stocke cette valeur dans la variable\".",
        syntax:
          `Lire(variable);\nLire(variable1, variable2, ..., variableN);`,
        example:
          `Var\n    nom : chaine;\nDebut\n    Ecrire("Quel est votre nom ?");\n    Lire(nom);\n    Ecrire("Bonjour", nom);\nFin`,
        note: 'Quand l\'algorithme arrive à Lire(nom), il s\'arrête et attend. L\'utilisateur tape son nom, puis l\'algorithme continue et affiche "Bonjour" suivi du nom entré.',
        variant: 'info',
      },
    ],
    examples: [
      `Algorithme EntreeSortie;\nVar\n    nom : chaine;\n    age : entier;\nDebut\n    Ecrire("Quel est votre nom ?");\n    Lire(nom);\n    Ecrire("Quel est votre age ?");\n    Lire(age);\n    Ecrire("Bonjour", nom, ", vous avez", age, "ans.");\nFin`,
    ],
  },

  // ── Leçon 3 : Structure Séquentielle ─────────────────────────────────
  {
    id: 'structure-sequentielle',
    number: 3,
    titleKey: 'Structure Séquentielle',
    subtitle: 'Exécuter les instructions dans l\'ordre, de haut en bas',
    duration: 15,
    icon: 'Cpu',
    tags: ['Algorithme', 'Debut', 'Fin', 'Séquentielle'],
    concepts: [
      {
        title: 'Définition',
        content:
          "La structure séquentielle est la base de tout algorithme. Les instructions sont exécutées dans l'ordre, de haut en bas, une par une. C'est comme suivre une recette de cuisine : chaque étape doit être faite dans l'ordre.",
        variant: 'info',
      },
      {
        title: "Structure d'un algorithme",
        content:
          "Un algorithme AlgoVisual suit toujours cette structure :\n" +
          "• Algorithme nom;  — le nom du programme\n" +
          "• Var ...          — déclaration des variables\n" +
          "• Debut ... Fin    — le corps du programme",
        syntax:
          `Algorithme NomAlgorithme;\nVar\n    variable1 : type1;\n    variable2 : type2;\nDebut\n    // instructions ici\nFin`,
        variant: 'success',
      },
      {
        title: 'Exemple complet',
        content:
          "Voici un algorithme complet qui calcule la somme de deux nombres entrés par l'utilisateur :",
        example:
          `Algorithme SommeDeuxNombres;\nVar\n    A, B, Somme : entier;\nDebut\n    Ecrire("Entrez A :");\n    Lire(A);\n    Ecrire("Entrez B :");\n    Lire(B);\n    Somme <- A + B;\n    Ecrire("La somme est :", Somme);\nFin`,
        note: "Les instructions s'exécutent dans l'ordre : d'abord on saisit A, puis B, puis on calcule, puis on affiche.",
        variant: 'tip',
      },
    ],
    examples: [
      `Algorithme CalculMoyenne;\nVar\n    note1, note2, moyenne : reel;\nDebut\n    Ecrire("Entrez la note 1 :");\n    Lire(note1);\n    Ecrire("Entrez la note 2 :");\n    Lire(note2);\n    moyenne <- (note1 + note2) / 2;\n    Ecrire("Moyenne :", moyenne);\nFin`,
    ],
  },

  // ── Leçon 4 : Structures Conditionnelles ─────────────────────────────
  {
    id: 'structure-selective',
    number: 4,
    titleKey: 'Structures Conditionnelles',
    subtitle: 'Exécuter des instructions selon une condition',
    duration: 25,
    icon: 'Network',
    tags: ['Si', 'Alors', 'Sinon', 'SinonSi', 'FinSi'],
    concepts: [
      {
        title: 'Définition',
        content:
          "Imaginez que vous sortez de chez vous. S'il pleut, vous prenez un parapluie. Sinon, vous n'en prenez pas. C'est exactement ce qu'est une condition : faire quelque chose seulement si une situation est vraie.",
        variant: 'info',
      },
      {
        title: 'Si / Alors',
        content:
          "Exécute un bloc d'instructions seulement si la condition est vraie. Si la condition est fausse, le bloc est ignoré et l'algorithme passe à la suite.",
        syntax: `Si condition Alors\n    // instructions\nFinSi`,
        example:
          `Var\n    age : entier;\nDebut\n    Ecrire("Quel est votre âge ?");\n    Lire(age);\n    Si age >= 18 Alors\n        Ecrire("Vous êtes majeur");\n    FinSi\nFin`,
        note: 'Le message "Vous êtes majeur" s\'affiche seulement si l\'âge est supérieur ou égal à 18. Sinon, l\'algorithme ne fait rien et passe directement à la fin.',
        variant: 'info',
      },
      {
        title: 'Si / Sinon',
        content:
          "Version complète : un bloc s'exécute si la condition est vraie, un autre bloc s'exécute si elle est fausse. L'algorithme affiche toujours un message.",
        syntax:
          `Si condition Alors\n    // instructions si vrai\nSinon\n    // instructions si faux\nFinSi`,
        example:
          `Var\n    age : entier;\nDebut\n    Ecrire("Quel est votre âge ?");\n    Lire(age);\n    Si age >= 18 Alors\n        Ecrire("Vous êtes majeur");\n    Sinon\n        Ecrire("Vous êtes mineur");\n    FinSi\nFin`,
        note: 'L\'algorithme affiche toujours un message : soit "majeur" si l\'âge est 18 ou plus, soit "mineur" dans le cas contraire.',
        variant: 'info',
      },
      {
        title: 'SinonSi — Conditions multiples',
        content:
          'Pour tester plusieurs conditions à la suite. AlgoVisual teste les conditions de haut en bas et s\'arrête à la première qui est vraie.',
        syntax:
          `Si condition1 Alors\n    // instructions\nSinonSi condition2 Alors\n    // instructions\nSinonSi condition3 Alors\n    // instructions\nSinon\n    // instructions par défaut\nFinSi`,
        example:
          `Var\n    note : entier;\nDebut\n    Ecrire("Entrez votre note :");\n    Lire(note);\n    Si note >= 16 Alors\n        Ecrire("Tres bien");\n    SinonSi note >= 12 Alors\n        Ecrire("Bien");\n    SinonSi note >= 10 Alors\n        Ecrire("Passable");\n    Sinon\n        Ecrire("Insuffisant");\n    FinSi\nFin`,
        note: 'AlgoVisual teste les conditions de haut en bas et s\'arrête à la première qui est vraie.',
        variant: 'info',
      },
      {
        title: 'Vrai et Faux — Booléens',
        content:
          'Une variable de type booleen peut valoir vrai ou faux. On peut stocker le résultat d\'une condition dans un booléen et l\'utiliser ensuite dans un Si.',
        syntax:
          `variable <- condition;\n\nSi variable = vrai Alors\n    // instructions\nFinSi`,
        example:
          `Var\n    estMajeur : booleen;\n    age       : entier;\nDebut\n    Lire(age);\n    estMajeur <- age >= 18;\n    Si estMajeur = vrai Alors\n        Ecrire("Majeur");\n    FinSi\nFin`,
        variant: 'tip',
      },
      {
        title: 'Opérateurs de comparaison',
        content: '',
        table: {
          headers: ['Opérateur', 'Signification', 'Exemple'],
          rows: [
            ['=',   'Est égal à',           'age = 18'],
            ['<>',  'Est différent de',      'age <> 18'],
            ['<',   'Est inférieur à',       'age < 18'],
            ['>',   'Est supérieur à',       'age > 18'],
            ['<=',  'Inférieur ou égal',     'age <= 18'],
            ['>=',  'Supérieur ou égal',     'age >= 18'],
          ],
        },
        variant: 'success',
      },
      {
        title: 'Opérateurs arithmétiques',
        content: '',
        table: {
          headers: ['Opérateur', 'Description', 'Exemple', 'Résultat'],
          rows: [
            ['+',              'Addition',          '5 + 3',             '8'],
            ['-',              'Soustraction',      '5 - 3',             '2'],
            ['*',              'Multiplication',    '5 * 3',             '15'],
            ['/',              'Division réelle',   '7 / 2',             '3.5'],
            ['div',            'Division entière',  '7 div 2',           '3'],
            ['mod',            'Modulo (reste)',     '7 mod 2',           '1'],
            ['^ / puissance',  'Puissance',         '5^3 ou 5 puissance 3', '125'],
          ],
        },
        variant: 'success',
      },
    ],
    examples: [
      `Algorithme MentionNote;\nVar\n    note : reel;\nDebut\n    Ecrire("Entrez votre note :");\n    Lire(note);\n    Si note >= 16 Alors\n        Ecrire("Tres bien");\n    SinonSi note >= 12 Alors\n        Ecrire("Bien");\n    SinonSi note >= 10 Alors\n        Ecrire("Passable");\n    Sinon\n        Ecrire("Insuffisant");\n    FinSi\nFin`,
    ],
  },

  // ── Leçon 5 : Les Boucles ─────────────────────────────────────────────
  {
    id: 'boucles',
    number: 5,
    titleKey: 'Les Boucles',
    subtitle: 'Répéter des instructions automatiquement',
    duration: 25,
    icon: 'Loop',
    tags: ['Pour', 'TantQue', 'FinPour', 'FinTantQue', 'Pas'],
    concepts: [
      {
        title: 'Définition',
        content:
          "Imaginez que vous devez écrire les nombres de 1 à 100. Vous ne voulez pas écrire 100 instructions Ecrire() ! Les boucles permettent de répéter automatiquement une action plusieurs fois.",
        variant: 'info',
      },
      {
        title: 'Boucle POUR — Définition',
        content:
          "La boucle Pour est utilisée quand vous savez exactement combien de fois vous voulez répéter quelque chose.",
        syntax:
          `Pour variable de valeurDebut a valeurFin Faire\n    // instructions\nFinPour`,
        example:
          `Var\n    i : entier;\nDebut\n    Pour i de 1 a 5 Faire\n        Ecrire(i);\n    FinPour\nFin`,
        note: 'Ce programme affiche : 1, 2, 3, 4, 5. La variable i prend chaque valeur de 1 à 5, une par une.',
        variant: 'info',
      },
      {
        title: 'POUR avec un pas différent',
        content:
          "Vous pouvez préciser un pas pour sauter des valeurs. Par défaut le pas est 1.",
        syntax:
          `Pour variable de valeurDebut a valeurFin pas valeurPas Faire\n    // instructions\nFinPour`,
        example:
          `Var\n    i : entier;\nDebut\n    Pour i de 0 a 10 pas 2 Faire\n        Ecrire(i);\n    FinPour\nFin`,
        note: 'Ce programme affiche : 0, 2, 4, 6, 8, 10. Il saute de 2 en 2.',
        variant: 'info',
      },
      {
        title: 'Boucle TANT QUE — Définition',
        content:
          "La boucle TantQue répète tant qu'une condition est vraie. Vous ne savez pas forcément combien de fois la boucle va tourner.",
        syntax:
          `TantQue condition Faire\n    // instructions\nFinTantQue`,
        example:
          `Var\n    nombre : entier;\nDebut\n    nombre <- 1;\n    TantQue nombre <= 5 Faire\n        Ecrire(nombre);\n        nombre <- nombre + 1;\n    FinTantQue\nFin`,
        note: "Ce programme affiche aussi 1, 2, 3, 4, 5. La boucle continue tant que nombre est inférieur ou égal à 5. À chaque tour, on ajoute 1 à nombre.",
        variant: 'info',
      },
      {
        title: 'Attention : Boucle infinie',
        content:
          "Si vous oubliez d'augmenter le compteur dans la boucle TantQue, elle ne s'arrêtera jamais ! C'est ce qu'on appelle une boucle infinie. AlgoVisual vous protège en arrêtant les boucles qui durent trop longtemps.",
        variant: 'warning',
      },
      {
        title: 'Quand utiliser POUR ou TANT QUE ?',
        content:
          '• Vous savez combien de fois répéter                → Pour\n' +
          '• Vous ne savez pas à l\'avance combien de tours    → TantQue\n' +
          '• Afficher les 10 premiers nombres                  → Pour\n' +
          '• Demander un mot de passe jusqu\'à ce qu\'il soit bon → TantQue',
        variant: 'tip',
      },
    ],
    examples: [
      `Algorithme TableMultiplication;\nVar\n    i, n : entier;\nDebut\n    Ecrire("Entrez un nombre :");\n    Lire(n);\n    Pour i de 1 a 10 Faire\n        Ecrire(n, "x", i, "=", n * i);\n    FinPour\nFin`,
      `Algorithme CompteARebours;\nVar\n    n : entier;\nDebut\n    Ecrire("Compter à rebours depuis :");\n    Lire(n);\n    TantQue n > 0 Faire\n        Ecrire(n);\n        n <- n - 1;\n    FinTantQue\n    Ecrire("Partez !");\nFin`,
    ],
  },
];
