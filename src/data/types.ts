export interface LessonType {
  id: string;
  number: number;
  titleKey: string;
  subtitle: string;
  duration: number;
  icon: string;
  tags: string[];
  concepts: ConceptType[];
  examples: string[];
}

export interface ConceptType {
  title: string;
  content: string;
  code?: string;
  syntax?: string;
  example?: string;
  note?: string;
  table?: { headers: string[]; rows: string[][] };
  variant?: 'info' | 'warning' | 'success' | 'tip';
}

export interface Exercise {
  id: string;
  title: string;
  type: 'mcq' | 'fill-blanks' | 'trace' | 'predict' | 'free-code' | 'bug-fix' | 'problem';
  difficulty: 'facile' | 'moyen' | 'difficile';
  concept: string;
  tags: string[];
  question: string;
  options?: string[];
  correctAnswer?: string | number | string[];
  blanks?: { id: string; answer: string }[];
  template?: string;
  initialValues?: Record<string, number>;
  algorithm?: string;
  explanation?: string;
  estimatedMinutes: number;
  // Problem-type specific
  objective?: string;
  constraints?: string[];
  starterCode?: string;
  solution?: string;
  // Bug-fix–type specific
  /** The broken code shown to the student (with ≥1 bug to find). */
  buggyCode?: string;
  /** Short hint about where to look — revealed on demand. */
  bugHint?: string;
}

export interface AlgorithmExample {
  id: string;
  title: string;
  category: 'sequentielle' | 'selective';
  code: string;
  description: string;
}