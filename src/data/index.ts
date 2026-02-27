import { carRegulationsRaw } from './carRegulations';
import { mechChoiceCombined } from './mechChoice';
import { envKnowledgeCombined } from './envKnowledge';
import { integritySafetyCombined } from './integritySafety';
import { parseQuestions } from '../utils/parser';
import { Question } from '../types';

export const carRegulationsQuestions: Question[] = parseQuestions(carRegulationsRaw, 'choice');
export const mechChoiceQuestions: Question[] = parseQuestions(mechChoiceCombined, 'choice');
export const envKnowledgeQuestions: Question[] = parseQuestions(envKnowledgeCombined, 'choice');
export const integritySafetyQuestions: Question[] = parseQuestions(integritySafetyCombined, 'choice');

export const allQuestions = [
  ...carRegulationsQuestions.map(q => ({ ...q, bank: '汽車法規' })),
  ...mechChoiceQuestions.map(q => ({ ...q, bank: '機械常識(選擇)' })),
  ...envKnowledgeQuestions.map(q => ({ ...q, bank: '環保常識' })),
  ...integritySafetyQuestions.map(q => ({ ...q, bank: '廉政及職安' })),
];
