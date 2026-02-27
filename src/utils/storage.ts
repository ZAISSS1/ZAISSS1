export interface QuizStat {
  correct: number;
  incorrect: number;
  lastAttempt: number; // timestamp
}

export interface QuizHistory {
  [questionId: string]: QuizStat;
}

const STORAGE_KEY = 'quiz_history_v1';

export const getHistory = (): QuizHistory => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : {};
  } catch (e) {
    console.error('Failed to load history', e);
    return {};
  }
};

export const saveHistory = (questionId: string, isCorrect: boolean) => {
  try {
    const history = getHistory();
    const stat = history[questionId] || { correct: 0, incorrect: 0, lastAttempt: 0 };
    
    if (isCorrect) {
      stat.correct += 1;
    } else {
      stat.incorrect += 1;
    }
    stat.lastAttempt = Date.now();
    
    history[questionId] = stat;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (e) {
    console.error('Failed to save history', e);
  }
};

export const getQuestionStat = (questionId: string) => {
  const history = getHistory();
  return history[questionId] || null;
};

export const clearHistory = () => {
  localStorage.removeItem(STORAGE_KEY);
};
