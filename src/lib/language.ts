/**
 * Central pseudocode language definition.
 * Used by the editor (Visualiseur), course code blocks, and exercise evaluator.
 *
 * Syntax modelled on the Algofx / IO2005 French pseudocode standard:
 *   Algorithme nom;
 *   Var  nom : Type;
 *   Const  NOM = valeur;
 *   Debut  ... instructions ...  Fin
 *
 * Assignment  : <-
 * I/O         : Lire(var);  Ecrire(expr, ...);
 * Conditions  : Si cond Alors ... SinonSi cond Alors ... Sinon ... FinSi
 * For-loop    : Pour i De 1 A n [Pas p] Faire ... FinPour
 * While-loop  : TantQue cond Faire ... FinTantQue
 * Break       : Sortir;
 * Comments    : // text
 */

// ---------------------------------------------------------------------------
// Token types
// ---------------------------------------------------------------------------

export type TokenType =
  | 'keyword'     // structure + control-flow keywords (Algorithme, Si, Pour…)
  | 'type'        // data types (Entier, Reel, Chaine, Booleen, Caractere)
  | 'builtin'     // built-in I/O functions (Lire, Ecrire) + math (Racine, Abs)
  | 'boolean'     // boolean literals (vrai, faux)
  | 'identifier'  // variable / algorithm names
  | 'number'      // numeric literals  42  3.14
  | 'string'      // string literals  "hello"
  | 'assignment'  // assignment arrow  <-
  | 'operator'    // arithmetic / comparison / logical operators
  | 'punctuation' // ; , ( ) :
  | 'comment'     // // …
  | 'whitespace'  // spaces / tabs
  | 'newline'     // \n
  | 'unknown';    // unrecognised character

export interface Token {
  type: TokenType;
  value: string;
  line: number;
  col: number;
}

// ---------------------------------------------------------------------------
// Keyword classification sets  (all comparisons done .toLowerCase())
// ---------------------------------------------------------------------------

const STRUCT_KW = new Set([
  'algorithme', 'var', 'variable', 'const', 'constante', 'debut', 'fin',
]);

const FLOW_KW = new Set([
  'si', 'alors', 'sinonsi', 'sinon', 'finsi',
  'pour', 'de', 'a', 'à', 'pas', 'faire', 'finpour',
  'tantque', 'fintantque', 'sortir',
]);

const TYPE_KW = new Set([
  'entier', 'reel', 'réel', 'chaine', 'chaîne',
  'caractere', 'caractère', 'booleen', 'booléen',
]);

const BUILTIN_KW = new Set([
  'lire', 'ecrire', 'écrire', 'racine', 'puissance', 'abs',
]);

const BOOL_LIT = new Set(['vrai', 'faux']);

const OP_KW = new Set(['et', 'ou', 'non', 'mod', 'div']);

export function classifyWord(word: string): TokenType {
  const l = word.toLowerCase();
  if (STRUCT_KW.has(l)) return 'keyword';
  if (FLOW_KW.has(l))   return 'keyword';
  if (TYPE_KW.has(l))   return 'type';
  if (BUILTIN_KW.has(l)) return 'builtin';
  if (BOOL_LIT.has(l))  return 'boolean';
  if (OP_KW.has(l))     return 'operator';
  return 'identifier';
}

// ---------------------------------------------------------------------------
// Tokenizer
// ---------------------------------------------------------------------------

