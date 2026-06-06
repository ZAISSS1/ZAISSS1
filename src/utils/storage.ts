export interface QuizStat {
  correct: number;
  incorrect: number;
  lastAttempt: number; // timestamp
  lastResult?: boolean; // true for correct, false for incorrect
  isFavorite?: boolean;
  isHard?: boolean; // Manually marked as "frequently wrong" or "hard"
  isEasy?: boolean; // Manually marked as "easy" (skip in future)
  isBoss?: boolean; // Marked as "boss" (wrong in hard tests)
  isBrainless?: boolean; // Manually marked as "brainless" (too easy, skip from easy bank)
}

export interface QuizHistory {
  [questionId: string]: QuizStat;
}

export interface DailyStats {
  [date: string]: number; // date string (YYYY-MM-DD) -> wrong count
}

const STORAGE_KEY = 'quiz_history_v1';
const DAILY_STATS_KEY = 'quiz_daily_stats_v1';

export const getHistory = (): QuizHistory => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : {};
  } catch (e) {
    console.error('Failed to load history', e);
    return {};
  }
};

export const getDailyStats = (): DailyStats => {
  try {
    const data = localStorage.getItem(DAILY_STATS_KEY);
    return data ? JSON.parse(data) : {};
  } catch (e) {
    console.error('Failed to load daily stats', e);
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
      
      // Update daily stats
      const dailyStats = getDailyStats();
      const today = new Date().toISOString().split('T')[0];
      dailyStats[today] = (dailyStats[today] || 0) + 1;
      localStorage.setItem(DAILY_STATS_KEY, JSON.stringify(dailyStats));
    }
    stat.lastAttempt = Date.now();
    stat.lastResult = isCorrect;
    
    history[questionId] = stat;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (e) {
    console.error('Failed to save history', e);
  }
};

export const toggleFavorite = (questionId: string) => {
  try {
    const history = getHistory();
    const stat = history[questionId] || { correct: 0, incorrect: 0, lastAttempt: 0 };
    stat.isFavorite = !stat.isFavorite;
    history[questionId] = stat;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    return stat.isFavorite;
  } catch (e) {
    console.error('Failed to toggle favorite', e);
    return false;
  }
};

export const toggleHard = (questionId: string) => {
  try {
    const history = getHistory();
    const stat = history[questionId] || { correct: 0, incorrect: 0, lastAttempt: 0 };
    stat.isHard = !stat.isHard;
    history[questionId] = stat;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    return stat.isHard;
  } catch (e) {
    console.error('Failed to toggle hard', e);
    return false;
  }
};

export const toggleBrainless = (questionId: string) => {
  try {
    const history = getHistory();
    const stat = history[questionId] || { correct: 0, incorrect: 0, lastAttempt: 0 };
    stat.isBrainless = !stat.isBrainless;
    history[questionId] = stat;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    return stat.isBrainless;
  } catch (e) {
    console.error('Failed to toggle brainless', e);
    return false;
  }
};

