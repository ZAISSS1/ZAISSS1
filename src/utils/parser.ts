import { Question } from '../types';

export const parseQuestions = (raw: string, type: 'choice' | 'true-false'): Question[] => {
  const lines = raw.split('\n').map(line => line.trim()).filter(line => line !== '');
  const questions: Question[] = [];
  
  let currentQuestion: Partial<Question> | null = null;
  let questionBuffer: string[] = [];

  const idRegex = /^(\d{3})\s+([0-9XO])/; // Matches "001 3" or "001 X"
  const envRegex = /^[(\uff08](\d)[)\uff09]\s+(\d+)、/; // Matches "(4) 1、" or "（4） 1、"

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let match = line.match(idRegex);
    let isEnvFormat = false;

    if (!match) {
      match = line.match(envRegex);
      isEnvFormat = true;
    }

    if (match) {
      // If we were building a question, save it
      if (currentQuestion) {
        currentQuestion.question = questionBuffer.join('\n');
        // Check if the last line looks like a category ID (e.g., "03")
        const lastLine = questionBuffer[questionBuffer.length - 1];
        if (!isEnvFormat && /^\d{2}$/.test(lastLine)) {
           currentQuestion.category = lastLine;
           currentQuestion.question = questionBuffer.slice(0, -1).join('\n');
        }
        questions.push(currentQuestion as Question);
      }

      // Start new question
      if (isEnvFormat) {
        // match[1] is answer, match[2] is id
        currentQuestion = {
          id: match[2],
          answer: match[1],
          type: type,
        };
      } else {
        // match[1] is id, match[2] is answer
        currentQuestion = {
          id: match[1],
          answer: match[2],
          type: type,
        };
      }
      
      questionBuffer = [];
      
      // If there is text after the ID/Answer on the same line, add it to buffer
      const remainingText = line.substring(match[0].length).trim();
      if (remainingText) {
        questionBuffer.push(remainingText);
      }
    } else {
      if (currentQuestion) {
        if (line.startsWith('IMAGE_URL:')) {
            currentQuestion.imageUrl = line.replace('IMAGE_URL:', '').trim();
        } else if (line.startsWith('SIGN_DATA:')) {
            try {
                currentQuestion.signData = JSON.parse(line.replace('SIGN_DATA:', '').trim());
            } catch (e) {
                console.error('Failed to parse sign data:', e);
            }
        } else if (line.startsWith('DESCRIPTION:')) {
            currentQuestion.description = line.replace('DESCRIPTION:', '').trim();
        } else {
            questionBuffer.push(line);
        }
      }
    }
  }

  // Save the last question
  if (currentQuestion) {
    currentQuestion.question = questionBuffer.join('\n');
    const lastLine = questionBuffer[questionBuffer.length - 1];
    if (/^\d{2}$/.test(lastLine)) {
        currentQuestion.category = lastLine;
        currentQuestion.question = questionBuffer.slice(0, -1).join('\n');
    }
    questions.push(currentQuestion as Question);
  }

  return questions;
};

export const normalizeAnswer = (ans: string): string => {
  if (ans === 'O' || ans === '○') return 'O';
  if (ans === 'X' || ans === 'x') return 'X';
  return ans;
};
