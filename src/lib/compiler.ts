/**
 * Pseudocode compiler / execution engine.
 *
 * Syntax highlighting is delegated to language.ts.
 * This module handles:
 *   – validateSyntax()     structural validation
 *   – executeAlgorithm()   tree-walking interpreter
 *   – TEMPLATES            example programs
 */

// Re-export for legacy imports
export { highlight as highlightCode } from './language';
export { KEYWORDS } from './language';

// ---------------------------------------------------------------------------
// Re-export so Visualiseur / Cours can import from here without touching
// language.ts directly.
// ---------------------------------------------------------------------------
export const PSEUDO_SYNTAX = {
  assignment:  '<-',
  notEqual:    '<>',
  input:       'Lire(variable);',
  output:      'Ecrire(valeur);',
  if:          'Si condition Alors\n    ...\nFinSi',
  ifElse:      'Si condition Alors\n    ...\nSinon\n    ...\nFinSi',
  ifElseIf:    'Si cond1 Alors\n    ...\nSinonSi cond2 Alors\n    ...\nSinon\n    ...\nFinSi',
  forLoop:     'Pour i De 1 A n Faire\n    ...\nFinPour',
  forLoopStep: 'Pour i De 1 A n Pas 2 Faire\n    ...\nFinPour',
  whileLoop:   'TantQue condition Faire\n    ...\nFinTantQue',
  varDecl:     'Var\n    nom : Type;',
  constDecl:   'Const\n    NOM = valeur;',
  algorithm:   'Algorithme NomAlgorithme;\nVar\n    ...\nDebut\n    ...\nFin',
};

// ---------------------------------------------------------------------------
// Built-in type names (lowercase canonical form)
// ---------------------------------------------------------------------------
export const TYPES = {
  ENTIER:    'entier',
  REEL:      'reel',
  CHAINE:    'chaine',
  CARACTERE: 'caractere',
  BOOLEEN:   'booleen',
} as const;

// ---------------------------------------------------------------------------
// Example templates shown in the Visualiseur template picker
// ---------------------------------------------------------------------------
export const TEMPLATES = [
  {
    name: 'Exemple vide',
    code: `Algorithme MonAlgorithme;
Var

Const

Debut

Fin`,
  },
  {
    name: 'Somme de deux nombres',
    code: `Algorithme Somme;
Var
    A, B, S : Entier;
Debut
    Ecrire("Entrez A : ");
    Lire(A);
    Ecrire("Entrez B : ");
    Lire(B);
    S <- A + B;
    Ecrire("Somme = ", S);
Fin`,
  },
  {
    name: 'Pair ou Impair',
    code: `Algorithme Parite;
Var
    N : Entier;
Debut
    Ecrire("N = ");
    Lire(N);
    Si N mod 2 = 0 Alors
        Ecrire("Pair");
    Sinon
        Ecrire("Impair");
    FinSi
Fin`,
  },
  {
    name: 'Maximum de deux nombres',
    code: `Algorithme Maximum;
Var
    A, B, Max : Entier;
Debut
    Ecrire("A = ");
    Lire(A);
    Ecrire("B = ");
    Lire(B);
    Si A > B Alors
        Max <- A;
    Sinon
        Max <- B;
    FinSi
    Ecrire("Max = ", Max);
Fin`,
  },
  {
    name: 'Note avec mention (SinonSi)',
    code: `Algorithme Mention;
Var
    Note : Reel;
Debut
    Ecrire("Note (0-20) : ");
    Lire(Note);
    Si Note >= 16 Alors
        Ecrire("Très bien");
    SinonSi Note >= 14 Alors
        Ecrire("Bien");
    SinonSi Note >= 12 Alors
        Ecrire("Assez bien");
    SinonSi Note >= 10 Alors
        Ecrire("Passable");
    Sinon
        Ecrire("Insuffisant");
    FinSi
Fin`,
  },
  {
    name: 'Table de multiplication',
    code: `Algorithme Table;
Var
    N, I, R : Entier;
Debut
    Ecrire("N = ");
    Lire(N);
    Pour I De 1 A 10 Faire
        R <- N * I;
        Ecrire(N, " x ", I, " = ", R);
    FinPour
Fin`,
  },
  {
    name: 'Factorielle',
    code: `Algorithme Factorielle;
Var
    N, F, I : Entier;
Debut
    Ecrire("N = ");
    Lire(N);
    F <- 1;
    Pour I De 1 A N Faire
        F <- F * I;
    FinPour
    Ecrire(N, "! = ", F);
Fin`,
  },
  {
    name: 'Calcul de moyenne',
    code: `Algorithme Moyenne;
Var
    Note1, Note2, Note3, Moy : Reel;
Debut
    Ecrire("Note 1 : ");
    Lire(Note1);
    Ecrire("Note 2 : ");
    Lire(Note2);
    Ecrire("Note 3 : ");
    Lire(Note3);
    Moy <- (Note1 + Note2 + Note3) / 3;
    Ecrire("Moyenne = ", Moy);
    Si Moy >= 10 Alors
        Ecrire("Admis");
    Sinon
        Ecrire("Non admis");
    FinSi
Fin`,
  },
  {
    name: 'Suite de Fibonacci',
    code: `Algorithme Fibonacci;
Var
    N, I, A, B, C : Entier;
Debut
    Ecrire("N = ");
    Lire(N);
    A <- 0;
    B <- 1;
    Ecrire(A);
    Pour I De 2 A N Faire
        C <- A + B;
        Ecrire(C);
        A <- B;
        B <- C;
    FinPour
Fin`,
  },
  {
    name: 'PGCD (algorithme d\'Euclide)',
    code: `Algorithme PGCD;
Var
    A, B, R : Entier;
Debut
    Ecrire("A = ");
    Lire(A);
    Ecrire("B = ");
    Lire(B);
    TantQue B <> 0 Faire
        R <- A mod B;
        A <- B;
        B <- R;
    FinTantQue
    Ecrire("PGCD = ", A);
Fin`,
  },
  {
    name: 'Nombres premiers',
    code: `Algorithme NombresPremiers;
Var
    N, I, J : Entier;
    Premier : Booleen;
Debut
    Ecrire("Limite = ");
    Lire(N);
    Pour I De 2 A N Faire
        Premier <- vrai;
        Pour J De 2 A I - 1 Faire
            Si I mod J = 0 Alors
                Premier <- faux;
                Sortir;
            FinSi
        FinPour
        Si Premier = vrai Alors
            Ecrire(I);
        FinSi
    FinPour
Fin`,
  },
];

// ---------------------------------------------------------------------------
// Syntax validation
// ---------------------------------------------------------------------------

export interface SyntaxResult {
  valid: boolean;
  error: string | null;
  line?: number;
}