export function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  let i = 0, line = 1, col = 1;

  while (i < code.length) {
    const ch = code[i];
    const sl = line, sc = col;

    // ── newline ──────────────────────────────────────────────────────────────
    if (ch === '\n') {
      tokens.push({ type: 'newline', value: '\n', line: sl, col: sc });
      line++; col = 1; i++;
      continue;
    }
    if (ch === '\r') { i++; continue; }

    // ── whitespace ───────────────────────────────────────────────────────────
    if (ch === ' ' || ch === '\t') {
      let v = '';
      while (i < code.length && (code[i] === ' ' || code[i] === '\t')) { v += code[i++]; col++; }
      tokens.push({ type: 'whitespace', value: v, line: sl, col: sc });
      continue;
    }

    // ── line comment  // ─────────────────────────────────────────────────────
    if (ch === '/' && code[i + 1] === '/') {
      let v = '';
      while (i < code.length && code[i] !== '\n') { v += code[i++]; col++; }
      tokens.push({ type: 'comment', value: v, line: sl, col: sc });
      continue;
    }

    // ── string literal  "..." ────────────────────────────────────────────────
    if (ch === '"') {
      let v = '"'; i++; col++;
      while (i < code.length && code[i] !== '"' && code[i] !== '\n') { v += code[i++]; col++; }
      if (i < code.length && code[i] === '"') { v += '"'; i++; col++; }
      tokens.push({ type: 'string', value: v, line: sl, col: sc });
      continue;
    }

    // ── assignment  <- ───────────────────────────────────────────────────────
    if (ch === '<' && code[i + 1] === '-') {
      tokens.push({ type: 'assignment', value: '<-', line: sl, col: sc });
      i += 2; col += 2;
      continue;
    }

    // ── two-char operators  <=  >=  <> ──────────────────────────────────────
    if (ch === '<' && code[i + 1] === '=') {
      tokens.push({ type: 'operator', value: '<=', line: sl, col: sc });
      i += 2; col += 2; continue;
    }
    if (ch === '>' && code[i + 1] === '=') {
      tokens.push({ type: 'operator', value: '>=', line: sl, col: sc });
      i += 2; col += 2; continue;
    }
    if (ch === '<' && code[i + 1] === '>') {
      tokens.push({ type: 'operator', value: '<>', line: sl, col: sc });
      i += 2; col += 2; continue;
    }

    // ── single-char operators ────────────────────────────────────────────────
    if ('+-*/%=<>^'.includes(ch)) {
      tokens.push({ type: 'operator', value: ch, line: sl, col: sc });
      i++; col++; continue;
    }

    // ── punctuation ──────────────────────────────────────────────────────────
    if (';,():'.includes(ch)) {
      tokens.push({ type: 'punctuation', value: ch, line: sl, col: sc });
      i++; col++; continue;
    }

    // ── numeric literal ──────────────────────────────────────────────────────
    if (ch >= '0' && ch <= '9') {
      let v = '';
      while (i < code.length && code[i] >= '0' && code[i] <= '9') { v += code[i++]; col++; }
      if (i < code.length && code[i] === '.') {
        v += code[i++]; col++;
        while (i < code.length && code[i] >= '0' && code[i] <= '9') { v += code[i++]; col++; }
      }
      tokens.push({ type: 'number', value: v, line: sl, col: sc });
      continue;
    }

    // ── identifier / keyword (supports accented French letters) ─────────────
    if (/[a-zA-ZÀ-ÿ_]/.test(ch)) {
      let v = '';
      while (i < code.length && /[a-zA-ZÀ-ÿ0-9_]/.test(code[i])) { v += code[i++]; col++; }
      tokens.push({ type: classifyWord(v), value: v, line: sl, col: sc });
      continue;
    }

    // ── unknown ──────────────────────────────────────────────────────────────
    tokens.push({ type: 'unknown', value: ch, line: sl, col: sc });
    i++; col++;
  }

  return tokens;
}

// ---------------------------------------------------------------------------
// HTML syntax highlighter  (dangerouslySetInnerHTML)
// ---------------------------------------------------------------------------

/** Maps each TokenType to a CSS class defined in index.css */
const CSS: Partial<Record<TokenType, string>> = {
  keyword:     'kw',
  type:        'tp',
  builtin:     'bi',
  boolean:     'bl',
  number:      'nm',
  string:      'st',
  assignment:  'as',
  operator:    'op',
  comment:     'cm',
  punctuation: 'pu',
};

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Returns an HTML string with `<span class="...">` wrappers for syntax highlighting.
 * Safe to use with `dangerouslySetInnerHTML` — only angle brackets in the original
 * source are escaped; no user-controlled HTML is injected.
 */
export function highlight(code: string): string {
  const tokens = tokenize(code);
  let html = '';
  for (const tok of tokens) {
    const cls = CSS[tok.type];
    const safe = esc(tok.value);
    html += cls ? `<span class="${cls}">${safe}</span>` : safe;
  }
  return html;
}

// ---------------------------------------------------------------------------
// Public keyword / autocomplete lists
// ---------------------------------------------------------------------------

/** Complete flat list of canonical keywords (PascalCase / title-case). */
export const KEYWORDS: string[] = [
  // Structure
  'Algorithme', 'Var', 'Const', 'Debut', 'Fin',
  // Control flow
  'Si', 'Alors', 'SinonSi', 'Sinon', 'FinSi',
  'Pour', 'De', 'A', 'Pas', 'Faire', 'FinPour',
  'TantQue', 'FinTantQue', 'Sortir',
  // I/O
  'Lire', 'Ecrire',
  // Types
  'Entier', 'Reel', 'Chaine', 'Caractere', 'Booleen',
  // Literals
  'vrai', 'faux',
  // Logical / math operators
  'et', 'ou', 'non', 'mod', 'div',
];

/** Snippet templates for autocomplete / insertion. */
export const SNIPPETS: Record<string, string> = {
  'Si Alors':        'Si  Alors\n    \nFinSi',
  'Si Sinon':        'Si  Alors\n    \nSinon\n    \nFinSi',
  'SinonSi':         'Si  Alors\n    \nSinonSi  Alors\n    \nSinon\n    \nFinSi',
  'Pour Faire':      'Pour i De 1 A n Faire\n    \nFinPour',
  'TantQue Faire':   'TantQue  Faire\n    \nFinTantQue',
  'Lire':            'Lire(variable);',
  'Ecrire':          'Ecrire("message");',
};

/** Canonical algorithm template shown as the editor default. */
export const DEFAULT_TEMPLATE = `Algorithme MonAlgorithme;
Var
    A, B, S : Entier;
Debut
    Ecrire("Entrez A : ");
    Lire(A);
    Ecrire("Entrez B : ");
    Lire(B);
    S <- A + B;
    Ecrire("Somme = ", S);
Fin`;
