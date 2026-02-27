export interface Question {
  id: string;
  answer: string;
  question: string;
  category?: string;
  type: 'choice' | 'true-false';
  options?: string[];
  imageUrl?: string;
  signData?: {
    type: 'circle' | 'triangle' | 'inverted-triangle' | 'octagon' | 'square' | 'diamond';
    text: string;
    color: string; // 'red' | 'blue' | 'yellow' | 'orange' | 'white'
    border?: string; // 'red' | 'black' | 'white' | 'none'
    icon?: string;
    slash?: boolean;
  };
  description?: string;
}

export interface QuizState {
  currentQuestionIndex: number;
  score: number;
  answers: Record<string, string>; // questionId -> userAnswer
  isFinished: boolean;
}

export type UserRole = 'admin' | 'user' | 'test';

export interface User {
  username: string;
  password?: string; // Optional when retrieving for display
  role: UserRole;
  isActive: boolean;
  lastLogin?: number;
}