export function validateSyntax(code: string): SyntaxResult {
  try {
    const lines = code.split('\n');

    // ── Helpers ───────────────────────────────────────────────────────────
    /** Lowercase + strip trailing semicolon/spaces */
    const norm = (s: string) => s.trim().toLowerCase().replace(/;$/, '').trimEnd();

    /** True for blank lines and comment-only lines ({ } or //) */
    const isComment = (s: string) => {
      const t = s.trim();
      return !t || t.startsWith('//') || /^\{[^}]*\}$/.test(t);
    };

    // ════════════════════════════════════════════════════════════════════
    // PASS 1 — Structural pre-scan
    // Find Algorithme, Debut, Fin BEFORE doing any content validation so
    // a missing Debut always surfaces as "Debut manquant", never as a
    // false variable-declaration error.
    // ════════════════════════════════════════════════════════════════════
    let algoIdx  = -1;
    let debutIdx = -1;
    let finIdx   = -1;

    for (let i = 0; i < lines.length; i++) {
      if (isComment(lines[i])) continue;
      const l = norm(lines[i]);
      if (algoIdx  === -1 && l.startsWith('algorithme '))         { algoIdx  = i; continue; }
      if (debutIdx === -1 && (l === 'debut' || l === 'début'))    { debutIdx = i; continue; }
      if (debutIdx !== -1 && finIdx === -1 && l === 'fin')        { finIdx   = i; }
    }

    // Structural errors — reported immediately, before any content check
    if (algoIdx === -1)
      return err(0,
        'Mot-clé "Algorithme" manquant.\n' +
        'Votre code doit commencer par : Algorithme NomAlgorithme');

    {
      // Extract whatever the user wrote between "Algorithme" and the optional
      // trailing ";" — this is the algorithm name.
      const m = lines[algoIdx].trim().match(/^algorithme\s+(.+?)\s*;?\s*$/i);
      const rawName = m ? m[1].trim() : '';
      if (!rawName)
        return err(algoIdx + 1,
          'Le mot-clé "Algorithme" doit être suivi d\'un nom.\n' +
          'Exemple : Algorithme MonProgramme');
      if (/^\d/.test(rawName))
        return err(algoIdx + 1,
          `Le nom de l'algorithme "${rawName}" ne peut pas commencer par un chiffre.\n` +
          `Exemple valide : Algorithme MonProgramme`);
      if (/\s/.test(rawName))
        return err(algoIdx + 1,
          `Le nom de l'algorithme "${rawName}" ne doit pas contenir d'espaces.\n` +
          `Utilisez la convention CamelCase, par ex. : Algorithme MonProgramme`);
      if (!/^[a-zA-ZÀ-ÿ_][a-zA-ZÀ-ÿ0-9_]*$/.test(rawName))
        return err(algoIdx + 1,
          `Le nom de l'algorithme "${rawName}" contient des caractères invalides.\n` +
          `Un nom ne peut contenir que des lettres, chiffres et "_" (sans accents spéciaux).`);
    }

    if (debutIdx === -1)
      return err(0,
        'Mot-clé "Debut" manquant.\n' +
        'Le corps de l\'algorithme doit être encadré par "Debut" et "Fin".');

    if (finIdx === -1)
      return err(0,
        'Mot-clé "Fin" manquant.\n' +
        'L\'algorithme doit se terminer par le mot-clé "Fin".');

    if (debutIdx <= algoIdx)
      return err(debutIdx + 1,
        '"Debut" apparaît avant "Algorithme".\nL\'ordre correct est : Algorithme → Var → Debut → Fin.');

    if (finIdx <= debutIdx)
      return err(finIdx + 1,
        '"Fin" doit apparaître après "Debut", pas avant.');

    // ════════════════════════════════════════════════════════════════════
    // PASS 2 — Var / Const block  (algoIdx+1 … debutIdx-1)
    // ════════════════════════════════════════════════════════════════════
    let section: 'header' | 'var' | 'const' = 'header';
    const declaredVars   = new Set<string>();
    const declaredConsts = new Set<string>();

    for (let i = algoIdx + 1; i < debutIdx; i++) {
      if (isComment(lines[i])) continue;
      const raw = lines[i].trim();
      const l   = norm(raw);

      if (l === 'var'   || l === 'variable')  { section = 'var';   continue; }
      if (l === 'const' || l === 'constante') { section = 'const'; continue; }

      // ── Var section ───────────────────────────────────────────────────
      if (section === 'var') {
        // Instruction mistakenly placed before Debut
        if (raw.includes('<-') ||
            /^(ecrire|lire|si\b|pour\b|tantque\b|repeter|répéter|finsi|finpour|fintantque|sinon\b|sinonsi\b|sortir)\b/i.test(raw))
          return err(i + 1,
            `Ligne ${i + 1} : instruction trouvée dans le bloc "Var" (avant "Debut").\n` +
            `Les instructions doivent être placées entre "Debut" et "Fin".`);

        // Must be:  NomVar : Type;
        if (!raw.match(/^[a-zA-ZÀ-ÿ_][a-zA-ZÀ-ÿ0-9_, ]*\s*:\s*.+$/i))
          return err(i + 1,
            `Ligne ${i + 1} : déclaration invalide dans le bloc "Var".\n` +
            `Syntaxe attendue : NomVariable : Type;  (ex. : A, B : Entier;)`);

        // Variable name(s) — check digit-start, no-space, valid chars, AND
        // duplicates (case-sensitive)
        const namePart = raw.split(':')[0].trim();
        for (const n of namePart.split(',').map(s => s.trim()).filter(Boolean)) {
          if (/^\d/.test(n))
            return err(i + 1,
              `Ligne ${i + 1} : nom de variable invalide "${n}" — un nom ne peut pas commencer par un chiffre.`);
          if (/\s/.test(n))
            return err(i + 1,
              `Ligne ${i + 1} : nom de variable invalide "${n}" — un nom ne doit pas contenir d'espaces.\n` +
              `Pour déclarer plusieurs variables, séparez-les par une virgule (ex. : A, B : Entier;).`);
          if (!/^[a-zA-ZÀ-ÿ_][a-zA-ZÀ-ÿ0-9_]*$/.test(n))
            return err(i + 1,
              `Ligne ${i + 1} : nom de variable invalide "${n}" — caractères non autorisés.\n` +
              `Un nom ne peut contenir que des lettres, chiffres et "_".`);
          if (declaredVars.has(n))
            return err(i + 1,
              `Ligne ${i + 1} : variable "${n}" déclarée plusieurs fois.\n` +
              `Chaque variable ne peut être déclarée qu'une seule fois.\n` +
              `Note : les majuscules et minuscules sont distinguées ("A" ≠ "a").`);
          declaredVars.add(n);
        }

        // Type must be recognised
        const rawType = (raw.split(':')[1] ?? '').trim().replace(/;$/, '');
        const typeLC  = rawType.toLowerCase();
        const validType =
          /^(entier|reel|réel|chaine|chaîne|caractere|caractère|booleen|booléen)$/.test(typeLC) ||
          /^tableau\b/i.test(rawType);
        if (!validType)
          return err(i + 1,
            `Ligne ${i + 1} : type inconnu "${rawType}".\n` +
            `Types valides : Entier, Reel, Chaine, Caractere, Booleen.`);
        continue;
      }

      // ── Const section ─────────────────────────────────────────────────
      if (section === 'const') {
        if (!raw.match(/^[a-zA-ZÀ-ÿ_]\w*\s*=\s*.+$/i))
          return err(i + 1,
            `Ligne ${i + 1} : déclaration de constante invalide.\n` +
            `Syntaxe attendue : NOM = valeur;  (ex. : PI = 3.14;)`);
        // Collect the constant name so body checks don't flag it as undeclared
        const constName = raw.split('=')[0].trim();
        declaredConsts.add(constName);
        continue;
      }

      // ── Header section (between Algorithme and first Var/Const) ───────
      return err(i + 1,
        `Ligne ${i + 1} : texte inattendu avant "Var" ou "Debut" : "${raw}".\n` +
        `Après "Algorithme NomAlgorithme", écrivez "Var" (déclarations) puis "Debut".`);
    }

    // ════════════════════════════════════════════════════════════════════
    // PASS 3 — Body  (debutIdx+1 … finIdx-1)
    //
    // siStack tracks each open Si level:
    //   { hasSinon: bool }  — whether a Sinon has already been seen
    //   at that nesting level (prevents duplicate Sinon).
    // ════════════════════════════════════════════════════════════════════

    // ── Undeclared-variable helper ────────────────────────────────────────
    // Pseudocode tokens that look like identifiers but are NOT variable names.
    const EXPR_KW = new Set([
      'vrai', 'faux', 'et', 'ou', 'non', 'mod', 'div', 'racine', 'abs',
    ]);

    /**
     * Scans `expr` for identifiers not found in declaredVars / declaredConsts.
     * Returns an `err()` result on the first undeclared name, or null if clean.
     * String literals ("…") are stripped before scanning so their content is
     * never mistaken for variable references.
     */
    const checkUndeclared = (expr: string, lineNo: number): SyntaxResult | null => {
      // Remove "string literals" so their content isn't scanned
      const stripped = expr.replace(/"[^"]*"/g, '');
      const tokens   = stripped.match(/\b[a-zA-ZÀ-ÿ_][a-zA-ZÀ-ÿ0-9_]*\b/g) ?? [];
      for (const tok of tokens) {
        if (EXPR_KW.has(tok.toLowerCase())) continue;       // pseudocode keyword
        if (declaredVars.has(tok))          continue;       // declared variable
        if (declaredConsts.has(tok))        continue;       // declared constant
        return err(lineNo,
          `Ligne ${lineNo} : variable '${tok}' non déclarée.\n` +
          `Vérifiez l'orthographe et la casse — les majuscules sont importantes ("A" ≠ "a").\n` +
          `Cette variable n'a pas été déclarée dans le bloc "Var". Ajoutez-la avec son type (ex. : x : Entier).`
        );
      }
      return null;
    };

    /**
     * Detects a condition like "A B" (two operands, no operator between them).
     * A well-formed condition must have either:
     *   – a comparison/equality operator (<, >, <=, >=, =, <>), OR
     *   – a boolean literal/keyword (vrai, faux, et, ou, non), OR
     *   – be a single boolean-typed identifier.
     * Strings are stripped so quoted text never triggers the check.
     */
    const checkConditionShape = (cond: string, lineNo: number, kw: string): SyntaxResult | null => {
      const stripped = cond.replace(/"[^"]*"/g, '').trim();
      if (!stripped) return null;
      const hasCmp     = /<=|>=|<>|<|>|=/.test(stripped);
      const hasBoolKw  = /\b(vrai|faux|et|ou|non)\b/i.test(stripped);
      if (hasCmp || hasBoolKw) return null;
      // Count value-like tokens (identifiers + numbers)
      const ids   = stripped.match(/\b[a-zA-ZÀ-ÿ_][a-zA-ZÀ-ÿ0-9_]*\b/g) ?? [];
      const nums  = stripped.match(/\b\d+(?:\.\d+)?\b/g) ?? [];
      const total = ids.length + nums.length;
      if (total <= 1) return null; // single boolean variable is OK
      return err(lineNo,
        `Ligne ${lineNo} : opérateur manquant dans la condition de "${kw}".\n` +
        `Une condition doit comparer deux valeurs avec un opérateur (<, >, <=, >=, =, <>) ` +
        `ou utiliser ET / OU / Non.\n` +
        `Exemple : ${kw} x > 0  ou  ${kw} a = b  ou  ${kw} x > 0 ET y < 10`
      );
    };

    const siStack:  Array<{ hasSinon: boolean }> = [];
    let pourDepth   = 0;
    let tantqueDepth = 0;

    for (let i = debutIdx + 1; i < finIdx; i++) {
      if (isComment(lines[i])) continue;
      const raw = lines[i].trim().replace(/;$/, '');
      const l   = raw.toLowerCase().trimEnd();
      if (!raw) continue;

      // ── Assignment  (var <- expr) ─────────────────────────────────────
      if (raw.includes('<-')) {
        const arrowIdx = raw.indexOf('<-');
        const left  = raw.slice(0, arrowIdx).trim();
        const right = raw.slice(arrowIdx + 2).trim();
        if (!left)
          return err(i + 1,
            `Ligne ${i + 1} : affectation sans variable à gauche de "<-".\n` +
            `Exemple : x <- 5`);
        if (!right)
          return err(i + 1,
            `Ligne ${i + 1} : affectation incomplète — aucune expression après "<-".\n` +
            `Exemple : x <- 5  ou  x <- x + 1`);
        // Check LHS variable is declared
        if (!declaredVars.has(left) && !declaredConsts.has(left))
          return err(i + 1,
            `Ligne ${i + 1} : variable '${left}' non déclarée.\n` +
            `Vérifiez l'orthographe et la casse — les majuscules sont importantes ("A" ≠ "a").\n` +
            `Cette variable n'a pas été déclarée dans le bloc "Var". Ajoutez-la avec son type (ex. : x : Entier).`);
        // Check every identifier in the RHS expression
        const rhsErr = checkUndeclared(right, i + 1);
        if (rhsErr) return rhsErr;
        continue;
      }

      // ── Ecrire ───────────────────────────────────────────────────────
      if (/^ecrire\b/i.test(raw)) {
        if (!/^ecrire\s*\(/i.test(raw))
          return err(i + 1,
            `Ligne ${i + 1} : "Ecrire" doit être suivi de parenthèses.\n` +
            `Exemple : Ecrire("texte")  ou  Ecrire(variable)`);
        // Check identifiers inside Ecrire(…)
        const inner = raw.match(/ecrire\s*\((.*)\)/i)?.[1] ?? '';
        const ecErr = checkUndeclared(inner, i + 1);
        if (ecErr) return ecErr;
        continue;
      }

      // ── Lire ─────────────────────────────────────────────────────────
      if (/^lire\b/i.test(raw)) {
        if (!/^lire\s*\(/i.test(raw))
          return err(i + 1,
            `Ligne ${i + 1} : "Lire" doit être suivi de parenthèses.\n` +
            `Exemple : Lire(x)`);
        const inner = raw.match(/lire\s*\(\s*(.*?)\s*\)/i)?.[1]?.trim() ?? '';
        if (!inner)
          return err(i + 1,
            `Ligne ${i + 1} : "Lire" requiert un nom de variable entre les parenthèses.\n` +
            `Exemple : Lire(x)`);
        // Each name inside Lire(…) must be a declared variable
        for (const vn of inner.split(',').map(s => s.trim()).filter(Boolean)) {
          if (!declaredVars.has(vn))
            return err(i + 1,
              `Ligne ${i + 1} : variable '${vn}' non déclarée.\n` +
              `Vérifiez l'orthographe et la casse — les majuscules sont importantes ("A" ≠ "a").\n` +
              `Cette variable n'a pas été déclarée dans le bloc "Var". Ajoutez-la avec son type (ex. : x : Entier).`);
        }
        continue;
      }

      // ── Si ───────────────────────────────────────────────────────────
      if (/^si\b/i.test(raw)) {
        if (!/\balors\b/i.test(raw))
          return err(i + 1,
            `Ligne ${i + 1} : "Si" doit être suivi d'une condition puis de "Alors".\n` +
            `Syntaxe : Si <condition> Alors`);
        const cond = raw.match(/^si\s+(.*?)\s+alors\s*$/i)?.[1]?.trim() ?? '';
        if (!cond)
          return err(i + 1,
            `Ligne ${i + 1} : condition manquante entre "Si" et "Alors".\n` +
            `Exemple : Si x > 0 Alors`);
        const condErr = checkUndeclared(cond, i + 1);
        if (condErr) return condErr;
        const shapeErr = checkConditionShape(cond, i + 1, 'Si');
        if (shapeErr) return shapeErr;
        siStack.push({ hasSinon: false });
        continue;
      }

      // ── SinonSi ──────────────────────────────────────────────────────
      if (/^sinonsi\b/i.test(raw)) {
        if (siStack.length === 0)
          return err(i + 1,
            `Ligne ${i + 1} : "SinonSi" sans "Si" correspondant.`);
        if (siStack[siStack.length - 1].hasSinon)
          return err(i + 1,
            `Ligne ${i + 1} : "SinonSi" ne peut pas apparaître après "Sinon" dans le même bloc.`);
        if (!/\balors\b/i.test(raw))
          return err(i + 1,
            `Ligne ${i + 1} : "SinonSi" doit être suivi d'une condition puis de "Alors".\n` +
            `Syntaxe : SinonSi <condition> Alors`);
        const cond = raw.match(/^sinonsi\s+(.*?)\s+alors\s*$/i)?.[1]?.trim() ?? '';
        if (!cond)
          return err(i + 1,
            `Ligne ${i + 1} : condition manquante entre "SinonSi" et "Alors".\n` +
            `Exemple : SinonSi x < 0 Alors`);
        const condErr = checkUndeclared(cond, i + 1);
        if (condErr) return condErr;
        const shapeErr = checkConditionShape(cond, i + 1, 'SinonSi');
        if (shapeErr) return shapeErr;
        continue;
      }

      // ── Sinon ────────────────────────────────────────────────────────
      if (l === 'sinon') {
        if (siStack.length === 0)
          return err(i + 1,
            `Ligne ${i + 1} : "Sinon" sans "Si" correspondant.`);
        const top = siStack[siStack.length - 1];
        if (top.hasSinon)
          return err(i + 1,
            `Ligne ${i + 1} : plusieurs "Sinon" dans le même bloc "Si".\n` +
            `Un seul "Sinon" est autorisé par bloc. Utilisez "SinonSi" pour des conditions supplémentaires.`);
        top.hasSinon = true;
        continue;
      }

      // ── FinSi ────────────────────────────────────────────────────────
      if (l === 'finsi') {
        if (siStack.length === 0)
          return err(i + 1,
            `Ligne ${i + 1} : "FinSi" sans "Si" correspondant.`);
        siStack.pop();
        continue;
      }

      // ── Pour … De … A … Faire ────────────────────────────────────────
      if (/^pour\b/i.test(raw)) {
        if (!/\bde\b/i.test(raw))
          return err(i + 1,
            `Ligne ${i + 1} : "Pour" doit contenir "De".\n` +
            `Syntaxe : Pour compteur De valeurDébut A valeurFin Faire`);
        if (!/^pour\s+\w+\s+de\b/i.test(raw))
          return err(i + 1,
            `Ligne ${i + 1} : variable compteur manquante dans "Pour".\n` +
            `Syntaxe : Pour i De 1 A N Faire  (i est le compteur)`);
        if (!/\ba\b|à/i.test(raw))
          return err(i + 1,
            `Ligne ${i + 1} : "Pour" doit contenir "A" (borne supérieure).\n` +
            `Syntaxe : Pour i De 1 A N Faire`);
        if (!/\bfaire\b/i.test(raw))
          return err(i + 1,
            `Ligne ${i + 1} : "Pour" doit se terminer par "Faire".\n` +
            `Syntaxe : Pour i De 1 A N Faire`);
        // Check counter + bound expressions for undeclared variables
        const pm = raw.match(/pour\s+(\w+)\s+de\s+(.+?)\s+a\s+(.+?)(?:\s+pas\s+(.+?))?\s+faire/i);
        if (pm) {
          const counter = pm[1];
          if (!declaredVars.has(counter))
            return err(i + 1,
              `Ligne ${i + 1} : variable compteur '${counter}' non déclarée.\n` +
              `Vérifiez l'orthographe et la casse — les majuscules sont importantes ("A" ≠ "a").\n` +
              `Cette variable n'a pas été déclarée dans le bloc "Var". Ajoutez-la avec son type (ex. : x : Entier).`);
          const fromErr = checkUndeclared(pm[2], i + 1);
          if (fromErr) return fromErr;
          const toErr   = checkUndeclared(pm[3], i + 1);
          if (toErr) return toErr;
          if (pm[4]) {
            const stepErr = checkUndeclared(pm[4], i + 1);
            if (stepErr) return stepErr;
          }
        }
        pourDepth++;
        continue;
      }

      // ── FinPour ──────────────────────────────────────────────────────
      if (l === 'finpour') {
        if (pourDepth === 0)
          return err(i + 1,
            `Ligne ${i + 1} : "FinPour" sans "Pour" correspondant.`);
        pourDepth--;
        continue;
      }

      // ── TantQue … Faire ──────────────────────────────────────────────
      if (/^tantque\b/i.test(raw)) {
        if (!/\bfaire\b/i.test(raw))
          return err(i + 1,
            `Ligne ${i + 1} : "TantQue" doit se terminer par "Faire".\n` +
            `Syntaxe : TantQue <condition> Faire`);
        const cond = raw.match(/^tantque\s+(.*?)\s+faire\s*$/i)?.[1]?.trim() ?? '';
        if (!cond)
          return err(i + 1,
            `Ligne ${i + 1} : condition manquante dans "TantQue".\n` +
            `Exemple : TantQue x > 0 Faire`);
        const condErr = checkUndeclared(cond, i + 1);
        if (condErr) return condErr;
        const shapeErr = checkConditionShape(cond, i + 1, 'TantQue');
        if (shapeErr) return shapeErr;
        tantqueDepth++;
        continue;
      }

      // ── FinTantQue ───────────────────────────────────────────────────
      if (l === 'fintantque') {
        if (tantqueDepth === 0)
          return err(i + 1,
            `Ligne ${i + 1} : "FinTantQue" sans "TantQue" correspondant.`);
        tantqueDepth--;
        continue;
      }

      // ── Sortir ───────────────────────────────────────────────────────
      if (l === 'sortir') continue;

      // ── Répéter / Jusqu'à (unsupported) ──────────────────────────────
      if (/^r[eé]p[eé]ter\b/i.test(raw))
        return err(i + 1,
          `Ligne ${i + 1} : "Répéter" n'est pas supporté par ce visualiseur.\n` +
          `Utilisez "TantQue <condition> Faire … FinTantQue" à la place.`);
      if (/^jusqu['']?\s*[aà]\b/i.test(raw))
        return err(i + 1,
          `Ligne ${i + 1} : "Jusqu'à" n'est pas supporté.\n` +
          `Utilisez "TantQue <condition> Faire … FinTantQue" à la place.`);

      // ── Unknown instruction ───────────────────────────────────────────
      const firstWord = raw.split(/[\s(]/)[0];
      return err(i + 1,
        `Ligne ${i + 1} : instruction inconnue "${firstWord}".\n` +
        `Instructions valides : Ecrire( ), Lire( ), Si/SinonSi/Sinon/FinSi, ` +
        `Pour/FinPour, TantQue/FinTantQue, <- (affectation), Sortir.`);
    }

    // ── Unclosed blocks ───────────────────────────────────────────────────
    if (siStack.length > 0)
      return err(0,
        `Bloc "Si" non fermé : il manque ${siStack.length === 1 ? '"FinSi"' : `${siStack.length} × "FinSi"`}.`);
    if (pourDepth > 0)
      return err(0,
        `Boucle "Pour" non fermée : il manque ${pourDepth === 1 ? '"FinPour"' : `${pourDepth} × "FinPour"`}.`);
    if (tantqueDepth > 0)
      return err(0,
        `Boucle "TantQue" non fermée : il manque ${tantqueDepth === 1 ? '"FinTantQue"' : `${tantqueDepth} × "FinTantQue"`}.`);

    return { valid: true, error: null };

  } catch (e: any) {
    return { valid: false, error: e.message };
  }
}

function err(line: number, msg: string): SyntaxResult {
  return { valid: false, error: msg, line };
}

// ---------------------------------------------------------------------------
// Assignment type validation
// ---------------------------------------------------------------------------

/**
 * Checks that `value` (the result of evaluating an RHS expression) is
 * compatible with the declared type of the LHS variable.
 * Throws a descriptive French error if the types don't match.
 */
function validateAssignment(
  value: any,
  declaredType: string,
  varName: string,
  lineNo: number,
): void {
  const vt = typeof value;

  switch (declaredType) {
    case TYPES.ENTIER:
      if (vt !== 'number' || !Number.isInteger(value))
        throw new Error(
          `Ligne ${lineNo} : type incompatible — la variable '${varName}' est de type Entier, ` +
          `mais la valeur affectée est ${
            vt === 'string'  ? `une Chaîne ("${value}")` :
            vt === 'boolean' ? `un Booléen (${value ? 'vrai' : 'faux'})` :
                               `un Réel (${value})`
          }.\nEntrez un nombre entier (ex. : 5, -3, 42).`
        );
      break;

    case TYPES.REEL:
      if (vt !== 'number')
        throw new Error(
          `Ligne ${lineNo} : type incompatible — la variable '${varName}' est de type Réel, ` +
          `mais la valeur affectée est ${
            vt === 'string'  ? `une Chaîne ("${value}")` :
            vt === 'boolean' ? `un Booléen (${value ? 'vrai' : 'faux'})` :
                               `"${value}"`
          }.\nEntrez un nombre réel (ex. : 3.14, -2, 0.5).`
        );
      break;

    case TYPES.CHAINE:
      if (vt !== 'string')
        throw new Error(
          `Ligne ${lineNo} : type incompatible — la variable '${varName}' est de type Chaîne, ` +
          `mais la valeur affectée est ${
            vt === 'number'  ? `un nombre (${value})` :
            vt === 'boolean' ? `un Booléen (${value ? 'vrai' : 'faux'})` :
                               `"${value}"`
          }.\nEntrez une chaîne entre guillemets (ex. : "Bonjour").`
        );
      break;

    case TYPES.BOOLEEN:
      if (vt !== 'boolean')
        throw new Error(
          `Ligne ${lineNo} : type incompatible — la variable '${varName}' est de type Booléen, ` +
          `mais la valeur affectée est ${
            vt === 'number'  ? `un nombre (${value})` :
            vt === 'string'  ? `une Chaîne ("${value}")` :
                               `"${value}"`
          }.\nEntrez "vrai" ou "faux".`
        );
      break;

    case TYPES.CARACTERE:
      if (vt !== 'string' || (value as string).length !== 1)
        throw new Error(
          `Ligne ${lineNo} : type incompatible — la variable '${varName}' est de type Caractère ` +
          `(exactement 1 caractère), mais la valeur affectée est ${
            vt === 'string'
              ? `une Chaîne de ${(value as string).length} caractères ("${value}")`
              : vt === 'number'
              ? `un nombre (${value})`
              : `un Booléen (${value ? 'vrai' : 'faux'})`
          }.\nEntrez un seul caractère entre guillemets (ex. : "A", "z", "3").`
        );
      break;
  }
}

// ---------------------------------------------------------------------------
// Value helpers
// ---------------------------------------------------------------------------

export function parseValue(raw: string, expectedType: string | null = null): any {
  const s  = String(raw).trim();
  const sl = s.toLowerCase();

  // ── Boolean literals ────────────────────────────────────────────────────
  if (sl === 'vrai' || sl === 'faux') {
    if (expectedType && expectedType !== TYPES.BOOLEEN)
      throw new Error(
        `Type incompatible : attendu ${typeLabel(expectedType)}, reçu "${s}" (Booléen).\n` +
        typeHint(expectedType)
      );
    return sl === 'vrai';
  }

  // ── Quoted string literal ────────────────────────────────────────────────
  if (s.startsWith('"') && s.endsWith('"')) {
    const str = s.slice(1, -1);
    if (expectedType === TYPES.ENTIER || expectedType === TYPES.REEL || expectedType === TYPES.BOOLEEN)
      throw new Error(
        `Type incompatible : attendu ${typeLabel(expectedType)}, reçu une chaîne "${s}".\n` +
        typeHint(expectedType)
      );
    if (expectedType === TYPES.CARACTERE && str.length !== 1)
      throw new Error(
        `Type incompatible : attendu Caractère (1 seul caractère), reçu "${str}" (${str.length} caractères).\n` +
        `Entrez exactement un caractère (ex. : A, z, 3).`
      );
    return str;
  }

  // ── Numeric value ────────────────────────────────────────────────────────
  if (!isNaN(Number(s)) && s !== '') {
    const n = s.includes('.') ? parseFloat(s) : parseInt(s, 10);
    if (expectedType === TYPES.BOOLEEN)
      throw new Error(
        `Type incompatible : attendu Booléen, reçu "${s}" (nombre).\nEntrez "vrai" ou "faux".`
      );
    if (expectedType === TYPES.ENTIER && !Number.isInteger(n))
      throw new Error(
        `Type incompatible : attendu Entier, reçu "${s}" (nombre décimal).\n` +
        `Entrez un nombre entier (ex. : 5, -3, 42).`
      );
    if (expectedType === TYPES.CARACTERE)
      return s;                                    // digit char is fine for Caractere
    return n;
  }

  // ── Plain unquoted string — only valid for Chaine / Caractere ───────────
  if (expectedType === TYPES.ENTIER)
    throw new Error(
      `Type incompatible : attendu Entier, reçu "${s}".\n` +
      `Entrez un nombre entier (ex. : 5, -3, 42).`
    );
  if (expectedType === TYPES.REEL)
    throw new Error(
      `Type incompatible : attendu Réel, reçu "${s}".\n` +
      `Entrez un nombre réel (ex. : 3.14, -2, 0.5).`
    );
  if (expectedType === TYPES.BOOLEEN)
    throw new Error(
      `Type incompatible : attendu Booléen, reçu "${s}".\nEntrez "vrai" ou "faux".`
    );
  if (expectedType === TYPES.CARACTERE && s.length !== 1)
    throw new Error(
      `Type incompatible : attendu Caractère (1 seul), reçu "${s}" (${s.length} caractères).\n` +
      `Entrez exactement un caractère.`
    );

  return s;   // Chaine or single-char Caractere — valid as-is
}

/** Human-readable type label for error messages */
function typeLabel(t: string): string {
  const map: Record<string, string> = {
    entier: 'Entier', reel: 'Réel', chaine: 'Chaîne',
    caractere: 'Caractère', booleen: 'Booléen',
  };
  return map[t] ?? t;
}

/** Hint telling the user what to enter for a given type */
function typeHint(t: string): string {
  if (t === TYPES.ENTIER)    return 'Entrez un nombre entier (ex. : 5, -3, 42).';
  if (t === TYPES.REEL)      return 'Entrez un nombre réel (ex. : 3.14, -2, 0.5).';
  if (t === TYPES.BOOLEEN)   return 'Entrez "vrai" ou "faux".';
  if (t === TYPES.CARACTERE) return 'Entrez exactement un caractère (ex. : A, z, 3).';
  return 'Entrez une valeur valide.';
}

function defaultValue(type: string): any {
  switch (type) {
    case TYPES.ENTIER:
    case TYPES.REEL:    return 0;
    case TYPES.BOOLEEN: return false;
    default:            return '';
  }
}

function valueType(v: any): string {
  if (typeof v === 'boolean') return TYPES.BOOLEEN;
  if (typeof v === 'number')  return Number.isInteger(v) ? TYPES.ENTIER : TYPES.REEL;
  return TYPES.CHAINE;
}

function assertNoDivisionByZero(expr: string): void {
  const zeroOperand = String.raw`\(?\s*[+-]?0(?:\.0+)?\s*\)?`;
  const directZeroDivisor = new RegExp(String.raw`(?:\/|%)\s*${zeroOperand}(?![\d.])`);
  if (directZeroDivisor.test(expr)) {
    throw new Error('Division par zéro : le dénominateur / diviseur ne peut pas être 0.');
  }
}

// ---------------------------------------------------------------------------
// Expression evaluation
// ---------------------------------------------------------------------------

function evalExpr(expr: string, vars: Record<string, any>): any {
  let e = expr.trim();

  // stash string literals so we don't mess with their contents
  const strings: string[] = [];
  e = e.replace(/"[^"]*"/g, m => { strings.push(m.slice(1, -1)); return `__S${strings.length - 1}__`; });

  e = e.replace(/\bvrai\b/gi, 'true').replace(/\bfaux\b/gi, 'false');

  // substitute variable values
  for (const [k, v] of Object.entries(vars)) {
    e = e.replace(new RegExp('\\b' + k + '\\b', 'g'),
      (typeof v === 'number' && v < 0) ? `(${v})` : JSON.stringify(v));
  }

  e = e.replace(/\bet\b/gi, '&&')
       .replace(/\bou\b/gi, '||')
       .replace(/\bnon\b/gi, '!')
       .replace(/([^=!<>])=([^=])/g, '$1===$2')
       .replace(/==/g, '===')
       .replace(/<>/g, '!==')
       .replace(/\bmod\b/gi, '%')
       .replace(/(\S+)\s+div\s+(\S+)/gi, 'Math.floor($1/$2)')
       .replace(/\^/g, '**')
       .replace(/\bracine\s*\(/gi, 'Math.sqrt(')
       .replace(/\babs\s*\(/gi, 'Math.abs(');

  // restore string literals
  e = e.replace(/__S(\d+)__/g, (_, i) => JSON.stringify(strings[+i]));
  assertNoDivisionByZero(e);

  try { return eval(e); } catch (err: any) {
    if (err instanceof ReferenceError) {
      // Extract the unresolved identifier from the engine's error message.
      // V8:     "x is not defined"
      // Safari: "Can't find variable: x"
      const m = err.message.match(/(\w+) is not defined/i)
             ?? err.message.match(/Can't find variable:\s*(\w+)/i);
      const name = m?.[1] ?? '?';
      throw new Error(
        `variable '${name}' non déclarée.\n` +
        `Vérifiez l'orthographe et la casse — les majuscules sont importantes ("A" ≠ "a").`
      );
    }
    // Any other eval error (e.g. division by zero from a badly-formed
    // sub-expression): return the original text so string Ecrire still works.
    return expr;
  }
}

export function evalCondPreview(cond: string, vars: Record<string, any>): boolean | null {
  try { return evalCond(cond, vars); } catch { return null; }
}

function evalCond(cond: string, vars: Record<string, any>): boolean {
  let e = cond.trim();

  // Stash string literals so their content is never matched as variable names
  // or keyword replacements (mirrors the same technique in evalExpr).
  const strings: string[] = [];
  e = e.replace(/"[^"]*"/g, m => { strings.push(m.slice(1, -1)); return `__S${strings.length - 1}__`; });

  for (const [k, v] of Object.entries(vars)) {
    if (v !== null && v !== undefined) {
      const rep = (typeof v === 'number' && v < 0) ? `(${v})` : JSON.stringify(v);
      e = e.replace(new RegExp('\\b' + k + '\\b', 'g'), rep);
    }
  }
  e = e.replace(/\bvrai\b/gi, 'true').replace(/\bfaux\b/gi, 'false')
       .replace(/==/g, '===').replace(/([^=!<>])=([^=])/g, '$1===$2')
       .replace(/<>/g, '!==')
       .replace(/\bmod\b/gi, '%').replace(/(\S+)\s+div\s+(\S+)/gi, 'Math.floor($1/$2)')
       .replace(/\bet\b/gi, '&&').replace(/\bou\b/gi, '||').replace(/\bnon\b/gi, '!');

  // Restore string literals
  e = e.replace(/__S(\d+)__/g, (_, i) => JSON.stringify(strings[+i]));
  assertNoDivisionByZero(e);

  try { return !!eval(e); } catch (err: any) {
    if (err instanceof ReferenceError) {
      const m = err.message.match(/(\w+) is not defined/i)
             ?? err.message.match(/Can't find variable:\s*(\w+)/i);
      const name = m?.[1] ?? '?';
      throw new Error(
        `variable '${name}' non déclarée dans la condition.\n` +
        `Vérifiez l'orthographe et la casse — les majuscules sont importantes ("A" ≠ "a").`
      );
    }
    if (err instanceof SyntaxError) {
      throw new Error(
        `condition mal formée : "${cond}".\n` +
        `Vérifiez que les opérandes sont séparés par un opérateur (<, >, <=, >=, =, <>) ` +
        `et que ET / OU / Non sont utilisés correctement.`
      );
    }
    return false;
  }
}

// ---------------------------------------------------------------------------
// Block-structure helpers
// ---------------------------------------------------------------------------

function blockEnd(lines: string[], from: number, openKw: string, closeKw: string): number {
  let depth = 1;
  for (let i = from + 1; i < lines.length; i++) {
    const l = lines[i].trim().toLowerCase().replace(/;$/, '');
    if (l.startsWith(openKw + ' ') || l.startsWith(openKw + '(')) depth++;
    if (l === closeKw) { depth--; if (depth === 0) return i; }
  }
  return lines.length - 1;
}

type BranchKind = 'si' | 'sinonsi' | 'sinon' | 'end';
interface Branch { kind: BranchKind; idx: number; cond?: string }

function parseBranches(lines: string[], siIdx: number, siEnd: number): Branch[] {
  const branches: Branch[] = [];
  const firstCond = lines[siIdx].trim().match(/si\s+(.*?)\s+alors/i)?.[1];
  branches.push({ kind: 'si', idx: siIdx, cond: firstCond });

  let depth = 0;
  for (let i = siIdx + 1; i < siEnd; i++) {
    const lo = lines[i].trim().toLowerCase().replace(/;$/, '');
    if (lo.startsWith('si ') && lo.includes(' alors')) depth++;
    else if (lo === 'finsi') depth--;
    else if (depth === 0) {
      if (lo.startsWith('sinonsi ') && lo.includes(' alors')) {
        const cond = lines[i].trim().match(/sinonsi\s+(.*?)\s+alors/i)?.[1];
        branches.push({ kind: 'sinonsi', idx: i, cond });
      } else if (lo === 'sinon') {
        branches.push({ kind: 'sinon', idx: i });
      }
    }
  }
  branches.push({ kind: 'end', idx: siEnd });
  return branches;
}

// ---------------------------------------------------------------------------
// Ecrire output formatter
// ---------------------------------------------------------------------------

function formatEcrire(content: string, vars: Record<string, any>): string {
  const parts: string[] = [];
  let cur = '', inStr = false;
  for (const ch of content) {
    if (ch === '"') { inStr = !inStr; cur += ch; }
    else if (ch === ',' && !inStr) { parts.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());

  return parts.map(p => {
    const t = p.trim();
    if (t.startsWith('"') && t.endsWith('"')) return t.slice(1, -1);
    return String(evalExpr(t, vars));
  }).join(' ');
}

// ---------------------------------------------------------------------------
// Line executor
// ---------------------------------------------------------------------------

const MAX_ITERATIONS = 100_000;

export type OnStep = (lineIdx: number, vars: Record<string, any>, types: Record<string, string>) => Promise<void>;

async function execLines(
  lines: string[],
  start: number,
  end: number,
  vars: Record<string, any>,
  types: Record<string, string>,
  out: string[],
  getInput: (p: string) => Promise<string>,
  onOut?: (s: string) => void,
  onStep?: OnStep,
): Promise<void> {

  const push = (s: string) => { out.push(s); onOut?.(s); };

  // Re-throws any error from evalExpr / evalCond with the current line number
  // prepended, unless the message already carries "Ligne N" context.
  const withLine = (ex: any, lineNo: number): never => {
    const msg = ex?.message ?? String(ex);
    if (/^Ligne \d+/.test(msg)) throw ex;
    throw new Error(`Ligne ${lineNo} : ${msg}`);
  };

  for (let i = start; i <= end; i++) {
    const raw  = lines[i].trim().replace(/;$/, '');
    if (!raw || raw.startsWith('//')) continue;
    const lo   = raw.toLowerCase();

    if (onStep) await onStep(i, { ...vars }, { ...types });

    // ── assignment  var <- expr ───────────────────────────────────────────
    if (raw.includes('<-')) {
      const idx = raw.indexOf('<-');
      const varName = raw.slice(0, idx).trim();
      const expr    = raw.slice(idx + 2).trim().replace(/;$/, '');
      if (!types.hasOwnProperty(varName))
        throw new Error(`Ligne ${i + 1} : variable '${varName}' non déclarée.\nVérifiez qu'elle est bien déclarée dans le bloc "Var".`);
      let result: any;
      try { result = evalExpr(expr, vars); }
      catch (ex) { withLine(ex, i + 1); }
      // ── Type check: the computed value must match the declared type ──────
      try { validateAssignment(result, types[varName], varName, i + 1); }
      catch (ex) { withLine(ex, i + 1); }
      vars[varName] = result;
      continue;
    }

    // ── Lire ─────────────────────────────────────────────────────────────
    if (/^lire\s*\(/i.test(raw)) {
      const inner = raw.match(/lire\s*\(\s*(.*?)\s*\)/i)?.[1] ?? '';
      for (const vn of inner.split(',').map(s => s.trim())) {
        if (!vn) continue;
        if (!types.hasOwnProperty(vn))
          throw new Error(`Ligne ${i + 1} : variable '${vn}' non déclarée.\nVérifiez qu'elle est bien déclarée dans le bloc "Var".`);
        const t    = types[vn];
        const resp = await getInput(`Entrez ${vn}|${t}`);
        try { vars[vn] = parseValue(resp, t); }
        catch (ex) { withLine(ex, i + 1); }
      }
      continue;
    }

    // ── Ecrire ───────────────────────────────────────────────────────────
    if (/^ecrire\s*\(/i.test(raw)) {
      const inner = raw.match(/ecrire\s*\((.*)\)/i)?.[1] ?? '';
      try { push(formatEcrire(inner, vars)); }
      catch (ex) { withLine(ex, i + 1); }
      continue;
    }

    // ── Si / SinonSi / Sinon / FinSi ────────────────────────────────────
    if (/^si\s/i.test(raw) && /\balors\b/i.test(raw)) {
      const siEnd    = blockEnd(lines, i, 'si', 'finsi');
      const branches = parseBranches(lines, i, siEnd);
      let done = false;
      for (let b = 0; b < branches.length - 1; b++) {
        const br   = branches[b];
        const next = branches[b + 1];
        if ((br.kind === 'si' || br.kind === 'sinonsi') && !done && br.cond) {
          let condResult: boolean;
          try { condResult = evalCond(br.cond, vars); }
          catch (ex) { withLine(ex, br.idx + 1); }
          if (condResult!) {
            await execLines(lines, br.idx + 1, next.idx - 1, vars, types, out, getInput, onOut, onStep);
            done = true;
          }
        } else if (br.kind === 'sinon' && !done) {
          await execLines(lines, br.idx + 1, next.idx - 1, vars, types, out, getInput, onOut, onStep);
          done = true;
        }
      }
      i = siEnd;
      continue;
    }

    // ── Pour … De … A … [Pas …] Faire ───────────────────────────────────
    if (/^pour\s/i.test(raw) && /\bfaire\b/i.test(raw)) {
      const m = raw.match(/pour\s+(\w+)\s+de\s+(.+?)\s+a\s+(.+?)(?:\s+pas\s+(.+?))?\s+faire/i);
      if (!m) throw new Error(`Syntaxe "Pour" invalide à la ligne ${i + 1}`);
      const vn = m[1];
      let from_: number, to_: number, step_: number;
      try {
        from_ = Number(evalExpr(m[2], vars));
        to_   = Number(evalExpr(m[3], vars));
        step_ = m[4] ? Number(evalExpr(m[4], vars)) : 1;
      } catch (ex) { withLine(ex, i + 1); }
      const loopEnd = blockEnd(lines, i, 'pour', 'finpour');
      let iters = 0;
      for (let v = from_!; step_! > 0 ? v <= to_! : v >= to_!; v += step_!) {
        if (++iters > MAX_ITERATIONS) throw new Error('Boucle infinie détectée');
        vars[vn] = v;
        await execLines(lines, i + 1, loopEnd - 1, vars, types, out, getInput, onOut, onStep);
      }
      i = loopEnd;
      continue;
    }

    // ── TantQue … Faire ─────────────────────────────────────────────────
    if (/^tantque\s/i.test(raw) && /\bfaire\b/i.test(raw)) {
      const cond    = raw.match(/tantque\s+(.*?)\s+faire/i)?.[1] ?? '';
      const loopEnd = blockEnd(lines, i, 'tantque', 'fintantque');
      let iters = 0;
      // Condition must be re-evaluated each iteration (vars change inside the body).
      while (true) {
        let condResult: boolean;
        try { condResult = evalCond(cond, vars); } catch (ex) { withLine(ex, i + 1); }
        if (!condResult!) break;
        if (++iters > MAX_ITERATIONS) throw new Error('Boucle infinie détectée');
        await execLines(lines, i + 1, loopEnd - 1, vars, types, out, getInput, onOut, onStep);
      }
      i = loopEnd;
      continue;
    }

    // ── Sortir ───────────────────────────────────────────────────────────
    if (lo === 'sortir') break;
  }
}

// ---------------------------------------------------------------------------
// Public execution API
// ---------------------------------------------------------------------------

export interface ExecutionResult {
  output: string[];
  variables: Record<string, { value: any; type: string }>;
  error: string | null;
  isFinished: boolean;
}

export async function executeAlgorithm(
  code: string,
  onInput: (prompt: string) => Promise<string>,
  onOutput?: (text: string) => void,
  onStep?: OnStep,
): Promise<ExecutionResult> {
  const output: string[] = [];
  const vars:   Record<string, any>    = {};
  const types:  Record<string, string> = {};

  const lines = code.split('\n');

  let inVar = false, inConst = false, debutIdx = -1;

  for (let i = 0; i < lines.length; i++) {
    const raw   = lines[i].trim().replace(/;$/, '');
    if (!raw || raw.startsWith('//')) continue;
    const rawLo = raw.toLowerCase();

    if (rawLo === 'var' || rawLo === 'variable')    { inVar = true;  inConst = false; continue; }
    if (rawLo === 'const' || rawLo === 'constante') { inConst = true; inVar  = false; continue; }
    if (rawLo === 'debut' || rawLo === 'début')     { debutIdx = i; break; }

    if (inVar) {
      // "a, b, c : entier"
      const parts = raw.split(':');
      if (parts.length === 2) {
        const names  = parts[0].split(',').map(s => s.trim()).filter(Boolean);
        const t      = parts[1].trim().replace(/;$/, '');
        const mapped = normaliseType(t);
        for (const n of names) { vars[n] = defaultValue(mapped); types[n] = mapped; }
      }
    }

    if (inConst) {
      const m = raw.match(/^(\w+)\s*=\s*(.+)$/);
      if (m) {
        const v = parseValue(m[2]);
        vars[m[1]]  = v;
        types[m[1]] = valueType(v);
      }
    }
  }

  if (debutIdx === -1) throw new Error('Mot-clé "Debut" introuvable');

  const finIdx = lines.findIndex((l, i) => i > debutIdx && l.trim().toLowerCase().replace(/;$/, '') === 'fin');
  if (finIdx === -1) throw new Error('Mot-clé "Fin" introuvable');

  const push = (s: string) => { output.push(s); onOutput?.(s); };

  await execLines(lines, debutIdx + 1, finIdx - 1, vars, types, output, onInput, onOutput, onStep);

  push('=== Terminé ===');

  const result: Record<string, { value: any; type: string }> = {};
  for (const [k, v] of Object.entries(vars))
    result[k] = { value: v, type: types[k] ?? valueType(v) };

  return { output, variables: result, error: null, isFinished: true };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function normaliseType(t: string): string {
  const tl = t.trim().toLowerCase();
  const map: Record<string, string> = {
    'réel': 'reel', 'chaîne': 'chaine', 'caractère': 'caractere', 'booléen': 'booleen',
  };
  return map[tl] ?? tl;
}
