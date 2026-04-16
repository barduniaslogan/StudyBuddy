/**
 * Session context — holds the in-progress quiz/flash state so it's accessible
 * across all screens without prop-drilling.
 */
import React, { createContext, useContext, useState } from 'react';
import { Question, SessionState } from '../utils/types';

interface SessionContextType {
  questions: Question[];
  setQuestions: (qs: Question[]) => void;
  session: SessionState;
  startSession: (qs: Question[]) => void;
  recordAnswer: (idx: number, user: string, correct: boolean, skipped: boolean) => void;
  recordRating: (idx: number, rated: number) => void;
}

const SessionContext = createContext<SessionContextType | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [session, setSession] = useState<SessionState>({
    questions: [],
    index: 0,
    correct: 0,
    incorrect: 0,
    skipped: 0,
    answered: [],
  });

  function startSession(qs: Question[]) {
    setSession({ questions: qs, index: 0, correct: 0, incorrect: 0, skipped: 0, answered: qs.map(() => null) });
  }

  function recordAnswer(idx: number, user: string, correct: boolean, skipped: boolean) {
    setSession((prev) => {
      const answered = [...prev.answered];
      answered[idx] = { user, correct, skipped, rated: 0 };
      return {
        ...prev,
        correct: prev.correct + (correct && !skipped ? 1 : 0),
        incorrect: prev.incorrect + (!correct && !skipped ? 1 : 0),
        skipped: prev.skipped + (skipped ? 1 : 0),
        answered,
      };
    });
  }

  function recordRating(idx: number, rated: number) {
    setSession((prev) => {
      const answered = [...prev.answered];
      if (answered[idx]) answered[idx] = { ...answered[idx]!, rated };
      return { ...prev, answered };
    });
  }

  return (
    <SessionContext.Provider value={{ questions, setQuestions, session, startSession, recordAnswer, recordRating }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}
