export type QuestionType = 'mcq' | 'short' | 'fill' | 'tf' | 'calc';

export interface QuestionContext {
  before: string;
  target: string;
  after: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  answer: string;
  options?: string[];
  context?: QuestionContext;
  explanation?: string;
}

export interface Source {
  id: string;
  name: string;
  text: string;
  added: number;
}

export interface HistoryRecord {
  id: string;
  date: number;
  modes: QuestionType[];
  total: number;
  correct: number;
  incorrect: number;
  skipped: number;
  questions: HistoryQuestion[];
}

export interface HistoryQuestion {
  prompt: string;
  answer: string;
  type: QuestionType;
  user: string;
  correct: boolean;
  skipped: boolean;
  rated: number;
}

export interface FlashCard {
  ease: number;
  interval: number;
  due: number;
  reps: number;
}

export interface AppStore {
  theme: 'dark' | 'light';
  sources: Source[];
  selectedSourceIds: string[];
  selectedSectionIds: Record<string, number[]>;
  favorites: Question[];
  history: HistoryRecord[];
  flash: Record<string, FlashCard>;
  apiKey: string;
  aiModel: string;
}

export interface SessionState {
  questions: Question[];
  index: number;
  correct: number;
  incorrect: number;
  skipped: number;
  answered: Array<{ user: string; correct: boolean; skipped: boolean; rated: number } | null>;
}