export const markAsBoss = (questionIds: string[]) => {
  try {
    const history = getHistory();
    questionIds.forEach(id => {
      const stat = history[id] || { correct: 0, incorrect: 0, lastAttempt: 0 };
      stat.isBoss = true;
      history[id] = stat;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (e) {
    console.error('Failed to mark as boss', e);
  }
};

export const unmarkBoss = (questionIds: string[]) => {
  try {
    const history = getHistory();
    questionIds.forEach(id => {
      if (history[id]) {
        history[id].isBoss = false;
        if (!history[id].isFavorite && !history[id].isHard && !history[id].isEasy && !history[id].isBrainless && history[id].correct === 0 && history[id].incorrect === 0) {
          delete history[id];
        }
      }
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (e) {
    console.error('Failed to unmark as boss', e);
  }
};

export const toggleEasy = (questionId: string) => {
  try {
    const history = getHistory();
    const stat = history[questionId] || { correct: 0, incorrect: 0, lastAttempt: 0 };
    stat.isEasy = !stat.isEasy;
    history[questionId] = stat;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    return stat.isEasy;
  } catch (e) {
    console.error('Failed to toggle easy', e);
    return false;
  }
};

export const resetEasyStatus = (questionIds: string[]) => {
  try {
    const history = getHistory();
    let changed = false;
    questionIds.forEach(id => {
      if (history[id] && history[id].isEasy) {
        history[id].isEasy = false;
        changed = true;
      }
    });
    if (changed) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    }
  } catch (e) {
    console.error('Failed to reset easy status', e);
  }
};

export const getQuestionStat = (questionId: string) => {
  const history = getHistory();
  return history[questionId] || null;
};

export const resetQuestionsHistory = (questionIds: string[]) => {
  try {
    const history = getHistory();
    questionIds.forEach(id => {
      if (history[id]) {
        // Preserve manual flags, reset stats and auto flags
        history[id] = {
          ...history[id],
          correct: 0,
          incorrect: 0,
          lastAttempt: 0,
          lastResult: undefined
        };
        // If no flags are set, we can delete the entry to clean up
        if (!history[id].isFavorite && !history[id].isHard && !history[id].isEasy && !history[id].isBoss && !history[id].isBrainless) {
          delete history[id];
        }
      }
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (e) {
    console.error('Failed to reset questions history', e);
  }
};

export const clearHistory = () => {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(DAILY_STATS_KEY);
  localStorage.removeItem('quiz_last_session_v1');
  localStorage.removeItem('real_test_history_v1');
};

const LAST_SESSION_KEY = 'quiz_last_session_v1';

export const getLastSessionQuestions = (bank: string): string[] => {
  try {
    const data = localStorage.getItem(LAST_SESSION_KEY);
    const sessions = data ? JSON.parse(data) : {};
    return sessions[bank] || [];
  } catch (e) {
    console.error('Failed to load last session', e);
    return [];
  }
};

export const saveLastSessionQuestions = (bank: string, questionIds: string[]) => {
  try {
    const data = localStorage.getItem(LAST_SESSION_KEY);
    const sessions = data ? JSON.parse(data) : {};
    sessions[bank] = questionIds;
    localStorage.setItem(LAST_SESSION_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.error('Failed to save last session', e);
  }
};

export interface RealTestRecord {
  testId: number;
  score: number;
  total: number;
  accuracy: number;
  date: number; // timestamp
}

export const getRealTestHistory = (): RealTestRecord[] => {
  try {
    const data = localStorage.getItem('real_test_history_v1');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to load real test history', e);
    return [];
  }
};

export const saveRealTestResult = (testId: number, score: number, total: number) => {
  try {
    const history = getRealTestHistory();
    const accuracy = Math.round((score / total) * 100);
    history.push({
      testId,
      score,
      total,
      accuracy,
      date: Date.now()
    });
    localStorage.setItem('real_test_history_v1', JSON.stringify(history));
  } catch (e) {
    console.error('Failed to save real test result', e);
  }
};

export const resetRealTestProgress = () => {
  try {
    localStorage.removeItem('real_test_history_v1');
    localStorage.removeItem('real_test_order_v2');
  } catch (e) {
    console.error('Failed to reset real test progress', e);
  }
};

export const resetRealTestHistoryForTest = (testId: number) => {
  try {
    const history = getRealTestHistory();
    const newHistory = history.filter(h => h.testId !== testId);
    localStorage.setItem('real_test_history_v1', JSON.stringify(newHistory));
  } catch (e) {
    console.error('Failed to reset real test history for test', e);
  }
};

export const getEasyBankTestHistory = (): RealTestRecord[] => {
  try {
    const data = localStorage.getItem('easy_bank_test_history_v1');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to load easy bank test history', e);
    return [];
  }
};

export const saveEasyBankTestResult = (testId: number, score: number, total: number) => {
  try {
    const history = getEasyBankTestHistory();
    const accuracy = Math.round((score / total) * 100);
    history.push({
      testId,
      score,
      total,
      accuracy,
      date: Date.now()
    });
    localStorage.setItem('easy_bank_test_history_v1', JSON.stringify(history));
  } catch (e) {
    console.error('Failed to save easy bank test result', e);
  }
};

export const resetEasyBankTestHistoryForTest = (testId: number) => {
  try {
    const history = getEasyBankTestHistory();
    const newHistory = history.filter(h => h.testId !== testId);
    localStorage.setItem('easy_bank_test_history_v1', JSON.stringify(newHistory));
  } catch (e) {
    console.error('Failed to reset easy bank test history for test', e);
  }
};

export const getRealTestOrder = (allQuestionIds: string[]): string[] => {
  try {
    const data = localStorage.getItem('real_test_order_v2');
    if (data) {
      const parsed = JSON.parse(data);
      if (parsed.length === allQuestionIds.length) {
        return parsed;
      }
    }
    // Generate new order
    const shuffled = [...allQuestionIds].sort(() => Math.random() - 0.5);
    localStorage.setItem('real_test_order_v2', JSON.stringify(shuffled));
    return shuffled;
  } catch (e) {
    console.error('Failed to load/save real test order', e);
    return allQuestionIds;
  }
};
