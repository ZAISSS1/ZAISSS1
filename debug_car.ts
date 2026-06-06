
import { carRegulationsRaw } from './src/data/carRegulations/index';
import { parseQuestions } from './src/utils/parser';

console.log('Raw length:', carRegulationsRaw.length);
const questions = parseQuestions(carRegulationsRaw, 'choice');
console.log('Parsed count:', questions.length);

if (questions.length > 0) {
    console.log('Last question ID:', questions[questions.length - 1].id);
}

// Check around question 221
const q221 = questions.find(q => q.id === '221');
console.log('Question 221 found:', !!q221);

// Check around question 222
const q222 = questions.find(q => q.id === '222');
console.log('Question 222 found:', !!q222);

// Check around question 226 (start of part 2)
const q226 = questions.find(q => q.id === '226');
console.log('Question 226 found:', !!q226);
